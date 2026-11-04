# PostgreSQL + Questionnaire Integration (V2)

This is the first persistence integration for the serious/long-term matchmaking engine. It connects the normalized questionnaire to the existing `UserProfile` contract used by `matchmaking_engine_v2.py`.

## 1. What is included

| Artifact | Responsibility |
|---|---|
| `migrations/001_matchmaking_schema.sql` | Creates the isolated PostgreSQL `matchmaking` schema, profile/question/answer tables, model-version metadata, pair-score persistence, blocks, deal-breakers and interaction events. |
| `questionnaire_catalog_v2.json` | Versioned question catalogue and mapping metadata. |
| `seed_questionnaire.py` | Seeds/updates the question catalogue and V2 scoring-model metadata. |
| `questionnaire_mapping.py` | Converts database rows into `UserProfile`, `PreferenceAnswer` and `DealbreakerCondition` objects. |
| `postgres_repository.py` | PostgreSQL adapter for profiles, answers, candidate lookup, score persistence and event logging. |
| `matching_service.py` | Loads candidates, calculates distance, calls `rank_candidates`, and persists ranked results. |
| `test_postgres_mapping.py` | Catalogue completeness and database-row-to-engine mapping tests. |
| `test_matching_service.py` | Service and distance-calculation tests using a fake repository. |

The catalogue contains 49 questions:

- 17 self-attribute questions which populate `UserProfile.attributes`.
- 17 partner-preference questions which populate `UserProfile.preferences` and cover every active V2 `FEATURE_RULES` entry.
- 15 exploratory Big Five-style items which are stored but deliberately not used in V2 matching.

Age, gender, dating preference, distance preference and coordinates are stored in `matchmaking.profiles`, not as questionnaire answers.

## 2. Database design

The migration creates these primary tables:

- `matchmaking.profiles`: matchmaking-specific profile data keyed by the host application's string user ID.
- `matchmaking.questions`: question wording, version, answer type, role and engine key.
- `matchmaking.question_options`: normalized choices for single- and multi-select questions.
- `matchmaking.user_answers`: one current answer per user/question version, including response status, importance and non-negotiable flag.
- `matchmaking.user_answer_options`: selected choices, one row per selection.
- `matchmaking.user_dealbreakers`: explicit user-defined exclusion predicates.
- `matchmaking.user_blocks`: blocks, checked in both directions.
- `matchmaking.scoring_model_versions`: scoring version, category weights and parameters.
- `matchmaking.user_match_scores`: persisted pair-level result JSON and rank fields.
- `matchmaking.match_events`: impressions and interaction outcomes; do not place private chat content here.

The schema is kept under `matchmaking` to avoid collisions with an application's existing `users` or authentication tables. `profiles.user_id` is `TEXT`; pass the existing application user ID as a string. The host application remains responsible for authentication and account identity.

### Answer-state semantics

`response_status` uses:

- `answered`: a substantive answer is present.
- `unsure`: the user explicitly selected uncertainty.
- `no_preference`: the user explicitly said that this feature should not influence matching; importance is forced to zero.
- `skipped`: the question was shown but not answered.
- `prefer_not_to_answer`: the user deliberately declined to disclose.

No answer row means the question has not been answered/stored (for example, it has not yet been shown). Do not convert it to a negative answer. The mapper treats `unsure` as an explicit value for matrix scoring, while skipped/declined/no-preference answers do not create active preference weight.

For a partner-preference question, importance is recorded separately (1–5). A non-negotiable marker is only accepted when the question catalogue allows it. The engine still applies only explicit rule-defined hard conflicts.

## 3. Setup

Requirements: PostgreSQL 14+ and Python 3.10+ (the project uses standard-library code for scoring and mapping). The live adapter uses psycopg 3. Its managed connection uses autocommit for individual writes; multi-step answer updates use explicit transactions. Injected connections should follow the same transaction policy or be committed by the host application.

```bash
# From matchmaking_engine_project/
pip install -r requirements-postgres.txt

# Set the connection string (PowerShell example):
$env:MATCHMAKING_DATABASE_URL = "postgresql://postgres:password@localhost:5432/your_database"

# Apply the schema:
psql "$env:MATCHMAKING_DATABASE_URL" -f migrations/001_matchmaking_schema.sql

# Seed questions, options and model metadata:
python seed_questionnaire.py
```

On Linux/macOS, export `MATCHMAKING_DATABASE_URL=...` and run the same `psql` and Python commands.

The migration and seed operation must be run against a development database first. This workspace did not have a PostgreSQL server or psycopg installed at build time, so the SQL migration has not been executed against a live server here. The pure-Python mapping, catalogue validation and service tests are executable locally.

## 4. Create/update a matchmaking profile

The host application should call this after identity verification and profile onboarding:

```python
from datetime import date
from postgres_repository import PostgresMatchmakingRepository

repo = PostgresMatchmakingRepository.connect()
try:
    repo.upsert_profile({
        "user_id": "existing-app-user-501",
        "birth_date": date(1995, 6, 15),
        "gender_identity": "woman",
        "interested_in_genders": ["man"],
        "min_preferred_age": 27,
        "max_preferred_age": 40,
        "max_distance_km": 50,
        "distance_mode": "flexible",  # or strict
        "latitude": 28.6139,
        "longitude": 77.2090,
        "location_label": "Delhi",
        "is_active": True,
    })
finally:
    repo.close()
```

Coordinates are private, used only for distance calculation, and must not be returned by public profile endpoints. Prefer coarse/geohash or a location service if exact coordinates are not required by product design.

## 5. Save questionnaire answers

The question catalogue is seeded by stable `question_key` and `question_version`. The repository validates option keys and answer types before writing.

```python
from postgres_repository import PostgresMatchmakingRepository

repo = PostgresMatchmakingRepository.connect()
try:
    # User's own answer (candidate-side attribute)
    repo.save_answer(
        "existing-app-user-501", "INT05",
        response_status="answered",
        selected_options=["yes"],
    )

    # What this user wants in a partner, with an importance rating
    repo.save_answer(
        "existing-app-user-501", "PREF_CHILDREN",
        response_status="answered",
        selected_options=["yes"],
        importance=5,
        non_negotiable=True,
    )

    # A multi-select partner preference
    repo.save_answer(
        "existing-app-user-501", "PREF_SHARED_HOBBIES",
        response_status="answered",
        selected_options=["hiking", "cooking"],
        importance=3,
    )

    # An explicit unsure answer (not a missing answer)
    repo.save_answer(
        "existing-app-user-501", "PREF_MARRIAGE",
        response_status="unsure",
        importance=4,
    )

    # No preference means the feature has zero weight
    repo.save_answer(
        "existing-app-user-501", "PREF_FINANCIAL_STYLE",
        response_status="no_preference",
    )

    # A skipped question remains distinct from unsure/no-preference
    repo.save_answer(
        "existing-app-user-501", "PREF_CONFLICT",
        response_status="skipped",
    )
finally:
    repo.close()
```

For multi-choice questions, `selected_options` may contain multiple option keys. For scale items, provide `numeric_value`. Personality items are exploratory only and are not included in engine scoring.

## 6. Run a recommendation request

```python
from postgres_repository import PostgresMatchmakingRepository
from matching_service import run_recommendations

repo = PostgresMatchmakingRepository.connect()
try:
    recommendations = run_recommendations(
        repo,
        "existing-app-user-501",
        candidate_limit=300,
        top_n=30,
        include_provisional=False,
    )
    for item in recommendations:
        print(item["user_b_id"], item["final_match_score"], item["evidence_status"])
finally:
    repo.close()
```

The service:

1. Loads the requester and a bounded candidate pool.
2. Applies mutual age/gender and block filtering in SQL; the engine checks eligibility again.
3. Calculates great-circle distance from private profile coordinates when available.
4. Runs the reciprocal V2 scorer and ranks eligible candidates.
5. Persists returned ranked results in `user_match_scores`.

This is requester-centric ranking. It is not a global allocation optimizer; it does not yet ensure platform-wide distribution of recommendation opportunities. The candidate pool is currently bounded and ordered by profile update time as a prototype strategy, not as a final production retrieval strategy.

## 7. Record actual impressions and outcomes

Only record an impression when the application actually displays the recommendation:

```python
repo.record_event(
    actor_user_id="existing-app-user-501",
    target_user_id="existing-app-user-620",
    event_type="impression",
    model_version="2.0.0",
    metadata={"surface": "daily_recommendations", "position": 1},
)
```

Other allowed event types include `like`, `pass`, `mutual_like`, `conversation_started`, `conversation_continued`, `meetup_intent`, `post_date_feedback`, `block` and `report`. Record event facts and limited non-sensitive metadata only. Do not store messages or intimate chat contents in this event table.

A calibration callback is an extension point only. Do not connect raw swipes directly as an unbounded multiplier. First define a documented calibration feature, minimum sample thresholds, exposure correction, privacy rules and offline evaluation. The callback is capped by the V2 engine and cannot override eligibility/deal-breakers.

## 8. Validation and tests

Run from the project directory:

```bash
python -m py_compile *.py
python -m unittest -v
```

Tests include:

- Every V2 `FEATURE_RULES` key has a partner-preference question.
- Every candidate attribute consumed by V2 has a self-attribute question.
- Attribute and partner preference answers map to separate `UserProfile` fields.
- `unsure`, `no_preference`, `skipped` and `prefer_not_to_answer` remain distinct.
- Multi-select answers and importance-only questions map correctly.
- Haversine distance and recommendation orchestration work using a fake repository.

The tests do not prove that the PostgreSQL migration will execute on your hosted database; apply it to a disposable development database first. They also do not establish predictive validity of the compatibility weights or matrices.

## 9. Known integration limits

- No live database connection was available in this workspace; migration/seed commands need to be run in your PostgreSQL environment.
- The app's actual user IDs must be passed consistently as strings.
- The profile table is a matchmaking bridge table and is not a replacement for your identity/authentication system.
- The current repository loads candidate profiles with an initial bounded/N+1 pattern; batch answer loading and indexed candidate retrieval should be added before large-scale production use.
- Global two-sided allocation, fairness monitoring, data retention workflows and production observability remain future work.
- The questionnaire wording and option labels are product content. Review them for localization, cultural context, accessibility and user comprehension before release.

# Matchmaking Engine V2 — Change Log

## Initial V2 engine

- Added normalized directional compatibility scoring and explicit evidence coverage.
- Added explicit deal-breakers, categorical/ordinal/numeric/overlap evaluators and a configurable social-style pair matrix.
- Added values/partnership features, reciprocal geometric-mean scoring, flexible distance decay and a bounded calibration callback.
- Added requester-centric candidate ranking and deterministic synthetic profiles.

## Questionnaire and PostgreSQL integration

- Added `questionnaire_catalog_v2.json` with 49 items: 17 self-attribute questions, 17 partner-preference questions matching every V2 `FEATURE_RULES` entry, and 15 exploratory Big Five-style questions excluded from scoring.
- Added PostgreSQL schema migration under `migrations/001_matchmaking_schema.sql` for profiles, questions/options, answers/multi-selects, explicit deal-breakers, blocks, scoring versions, pair scores and match events.
- Added `seed_questionnaire.py` to seed versioned question content/options and scoring configuration metadata.
- Added `questionnaire_mapping.py` to keep self attributes separate from partner preferences and preserve `answered`, `unsure`, `no_preference`, `skipped` and `prefer_not_to_answer` semantics.
- Added `postgres_repository.py` with profile upsert, validated answer writes, questionnaire reads, candidate retrieval, score persistence, deal-breaker operations, block operations and event logging.
- Added `matching_service.py` to orchestrate repository reads, Haversine distance, V2 ranking and result persistence.
- Added mapping/catalogue and service tests.

## Verification

`python -m py_compile *.py` — passed.  
`python -m unittest -q` — **57 tests passed**.  
`python synthetic_demo_v2.py` — generated 30 synthetic profiles and ranked 8 eligible recommendations in its example run.

## Known limits

- A live PostgreSQL server and psycopg driver were not available in the build environment, so the SQL migration and live queries still require a development-database smoke test.
- The adapter is a local integration prototype, not wired to the user's actual SparkDuo authentication/onboarding stack.
- Repository candidate loading is bounded and uses an initial N+1 profile-loading pattern; optimize before large-scale production.
- Calibration Deck event ingestion, global two-sided allocation, prospective relationship-outcome evaluation, production security and retention workflows remain future tasks.

Synthetic tests validate implementation behavior only; they do not establish psychological validity or relationship-success prediction.

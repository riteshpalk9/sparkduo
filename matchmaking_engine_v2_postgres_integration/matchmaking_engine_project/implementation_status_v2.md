# Matchmaking Engine V2 — Implementation Status

**Version:** 2.0.0  
**Product scope:** Serious/long-term relationship recommendations  
**Status:** Engine, questionnaire mapping, PostgreSQL schema/adapter and requester-centric service implemented as a local integration prototype. Live database execution and SparkDuo application wiring are not yet verified.

## 1. Completed

| Area | Status | Details |
|---|---|---|
| V2 scoring engine | Implemented | Bidirectional scoring, category weighting, importance power law, feature-specific matrices, overlap saturation and coverage. |
| Eligibility/deal-breakers | Implemented | Mutual age/gender eligibility, blocks, explicit categorical/numeric deal-breakers, advisory warnings for unknown/unsure values. |
| Distance | Implemented | Strict radius and flexible half-Gaussian decay. |
| Calibration extension | Interface implemented | Callback is bounded to ±15% and cannot override eligibility. No platform calibration data connected. |
| Requester-centric ranking | Implemented | `rank_candidates()` ranks a bounded candidate set; not a global two-sided allocation algorithm. |
| Questionnaire catalogue | Implemented | `questionnaire_catalog_v2.json`: 49 items (17 candidate-side attributes, 17 partner-preference questions that map one-to-one to the 17 V2 scoring feature rules, 15 exploratory personality items excluded from scoring). |
| Database schema | Implemented as migration | `migrations/001_matchmaking_schema.sql` creates an isolated PostgreSQL `matchmaking` schema. |
| Questionnaire seeding | Implemented | `seed_questionnaire.py` upserts question versions, options and model-version metadata. |
| Database-to-engine mapping | Implemented | `questionnaire_mapping.py` converts profile, answer, deal-breaker and block rows into `UserProfile`. |
| PostgreSQL repository | Implemented as adapter | `postgres_repository.py` supports profile upsert, answer upsert, active questionnaire retrieval, profile loading, candidate pool retrieval, score persistence, deal-breaker CRUD, blocks and event writes. |
| Matching service | Implemented | `matching_service.py` orchestrates candidate loading, Haversine distance, V2 ranking and score persistence. |
| Tests | Passing | 57 tests: 36 V2 scoring-engine tests, 16 questionnaire/catalogue and repository-adapter contract tests, and 5 service tests. |
| Synthetic demo | Passing | 30 deterministic synthetic profiles; demonstrates requester-centric ranking only. |

## 2. Questionnaire-to-engine mapping

The catalogue intentionally stores the user's own attributes separately from what they want in a partner.

- `answer_role = attribute` populates `UserProfile.attributes[engine_key]`.
- `answer_role = partner_preference` populates `UserProfile.preferences[engine_key]` with value, importance, status and non-negotiable flag.
- `answer_role = exploratory` persists responses but does not feed V2 scoring.

The partner-preference catalogue keys cover every active `FEATURE_RULES` key. Candidate-side attributes cover every rule's `candidate_attribute_key` and, where applicable, `requester_attribute_key`.

The catalogue is the feature-mapped V2 questionnaire, not the entire original discovery/question bank. Profile eligibility fields (birth date, gender, dating preferences, age range and location) live in the profile table. Additional questions that do not have a defensible V2 scoring rule should remain explicitly unscored until a rule is designed and tested.

## 3. Answer-state semantics

The database and mapper preserve:

- `answered`: a substantive value is present.
- `unsure`: an explicit uncertain answer; scored only where a rule defines how to handle it, otherwise marked unresolved and reflected in evidence coverage.
- `no_preference`: explicit zero preference weight.
- `skipped`: shown but unanswered; not a negative answer.
- `prefer_not_to_answer`: declined disclosure; do not infer a value.
- no answer row: no stored answer (for example, not yet shown).

Multi-select answers use `user_answer_options`; a single choice is stored as exactly one selected option. Importance is required for partner-preference questions that enable it. Self-attribute answers and partner preferences are never collapsed into one field.

## 4. Run locally

```bash
python -m py_compile *.py
python -m unittest -v
python synthetic_demo_v2.py
```

Last local verification: **57 tests passed**; deterministic synthetic demo generated 30 profiles and ranked 8 candidates for its sample requester.

## 5. PostgreSQL setup

Requires PostgreSQL 14+ and the optional psycopg 3 driver.

```bash
pip install -r requirements-postgres.txt
export MATCHMAKING_DATABASE_URL='postgresql://postgres:password@localhost:5432/your_database'
psql "$MATCHMAKING_DATABASE_URL" -f migrations/001_matchmaking_schema.sql
python seed_questionnaire.py
```

See `POSTGRES_INTEGRATION.md` for profile creation, answer writes, recommendations, event logging and example code.

**Verification limitation:** This workspace did not have a PostgreSQL server or psycopg installed. The SQL migration and live repository queries have not been executed against an actual PostgreSQL instance here. Python tests verify mapping/catalogue logic and orchestration through a fake repository, not live database behavior. Apply the migration and run a DB integration test against a disposable development database before production use.

## 6. Known limitations / next work

1. **Live database verification:** Apply migration and run seed/profile/answer/read/rank/save smoke tests against a real PostgreSQL development database.
2. **Host application integration:** Connect the repository to the app's auth/user ID and onboarding APIs. The bridge uses `TEXT user_id` intentionally and does not replace the host user table.
3. **Candidate retrieval performance:** Current repository uses bounded candidate lookup and N+1 profile loading. Replace with batch loading and indexed/geospatial retrieval before large-scale use.
4. **Questionnaire product review:** Review language, options, localization, accessibility, completion friction and consent. This catalogue is a feature-mapped implementation baseline, not a psychometrically validated questionnaire.
5. **Global two-sided allocation:** Current ranking is for one requester and does not globally balance recommendation opportunities.
6. **SparkDuo Calibration Deck:** The engine callback exists; actual event ingestion, feature construction, minimum-data thresholds and validation remain unimplemented.
7. **Outcome measurement:** Add privacy-safe exposure and feedback instrumentation, longitudinal follow-up and prospective evaluation.
8. **Security/privacy:** Add host-app authorization, encryption/secret handling, retention/deletion workflows, audit logging, rate limiting and sensitive-field access controls.

## 7. Assumptions requiring validation

Category weights, power-law exponent 1.8, compatibility matrices, overlap lambda, distance decay parameters, coverage thresholds, social-style complementarity and calibration cap are engineering hypotheses. Published research motivates studying the underlying factors but does not establish these exact numerical settings as optimal.

The output is a profile-fit ranking signal, not a probability of attraction or relationship success.

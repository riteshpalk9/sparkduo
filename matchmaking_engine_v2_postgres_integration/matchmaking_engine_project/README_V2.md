# Matchmaking Engine V2 — Serious Relationship MVP

A research-informed, rule-based reciprocal profile-fit engine and first PostgreSQL integration prototype.

## Core files

- `matchmaking_engine_v2.py` — profile-fit scoring, reciprocal evaluation, deal-breakers, distance decay, calibration hook and requester-centric ranking.
- `questionnaire_catalog_v2.json` — 49 versioned question definitions (17 self attributes, 17 partner preferences covering every V2 scoring feature, 15 exploratory personality items excluded from scoring).
- `questionnaire_mapping.py` — maps normalized answer rows into `UserProfile`.
- `postgres_repository.py` — psycopg 3 PostgreSQL persistence adapter.
- `matching_service.py` — loads candidates, calculates distance, ranks and persists results.
- `migrations/001_matchmaking_schema.sql` — PostgreSQL schema migration.
- `seed_questionnaire.py` — seeds questions/options/model metadata.
- `POSTGRES_INTEGRATION.md` — end-to-end setup and integration guide.
- `test_matchmaking_engine_v2.py`, `test_postgres_mapping.py`, `test_matching_service.py` — tests.

## Run tests and demo

```bash
python -m py_compile *.py
python -m unittest -v
python synthetic_demo_v2.py
```

Current local verification: **57 tests pass** (36 scoring-engine, 16 questionnaire/catalogue and PostgreSQL-adapter contract, and 5 matching-service tests).

## PostgreSQL quick start

Requires PostgreSQL 14+ and Python 3.10+.

```bash
pip install -r requirements-postgres.txt
export MATCHMAKING_DATABASE_URL='postgresql://postgres:password@localhost:5432/your_database'
psql "$MATCHMAKING_DATABASE_URL" -f migrations/001_matchmaking_schema.sql
python seed_questionnaire.py
```

See `POSTGRES_INTEGRATION.md` for example profile writes, question reads, answer storage, recommendation calls, event logging and limitations.

## Important boundaries

- The PostgreSQL schema lives under `matchmaking` and uses a `TEXT` bridge to the host app's existing user IDs; it does not replace authentication.
- The database migration/queries have not been executed against a live PostgreSQL server in this workspace. Verify on a disposable development database first.
- V2 score is a profile-fit ranking signal, not a probability of attraction or relationship success.
- Category weights, compatibility matrices, overlap lambda, importance exponent, distance parameters, coverage thresholds and calibration cap are engineering hypotheses requiring product/data validation.
- Personality items are exploratory, stored but not scored.
- Current `rank_candidates()` and repository candidate query are requester-centric/bounded; global two-sided allocation and large-scale candidate retrieval are not implemented.
- SparkDuo Calibration Deck ingestion is not connected; only the bounded callback extension point exists.
- Live outcome evaluation, fairness audits and production security/retention workflows remain to be completed.

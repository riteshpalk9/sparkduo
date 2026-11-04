# Matchmaking Engine V2 — Serious Relationship MVP

A research-informed, rule-based reciprocal profile-fit engine for serious/long-term relationship recommendations.

## Project contents

- `matchmaking_engine_v2.py` — core scoring, mutual fit, deal-breakers, evidence coverage, distance decay, calibration hook and requester-centric ranking.
- `questionnaire_catalog_v2.json` — versioned questionnaire catalogue (49 items; 17 self attributes, 17 partner preferences, 15 exploratory personality items).
- `questionnaire_mapping.py` — maps normalized database answer rows into the engine's `UserProfile` contract.
- `postgres_repository.py` — optional psycopg 3 repository for PostgreSQL profile/answer reads and writes, candidate retrieval, score persistence and event logging.
- `matching_service.py` — application service that loads candidates, computes distance and runs ranking.
- `migrations/001_matchmaking_schema.sql` — PostgreSQL schema.
- `seed_questionnaire.py` — catalogue and scoring-model seeder.
- `requirements-postgres.txt` — optional database driver dependency.
- `test_matchmaking_engine_v2.py` — V2 scoring tests.
- `test_postgres_mapping.py` — catalogue and database mapping tests.
- `test_matching_service.py` — distance and service orchestration tests.
- `synthetic_data_v2.py`, `synthetic_demo_v2.py` — synthetic profiles and demonstration.
- `research.md` — full project research and algorithm history.
- `POSTGRES_INTEGRATION.md` — database setup, questionnaire write/read and recommendation instructions.

## Quick local test

```bash
python -m py_compile *.py
python -m unittest -v
python synthetic_demo_v2.py
```

The standalone engine and tests use the Python standard library. PostgreSQL integration requires PostgreSQL 14+ and `pip install -r requirements-postgres.txt`.

## PostgreSQL quick start

```bash
# Apply migration
psql "$MATCHMAKING_DATABASE_URL" -f migrations/001_matchmaking_schema.sql

# Seed versioned questions/options and model metadata
python seed_questionnaire.py
```

See `POSTGRES_INTEGRATION.md` for detailed setup and application examples.

## Important caveats

- Compatibility scores are profile-fit ranking signals, not probabilities of attraction or relationship success.
- Category weights, feature matrices, power-law importance, overlap lambda, distance decay and evidence thresholds are configurable engineering hypotheses, not scientifically established optimal constants.
- Personality items are exploratory and excluded from V2 scoring.
- The PostgreSQL schema is isolated under `matchmaking`; `user_id` is a string bridge to your host application's identity system.
- The live PostgreSQL migration has not been executed in this workspace; run it against a disposable development database before integrating with production.
- Requester-centric ranking is implemented; global two-sided allocation, SparkDuo Calibration Deck ingestion and long-term outcome validation are not.

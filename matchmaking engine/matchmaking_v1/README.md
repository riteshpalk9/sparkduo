# Matchmaking Engine V1 (Python reference implementation)

A database- and framework-independent rule-based scoring engine for serious/long-term partner recommendations.

## Files

- `matchmaking_engine.py`: profile contracts, configurable feature rules, eligibility filtering, directional scoring, coverage, hard-preference checks, reciprocal score.
- `test_matchmaking_engine.py`: unit tests for representative edge cases.

## Run

```bash
python matchmaking_engine.py
python -m unittest -v
```

## Important behavior

- Hard eligibility checks run before scoring.
- Preferences are evaluated in both directions.
- A skipped or private answer is not treated as a mismatch.
- `no_preference` has zero preference weight.
- Missing candidate data reduces evidence coverage; it is not scored as zero.
- A clear mismatch against a non-negotiable categorical preference excludes the pair. Partial/uncertain hard-preference results require clarification.
- Scores are profile-fit ranking signals, not probabilities of attraction or relationship success.
- Category weights and compatibility matrices are initial product hypotheses, not scientifically validated constants.

## Integrating with a backend

Load each user's profile, candidate attributes, and preference answers from PostgreSQL, construct `UserProfile` objects, and call `score_pair(a, b, distance_km=...)`. Persist the result and `model_version` for auditability. Keep database queries and recommendation allocation outside this pure scoring module.

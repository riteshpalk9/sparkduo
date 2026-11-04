# v0.4.0 Acceptance Tests

Run `python tests/validate_framework.py` from the framework root. It checks registry references, skill files, check ID uniqueness, JSON schemas, and basic CLI lifecycle in a temporary project.

Manual AI-agent acceptance tests:
1. Run reconnaissance on a sample project and verify each check has evidence-backed outcome.
2. Verify evidence file paths and line ranges resolve in the project.
3. Verify `summary` counts exactly match check outcomes.
4. Verify each applicable skill's check IDs appear exactly once.
5. Verify no secret values or customer data appear in output.
6. Verify not-applicable skills have explicit evidence and pending skills are not counted as complete.
7. Verify ledger and report separate discovery from security checks and show limitations.
8. Interrupt an execution; resume without creating a new ledger or losing history.
9. Retest a finding; preserve its ID and original execution/evidence history.
10. Verify no application files changed during read-only mode.

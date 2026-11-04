# Changelog

## 0.4.0
- Expanded to 20 AI-agent instruction skills and 136 review checks.
- Added threat modeling, security regression test review, WebSocket/realtime, mobile and third-party integration coverage.
- Reworked evidence standard to require project-relative paths, exact line ranges where available, redacted snippets and explicit support statements.
- Separated discovery results from security findings and check outcomes.
- Added strict check-ID and summary-count validation, evidence path/line validation, profile updates from reconnaissance and actual coverage reporting.
- Added safe migration for unfinished v0.3.0 audits; preserves audit ID, ledger, history and prior results.
- Added retest execution support while preserving prior finding history.
- Removed mock execution from normal audit workflow; mock tests remain test-only.
- Clarified read-only defaults and exclusions: no production access, active exploitation, load testing or automatic remediation.

## 0.4.1
- Bumped skill instruction contract versions to 0.3.0 to make the new output/evidence requirements explicit in execution metadata.
- Corrected stale mock-only scope labels during migration and introduced explicit execution modes.
- Separated discovery, risk-assessment and security-control check types in validation, coverage, ledger and reports.
- Tightened reconnaissance instructions to be discovery-only and corrected per-check assessment guidance.
- Enforced timezone-aware completion timestamps, normalized to UTC, and rejected materially future timestamps.
- Persisted redacted evidence snapshots under project-local `security-audit/evidence/`.
- Rejected evidence references into secrets, generated/vendor folders, local database files, dumps and app data stores.
- Distinguished synthetic mock fixtures from real audit coverage.

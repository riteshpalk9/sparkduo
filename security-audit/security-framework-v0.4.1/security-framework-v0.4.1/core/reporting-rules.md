# Reporting Rules

## Ledger

`security_audit_v0.md` is regenerated from canonical state after meaningful events. It should contain:
1. Project and audit metadata.
2. Scope and authorization boundaries.
3. Framework and skill versions.
4. Overall progress.
5. Skill execution matrix.
6. Checks summary.
7. Findings, severity, confidence, verification, evidence references.
8. Remediation and retest tracking.
9. Skipped, blocked, not-applicable, and inconclusive checks.
10. Accepted risks.
11. Audit history.
12. Limitations and next actions.

## Final report

Create a new versioned report at completion of an audit cycle or substantial reassessment. Never overwrite an older final report.

## Required metrics

Report counts separately:
- checks passed,
- checks failed,
- checks inconclusive,
- checks not tested,
- checks blocked,
- checks not applicable,
- confirmed findings by severity,
- potential findings,
- resolved findings,
- open findings,
- accepted risks.

Do not combine "not tested" with "passed."

## Language

Use bounded conclusions. Prefer:
"No confirmed findings were identified in the tested scope using the methods listed."

Avoid:
"The application is secure."
"All vulnerabilities have been eliminated."

Every report must state its scope, date, versions, methods, limitations, and unresolved risks.

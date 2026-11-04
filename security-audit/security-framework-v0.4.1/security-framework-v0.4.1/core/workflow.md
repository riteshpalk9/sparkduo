# Workflow and Coverage Rules

## Modes
- `full`: all applicable ready skills after reconnaissance; still read-only by default.
- `guided`: show plan and ask user which applicable skills to run.
- `targeted`: execute only named skills and required prerequisites.
- `resume`: continue the same audit and ledger.
- `retest`: rerun selected checks/findings while preserving prior history.

## Applicability
A skill is `not_applicable` only when the project profile and evidence establish that the relevant surface does not exist. Unknown is not not-applicable. A skill that has not run is `pending` or `not_tested`, not passed.

## Coverage
Report separately: registered skills, applicable skills, completed skills, blocked skills, not-applicable skills, pending skills, checks attempted, checks passed/failed/inconclusive/not-tested/blocked/not-applicable, and findings by severity/status. Never calculate coverage by counting only passed checks. Never label a partial run a full audit.

## Completion
Audit status is `completed` only when every applicable required skill and planned check is terminal and no unresolved execution remains. Use `completed_with_limitations` when checks are blocked, inconclusive, not tested, or explicitly out of scope.

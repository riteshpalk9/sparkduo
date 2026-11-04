# State Management

## Canonical state

`audit-state.json` is canonical. Markdown is generated from it and must not be independently edited as a competing source of truth.

## Separate state dimensions

Do not overload one status field.

- Audit status: lifecycle of the whole audit.
- Skill status: lifecycle of a skill execution.
- Check status: result of an individual test.
- Finding status: vulnerability lifecycle.
- Remediation status: progress of a proposed fix.

## Finding statuses

- `potential`
- `open`
- `confirmed`
- `fix_proposed`
- `approved`
- `in_remediation`
- `needs_verification`
- `reopened`
- `resolved`
- `accepted_risk`
- `false_positive`
- `duplicate`

Use `confirmed` only when evidence supports the issue. `potential` is appropriate when the issue needs further validation.

## Remediation statuses

- `not_started`
- `proposed`
- `awaiting_approval`
- `approved`
- `in_progress`
- `implemented`
- `retesting`
- `verified`
- `failed`
- `deferred`
- `risk_accepted`

## History

Append a history event for:
- audit initialization,
- plan changes,
- skill start/completion/failure,
- finding creation/update/merge,
- approval/rejection,
- remediation changes,
- retest outcomes,
- report generation,
- state recovery.

History events should include event ID, timestamp, actor (agent/user/skill), event type, related IDs, and concise details.

## Safe writes

1. Read current state.
2. Apply one logical update.
3. Validate against schema.
4. Write temporary state.
5. Validate the temporary file.
6. Replace canonical state safely.
7. Regenerate Markdown ledger.
8. Record/verify synchronization.

If atomic replacement is unavailable, preserve a timestamped backup before replacing.

## Concurrency

Initial framework uses sequential skill execution. If parallel execution is later added, all state writes must pass through a single Orchestrator-controlled writer or equivalent lock/merge mechanism.

## Identity and deduplication

Use stable audit IDs, execution IDs, check IDs, finding IDs, and evidence IDs. Deduplicate by root cause and affected asset, not title alone. Preserve aliases and detection sources when merging.


## Storage boundary and ledger versioning

The framework and skill registry are installed globally. The canonical `audit-state.json`, project profile, execution logs, evidence, ledgers, and reports are stored only in `<project-root>/security-audit/`.

At audit initialization, select the next unused `security_audit_vN.md` in that folder (`v0` if none exist; otherwise the next integer after the highest existing version). Persist the selected ledger path in the audit state so a resumed run updates the same ledger. `audit_id` is independent of the ledger filename version. Never overwrite older ledger files.

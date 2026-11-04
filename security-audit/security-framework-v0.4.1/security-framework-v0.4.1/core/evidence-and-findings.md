# Evidence and Finding Quality Standard

## Evidence object
Every finding must include an `evidence` array of objects with:
- `file`: project-relative path (no absolute local usernames/paths)
- `line_start`, `line_end`: exact inclusive line range; use null only when a line range genuinely does not apply
- `snippet`: short, non-sensitive excerpt or precise behavior description; redact secrets and personal data
- `supports`: what this evidence proves
- `source_type`: `source_code`, `configuration`, `test`, `build_output`, `runtime_observation`, or `dependency_advisory`

A filename alone is not sufficient evidence. Include the smallest useful line range and trace the vulnerable data flow when relevant. Do not paste secrets, tokens, customer data, local database contents, production dumps or large source blocks. Evidence snippets must be redacted before they are submitted. The Orchestrator stores a project-local evidence snapshot for each finding.

## Excluded evidence sources
Do not use evidence from `.env*`, private keys/certificates, credential stores, `node_modules`, vendor/build/cache folders, `.git`, local database files, production dumps, `security-audit/` generated files, or application data stores such as `data-store.json`. Do not open these files to obtain snippets. Record only the existence and path/type when relevant.

## Finding status and confidence
- `potential`: plausible weakness, but reachability or exploitability not established
- `verified`: demonstrated by source-level proof or an explicitly authorized safe verification
- `accepted_risk`, `fixed_pending_retest`, `resolved`, `false_positive`, `duplicate`: lifecycle states controlled by the Orchestrator/user, not the skill

Confidence: `high`, `medium`, `low`. Severity: `critical`, `high`, `medium`, `low`, `informational`. Explain severity using impact, exposure, required privileges, and realistic preconditions. Do not inflate severity.

## Discovery is not a vulnerability
Discovery-only skills map architecture and security-relevant locations. A discovery check marked `passed` means the inventory objective was met; it is not a security control pass. Suspicious settings or filenames are investigation leads, not findings by themselves. Only concrete vulnerabilities belong in `findings`, with `finding_type: "vulnerability"`. Record benign observations and unknowns in check details/limitations.

## Finding identity
Use stable IDs: `<SKILL_PREFIX>-<short-slug>` (e.g. `AUTHZ-object-ownership-missing`). Keep the same ID across retests for the same root cause.

## Required finding fields
`finding_id`, `finding_type` (`vulnerability`), `title`, `severity`, `confidence`, `status` (`potential` or `verified`), `affected_asset`, `description`, `impact`, `evidence`, `verification_method`, `recommendation`, `references` (optional), `related_check_ids`.

## Check outcomes
`passed`, `failed`, `inconclusive`, `not_tested`, `blocked`, `not_applicable`. A pass is only for the specific objective inspected. Discovery checks and security-control checks are reported separately.

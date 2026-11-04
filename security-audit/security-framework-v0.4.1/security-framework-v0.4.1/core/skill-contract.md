# Skill Contract v0.4.1

All skills are bounded, independent workers. The Orchestrator supplies audit ID, execution ID, project root/profile, skill ID/version, mode, scope, permissions, relevant prior findings and output location. Skills must not broaden scope or infer authorization.

## Output contract
Return one JSON object conforming to `schemas/skill-output.schema.json`. Required fields: identity, `execution_mode`, `execution_status`, `summary`, `checks`, `findings`, `limitations`, `completed_at`. `execution_mode` must truthfully be one of `ai_agent_source_review`, `static_analysis_tool`, `dynamic_test_authorized`, or `mock_fixture`. Never label an AI-agent source review as a mock execution.

Every skill check ID in its `SKILL.md` must appear exactly once. Each check has a `check_type` matching the registry classification (`discovery`, `risk_assessment` or `security_control`) and exactly one outcome: `passed`, `failed`, `inconclusive`, `not_tested`, `blocked`, or `not_applicable`. Summary counts must exactly match the check outcomes.

`passed` means the actual objective was inspected and evidence supports the specific behavior. For discovery checks, passed means inventory completeness only and never means a security control passed. A file name, comment, middleware reference, package or config entry alone is not proof of a security control. Unknown is not passed. `not_applicable` requires evidence that the surface does not exist.

## Timestamps
`completed_at` MUST be ISO-8601/RFC3339 with an explicit timezone (`Z` or an offset such as `+05:30`). Never append `Z` to a local wall-clock time. The Orchestrator normalizes valid timestamps to UTC and rejects timestamps materially in the future relative to receipt time.

## Findings
Findings are concrete vulnerabilities only and must include `finding_type: "vulnerability"`, `finding_id`, title, severity, confidence, status (`potential` or `verified`), affected asset, description, impact, structured `evidence`, verification method and recommendation. Every evidence item identifies a project-relative file, exact line range where available, short redacted excerpt, what it proves, and source type. No secrets, credentials, local database contents or customer data may appear. Discovery observations are not vulnerability findings.

`potential` means exploitability/reachability remains unconfirmed. `verified` requires direct source-level proof or explicitly authorized safe verification. Skills cannot set lifecycle states such as resolved, accepted risk or false positive.

## Execution status
- `completed`: all planned checks completed and no findings submitted.
- `completed_with_findings`: inspection completed and one or more findings submitted.
- `not_applicable`: the entire skill surface is absent, with all checks not applicable.
- `requires_manual_verification`: source review is insufficient for a material conclusion.
- `blocked` or `failed`: execution could not complete; explain why.

## Prohibited behavior
No application changes, remediation approvals, production access, live requests, destructive tests, aggressive fuzzing, load testing, secret-value reading, local database/dump inspection, package installation, migrations or scope expansion unless separately authorized. Skills never change overall audit state.

## Orchestrator validation
The CLI checks identity, assigned execution ID, active registry version, exact check IDs/types, unique IDs, summary counts, finding structure, evidence paths/line ranges, excluded evidence locations and timestamp validity. It writes evidence snapshots project-locally. Validation does not prove the agent's conclusions; a human should review material findings.

# Agent Execution Protocol (Vendor-Neutral)

The coding agent is the inspection engine; the Python CLI is the state/persistence utility. The CLI does not call an LLM or independently prove security conclusions.

1. Read `ORCHESTRATOR.md`, registry, relevant skill, schemas and core safety/evidence rules.
2. Run `security_orchestrator.py status --project <root>` and use `start-skill` to allocate an execution ID.
3. Inspect only the authorized local source repository unless explicit additional authorization is recorded.
4. Do not open `.env*`, private keys/certificates, credential stores, local database files, production dumps, `data-store.json`, customer records or generated/vendor/cache folders.
5. Create the result at `<project>/security-audit/executions/<execution_id>.json`. Never store project findings globally.
6. Use the assigned `audit_id`, `execution_id`, `skill_id` and exact skill version. Include all check IDs exactly once and the correct `check_type`.
7. Set `execution_mode` honestly. Use `ai_agent_source_review` for coding-agent source inspection, `static_analysis_tool` for actual tool-driven analysis, `dynamic_test_authorized` only when explicit authorization exists, and `mock_fixture` only for synthetic tests.
8. Set `completed_at` using an explicit timezone offset. For India local time, use `+05:30`; do not append `Z` unless the time is UTC.
9. Validate summary counts, evidence paths/line ranges and ensure discovery passes are not reported as security-control passes.
10. Run `record-result --project <root> --result <result.json>`. If validation fails, fix the output, do not edit state JSON manually.
11. After all applicable skills, run `coverage`, review findings and limitations, then generate a report.

## Agent responsibility boundary
The agent may read source and propose results. Only the Orchestrator updates canonical audit state, merges findings, calculates coverage, and controls lifecycle. Skills cannot approve remediation or mark findings resolved.

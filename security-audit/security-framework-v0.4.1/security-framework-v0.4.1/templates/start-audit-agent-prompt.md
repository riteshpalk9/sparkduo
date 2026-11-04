# Start or continue a security audit

You are executing an authorized, read-only application security review using this vendor-neutral framework. Read `ORCHESTRATOR.md`, `core/agent-execution-protocol.md`, `core/skill-contract.md`, `core/evidence-and-findings.md`, the registry, schemas, and the selected skill before inspecting source.

Project root: `<PROJECT_ROOT>`
Skill ID: `<SKILL_ID>`

First run `status`, then `start-skill` and use the exact returned audit ID, execution ID and skill version. Inspect only the authorized local source repository. Do not read secret values, `.env*`, keys/certificates, credential stores, local database files, production dumps, `data-store.json`, customer records or generated/vendor/cache folders. Do not make live requests, modify code, install packages or run destructive commands.

Return every skill check exactly once with its registry-defined `check_type` and one allowed outcome. Discovery passes mean inventory completed, not security controls passed. Only concrete vulnerabilities belong in `findings`; include structured redacted evidence with project-relative path, exact line range, snippet, support statement and source type.

Set `execution_mode` truthfully. For a coding agent performing source inspection use `ai_agent_source_review`. Set `completed_at` to an ISO-8601 timestamp with explicit timezone; never append `Z` to local time. Save JSON under `security-audit/executions/<execution_id>.json`, then call `record-result`. Do not edit canonical audit state manually.

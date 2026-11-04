# Application Security Audit Framework v0.4.1

A vendor-neutral, AI-agent-driven framework for structured application security reviews. The framework provides reusable skill instructions and a small Python utility for project-local state, evidence indexing, coverage, ledger and report generation. **It is not a scanner and does not guarantee that an application is secure.**

## Architecture
- Global installation: Orchestrator, reusable skills, registry, schemas and templates.
- Project-local: `<project>/security-audit/` contains audit state, profile, ledgers, execution JSON, evidence and reports.
- AI coding agent: reads source and executes skills.
- Python CLI: allocates executions, validates/persists outputs, computes coverage and generates reports. It does not invoke an AI model.

## Included skills
- `reconnaissance` — Project Reconnaissance (7 checks)
- `authentication` — Authentication Security (7 checks)
- `authorization` — Authorization and Access Control (7 checks)
- `session-security` — Session and Token Security (6 checks)
- `api-security` — API Security (8 checks)
- `input-security` — Input Validation and Injection Security (9 checks)
- `business-logic` — Business Logic and Workflow Security (7 checks)
- `data-security` — Data Security and Privacy (7 checks)
- `file-security` — File Upload and Download Security (7 checks)
- `frontend-security` — Frontend and Browser Security (7 checks)
- `infrastructure` — Infrastructure and Deployment Security (7 checks)
- `dependency-security` — Dependency and Software Supply Chain Security (6 checks)
- `availability` — Availability and Abuse Protection (7 checks)
- `crypto-secrets` — Cryptography and Secret Management (6 checks)
- `logging-monitoring` — Logging, Monitoring and Error Handling (6 checks)
- `websocket-realtime` — WebSocket and Real-Time Communication Security (6 checks)
- `mobile-client` — Mobile Client Security (6 checks)
- `third-party-integrations` — Third-Party Integrations and Webhooks (6 checks)

Total: **20 domain skills** and 136 review checks. Applicability is project-dependent. Skills are instruction-based; their results depend on the coding agent's actual inspection and evidence.

## Install and initialize
Install/extract this folder once in a stable global location. From terminal:

```bash
python /path/to/security-framework/security_orchestrator.py init --project /absolute/path/to/project --mode full
python /path/to/security-framework/security_orchestrator.py status --project /absolute/path/to/project
```

Then give your AI coding agent `ORCHESTRATOR.md` and `templates/start-audit-agent-prompt.md`. It should run reconnaissance first, then the applicable skills.

## Upgrade an existing v0.3.0 audit

If you already have an unfinished v0.3.0 audit, back up its `security-audit/` folder, install v0.4.1 globally, then run:

```bash
python /path/to/security-framework/security_orchestrator.py upgrade-state --project /path/to/project
```

This adds the new skill slots, preserves the current audit ID, completed reconnaissance execution, findings, history and selected ledger, and moves obsolete mock slots into `legacy_skills`. It does not rerun the old reconnaissance automatically. Retest reconnaissance with `start-skill --skill reconnaissance --retest` if you want to adopt the improved 0.2.0 checks.

## Agent-driven skill lifecycle

```bash
python /path/to/security-framework/security_orchestrator.py start-skill --project /path/to/project --skill authentication
# Agent inspects code and writes assigned JSON under security-audit/executions/
python /path/to/security-framework/security_orchestrator.py record-result --project /path/to/project --result /path/to/project/security-audit/executions/<execution-id>.json
python /path/to/security-framework/security_orchestrator.py coverage --project /path/to/project
python /path/to/security-framework/security_orchestrator.py report --project /path/to/project
```

Use `status`, `coverage`, and `report` after runs. `resume` preserves the active audit and ledger. A new audit selects the next unused `security_audit_vN.md`.

## Safety defaults
Read-only source review; no production access; no active testing; no secret-value reading; no application-code changes. Dynamic testing and remediation require separate explicit approval.

## Important limitations
- An AI agent can miss issues or misunderstand code. Review important results.
- Dependency vulnerability status requires trusted advisory/scanner evidence; do not infer CVEs from package names.
- No live penetration testing, DAST, cloud-account assessment, mobile device testing or load testing is performed by default.
- A clean report is not a certification, compliance attestation, or guarantee against vulnerabilities.
- Align the selected scope with a recognized baseline such as OWASP ASVS and OWASP Top 10; this framework does not claim formal ASVS compliance.

## Global/project separation
Never store project source, secrets, findings, execution results or evidence in the global framework directory.

Additional domains: `threat-modeling` and `security-testing`.


## v0.4.1 quality and evidence controls
- Discovery, risk-assessment and security-control checks are classified and reported separately.
- AI-agent source review, static analysis, authorized dynamic testing and synthetic mock fixtures are explicitly distinguished. Mock fixtures never count as real coverage.
- Agent timestamps must include an explicit timezone and are normalized to UTC.
- Evidence snapshots are persisted under `security-audit/evidence/<execution_id>/`.
- Evidence paths into secrets, generated folders, local databases, production dumps and app data stores are rejected.
- Reconnaissance is strictly discovery-only; its passed checks are not security-control passes.

# Permissions and Safety

Default permissions: repository read-only; no remediation; no active testing; no production access; no external network calls.

Before any active test, obtain explicit approval that names: target environment/URL, allowed accounts and roles, test window, allowed request volume, prohibited actions, data handling rules, and stop conditions. Do not treat access to credentials or a configured URL as authorization.

Never perform destructive tests, denial-of-service tests, credential stuffing, password spraying, data exfiltration, payment/order execution, privilege escalation against live accounts, or tests against third-party systems without specific written authorization and a safe test environment.

Remediation is a separate workflow. Explain proposed change, affected files, risk and tests; obtain explicit approval; make minimal change; record diff; run targeted tests; then retest the original finding. Never silently edit application code.

# Security Coverage Catalogue

This catalogue organizes source-review coverage by application attack surface. It is inspired by OWASP Top 10, OWASP ASVS and common secure engineering practices; it is not a formal mapping or certification.

| Domain | Skill | Primary focus |
|---|---|---|
| Project Reconnaissance | `reconnaissance` | Technology and dependency inventory, Application architecture and entry points, Routes, APIs, events and trust boundaries |
| Authentication Security | `authentication` | Credential storage and password hashing, Registration, login and account enumeration, Password reset and recovery flows |
| Authorization and Access Control | `authorization` | Server-side authorization enforcement, Object-level access control / IDOR, Function-level and role-based access control |
| Session and Token Security | `session-security` | Session/token generation and entropy, Cookie flags and browser storage, Token expiry, rotation and refresh |
| API Security | `api-security` | Endpoint inventory and consistent access controls, HTTP methods, content types and status handling, Request schema validation and property allowlists |
| Input Validation and Injection Security | `input-security` | SQL/NoSQL/ORM injection, OS command and argument injection, Cross-site scripting and output encoding |
| Business Logic and Workflow Security | `business-logic` | Workflow state transitions and skipped steps, Price, discount, balance and quantity tampering, Race conditions and concurrent state changes |
| Data Security and Privacy | `data-security` | Sensitive data inventory and minimization, Access control at data/query layer, Encryption in transit and at rest |
| File Upload and Download Security | `file-security` | Upload authentication, authorization and quotas, Extension, MIME and content validation, Filename normalization and path traversal |
| Frontend and Browser Security | `frontend-security` | DOM XSS sinks and safe rendering, CSP and security response headers, Sensitive data in local/session storage and URLs |
| Infrastructure and Deployment Security | `infrastructure` | Debug mode, default configs and exposed admin surfaces, TLS, proxy and security header configuration, Container and image hardening |
| Dependency and Software Supply Chain Security | `dependency-security` | Direct and transitive dependency inventory, Known vulnerable dependency versions, Lockfiles, integrity and reproducible installs |
| Availability and Abuse Protection | `availability` | Rate limiting by identity, IP and resource, Expensive endpoints and algorithmic complexity, Upload, request and payload size limits |
| Cryptography and Secret Management | `crypto-secrets` | Hardcoded secrets and accidental credential commits, Secret loading, storage, rotation and access scope, Cryptographic algorithms, modes and key sizes |
| Logging, Monitoring and Error Handling | `logging-monitoring` | Authentication and authorization event logging, Sensitive data and secret redaction, Log injection and untrusted field sanitization |
| WebSocket and Real-Time Communication Security | `websocket-realtime` | Handshake authentication and origin validation, Per-message authorization and tenant isolation, Message schema, size and rate limits |
| Mobile Client Security | `mobile-client` | Secrets and sensitive data embedded in app bundle, Secure token and credential storage, Deep links, app links and intent handling |
| Third-Party Integrations and Webhooks | `third-party-integrations` | Webhook signature verification and replay protection, OAuth scopes and integration credential handling, Inbound event validation and trust boundaries |

## Explicitly outside default scope
- Live penetration testing / DAST against deployed systems
- Cloud account posture and IAM API inspection
- Infrastructure/network scanning
- Mobile runtime/device testing and reverse engineering
- Load, stress and denial-of-service testing
- Formal compliance certification or legal privacy assessment

These can be added as separately authorized adapters/workflows; they must not be implied by static source review.

## Additional domain
- `threat-modeling` — Security Architecture and Threat Modeling: Identify assets, actors and security objectives, Map trust boundaries and data flows, Identify entry points and attack surfaces, Analyze abuse cases and privilege boundaries, Review security design decisions and assumptions, Prioritize threats by likelihood and impact, Map mitigations to concrete controls

## Additional domain
- `security-testing` — Security Regression Tests and Verification Readiness: Identify existing security-focused automated tests, Check coverage of authentication and authorization boundaries, Check input-validation and injection regression coverage, Check business workflow and race-condition test coverage, Review test fixtures for secrets and production data, Review CI execution and failure enforcement, Identify high-risk controls lacking repeatable tests

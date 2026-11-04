# Security Audit Ledger

- **Project:** sparkduo
- **Audit ID:** `audit-20261031T232912Z-5053e4a1`
- **Framework version:** `0.4.1`
- **Ledger:** `security_audit_v0.md`
- **Status:** `completed_with_limitations`
- **Created:** 2026-10-31T23:29:12Z
- **Updated:** 2026-11-01T00:30:19Z
- **Scope:** Authorized local source repository; read-only source review. No active testing or remediation.
- **Mode:** full

## Project technology stack

- JavaScript (ES Modules)
- HTML5
- CSS3
- Express.js 4.21.2
- React 19.3.1
- Vite 5.4.21
- Socket.io 4.8.4
- Capacitor 8.5.3
- npm

## Skill execution status

| Skill | Type | Status | Execution mode | Checks | Findings |
|---|---|---|---|---:|---:|
| reconnaissance | discovery | completed | ai_agent_source_review | 7 | 0 |
| authentication | security_control | completed_with_findings | ai_agent_source_review | 7 | 1 |
| authorization | security_control | completed_with_findings | ai_agent_source_review | 7 | 1 |
| session-security | security_control | completed_with_findings | ai_agent_source_review | 6 | 1 |
| api-security | security_control | completed_with_findings | ai_agent_source_review | 8 | 3 |
| input-security | security_control | completed_with_findings | ai_agent_source_review | 9 | 1 |
| business-logic | security_control | completed_with_findings | ai_agent_source_review | 7 | 1 |
| data-security | security_control | completed_with_findings | ai_agent_source_review | 7 | 1 |
| file-security | security_control | not_applicable | ai_agent_source_review | 7 | 0 |
| frontend-security | security_control | completed_with_findings | ai_agent_source_review | 7 | 1 |
| infrastructure | security_control | completed_with_findings | ai_agent_source_review | 7 | 1 |
| dependency-security | security_control | completed_with_findings | ai_agent_source_review | 6 | 1 |
| availability | security_control | completed_with_findings | ai_agent_source_review | 7 | 1 |
| crypto-secrets | security_control | completed_with_findings | ai_agent_source_review | 6 | 1 |
| logging-monitoring | security_control | completed_with_findings | ai_agent_source_review | 6 | 1 |
| websocket-realtime | security_control | completed_with_findings | ai_agent_source_review | 6 | 2 |
| mobile-client | security_control | completed_with_findings | ai_agent_source_review | 6 | 1 |
| third-party-integrations | security_control | not_applicable | ai_agent_source_review | 6 | 0 |
| threat-modeling | risk_assessment | completed | ai_agent_source_review | 7 | 0 |
| security-testing | security_control | completed_with_findings | ai_agent_source_review | 7 | 1 |

## Check outcomes by type

| Check type | Passed | Failed | Inconclusive | Not tested | Blocked | Not applicable |
|---|---:|---:|---:|---:|---:|---:|
| discovery | 7 | 0 | 0 | 0 | 0 | 0 |
| risk_assessment | 7 | 0 | 0 | 0 | 0 | 0 |
| security_control | 34 | 42 | 13 | 0 | 0 | 33 |

## Findings

### AUTH-unthrottled-login — Authentication Endpoints Lack Rate Limiting and Brute-Force Protection
- Severity: medium
- Confidence: high
- Status: verified
- Asset: `server/src/routes/auth.js`
- Description: The /api/auth/login and /api/auth/register routes do not implement request rate-limiting, failed attempt lockouts, or proof-of-work/CAPTCHA challenges. An attacker can perform automated credential stuffing or dictionary attacks against user accounts without restriction.
- Evidence: server/src/routes/auth.js:74

### SESS-hardcoded-jwt-secret — Hardcoded JWT Secret Fallback Enables Token Forgery
- Severity: high
- Confidence: high
- Status: verified
- Asset: `server/src/middleware/auth.js`
- Description: server/src/middleware/auth.js defines a fallback hardcoded secret string ('sparkduo_super_secret_jwt_key_2026_dev_prod') when process.env.JWT_SECRET is unset. An attacker with access to this public repository can sign custom JWT tokens with arbitrary user IDs and completely bypass authentication.
- Evidence: server/src/middleware/auth.js:5

### AUTHZ-idor-match-messages — Broken Object-Level Authorization (IDOR) Exposes Private Match Messages
- Severity: high
- Confidence: high
- Status: verified
- Asset: `server/src/routes/matches.js`
- Description: In server/src/routes/matches.js, the GET /:matchId/messages and POST /:matchId/messages routes use optionalAuth middleware instead of requireAuth, and fallback to Match.findOne({ id: matchId }) without filtering by the authenticated user's ID. An attacker can supply any matchId parameter to read private transcripts between arbitrary daters or inject messages into their conversation.
- Evidence: server/src/routes/matches.js:141

### API-cors-wildcard — Permissive Global Wildcard CORS Policy
- Severity: medium
- Confidence: high
- Status: verified
- Asset: `server/src/index.js`
- Description: server/src/index.js configures cors middleware with origin: '*', allowing web pages on any external domain to make requests to the backend API.
- Evidence: server/src/index.js:27

### API-unauthenticated-demo-endpoint — Unauthenticated Demo Login Route Issues Valid Production JWTs
- Severity: medium
- Confidence: high
- Status: verified
- Asset: `server/src/routes/auth.js`
- Description: The /api/auth/demo-login endpoint unconditionally returns a valid, signed JWT for user 'usr_john_doe' without requiring credentials.
- Evidence: server/src/routes/auth.js:132

### API-error-message-disclosure — Central Error Handler Reflects Raw Exception Messages
- Severity: low
- Confidence: high
- Status: verified
- Asset: `server/src/index.js`
- Description: server/src/index.js implements a central error handler that includes err.message directly in 500 JSON responses.
- Evidence: server/src/index.js:56

### WS-unauthorized-room-join — Missing Room Authorization on WebSocket match:join Allows Eavesdropping
- Severity: high
- Confidence: high
- Status: verified
- Asset: `server/src/services/socketService.js`
- Description: In server/src/services/socketService.js, the match:join event handler subscribes the client socket to the match room room without verifying that socket.userId is an authorized member of that match.
- Evidence: server/src/services/socketService.js:54

### WS-unauthorized-call-initiation — WebRTC Call Signaling Lacks Match Validation Prior to Direct Invocations
- Severity: medium
- Confidence: high
- Status: verified
- Asset: `server/src/services/socketService.js`
- Description: The call:initiate event accepts arbitrary calleeId and matchId parameters from the client and broadcasts call:incoming without validating whether an active, valid match exists between the caller and callee.
- Evidence: server/src/services/socketService.js:69

### CRYPTO-hardcoded-secret-and-demo-password — Hardcoded Secret Fallback and Static Demo Password Present in Repository Code
- Severity: high
- Confidence: high
- Status: verified
- Asset: `server/src/services/socketService.js`
- Description: server/src/services/socketService.js:6 duplicates the hardcoded fallback JWT_SECRET string ('sparkduo_super_secret_jwt_key_2026_dev_prod'), and server/src/routes/auth.js:109 embeds a plaintext demo password check ('Demo@123') directly in application logic.
- Evidence: server/src/services/socketService.js:6

### INP-unbounded-message-payload — Unbounded Message Text Length Allows Database and Memory Bloat
- Severity: low
- Confidence: high
- Status: verified
- Asset: `server/src/routes/matches.js`
- Description: POST /api/matches/:matchId/messages verifies that req.body.text is not empty, but enforces no maximum string length bound. Callers can submit multi-megabyte text payloads, consuming disproportionate database storage and heap memory.
- Evidence: server/src/routes/matches.js:213

### DATA-plaintext-local-datastore — Unencrypted Local JSON File Fallback Stores Application Data in Repository Directory
- Severity: medium
- Confidence: high
- Status: verified
- Asset: `server/src/config/db.js`
- Description: server/src/config/db.js implements an automatic fallback persistent store that writes daters, messages, matches, and preferences directly to a plaintext JSON file (server/data-store.json). If deployed in this mode or committed to source control, sensitive personal dating information and communication transcripts are stored unencrypted on disk.
- Evidence: server/src/config/db.js:14

### DEP-vite-dev-server-vulnerabilities — Vite Dev Server Dependency Vulnerabilities in Client Package
- Severity: high
- Confidence: high
- Status: verified
- Asset: `client/package.json`
- Description: client/package.json:31 specifies vite version ^5.4.21. National and GitHub advisory databases report multiple vulnerabilities in Vite <=6.4.3 (including GHSA-587h-7wmj-h5pm High severity Windows path handling, GHSA-4w7w-66w2-5vf9 path traversal, and esbuild GHSA-67mh-4wv8-2f99 dev server request bypass).
- Evidence: client/package.json:31

### INFRA-missing-security-headers — Missing Standard HTTP Security Headers (Helmet Not Configured)
- Severity: low
- Confidence: high
- Status: verified
- Asset: `server/src/index.js`
- Description: server/src/index.js mounts express, cors, and morgan middleware, but does not configure standard HTTP security response headers (such as helmet). Responses lack X-Content-Type-Options, Strict-Transport-Security, X-Frame-Options, and Content-Security-Policy.
- Evidence: server/src/index.js:26

### BIZ-unauthenticated-workflow-override — Unauthenticated State Transition Overrides Core Dater Duo Drop Workflow
- Severity: medium
- Confidence: high
- Status: verified
- Asset: `server/src/routes/duo.js`
- Description: POST /api/duo/select utilizes optionalAuth without requiring user verification. When accessed unauthenticated, it defaults userId to 'usr_john_doe' and locks in a candidate selection, mutating the active DuoDrop state and forging match records for that account.
- Evidence: server/src/routes/duo.js:82

### FE-insecure-token-storage-and-missing-framing — Browser LocalStorage Token Persistence and Missing Frame Ancestors
- Severity: medium
- Confidence: high
- Status: verified
- Asset: `client/src/services/api.js`
- Description: client/src/services/api.js stores the authenticated dater JWT in browser localStorage, accessible to any running script. Concurrently, the application lacks frame-ancestors CSP and X-Frame-Options headers, leaving the dating interface vulnerable to clickjacking overlay attacks.
- Evidence: client/src/services/api.js:32

### MOB-cleartext-and-insecure-backup — Cleartext Traffic Permitted and Sensitive Auth Token Exposed via Android Backup
- Severity: high
- Confidence: high
- Status: verified
- Asset: `client/capacitor.config.json`
- Description: The Android application package enables cleartext HTTP traffic (usesCleartextTraffic=true in AndroidManifest.xml and cleartext: true in capacitor.config.json) and allows full application backup (android:allowBackup=true). In conjunction with storing JWT auth tokens in localStorage, sensitive credentials can be intercepted in transit on untrusted networks or extracted via adb backup.
- Evidence: client/capacitor.config.json:7; client/android/app/src/main/AndroidManifest.xml:6

### AVAIL-unbounded-chat-and-lack-of-rate-limiting — Global Absence of Rate Limiting and Unthrottled Resource Consumption
- Severity: medium
- Confidence: high
- Status: verified
- Asset: `server/src/index.js`
- Description: The Express application and Socket.IO server do not implement rate limiting, concurrency caps, or message throttling across any HTTP endpoints or WebSocket events. An attacker can send thousands of messages or connection requests in seconds, exhausting memory and server event loops.
- Evidence: server/src/index.js:26; server/src/services/socketService.js:47

### LOG-absence-of-security-audit-logging — Absence of Security Event Audit Logging and Centralized Monitoring
- Severity: low
- Confidence: high
- Status: verified
- Asset: `server/src/index.js`
- Description: The application lacks any dedicated security event logging mechanism. Critical security events—including authentication failures, brute force attempts, unauthorized resource access attempts, and administrative actions—are not logged or structured. The server only utilizes Morgan in dev mode to log HTTP verbs to stdout without persistent retention or alert monitoring.
- Evidence: server/src/index.js:32; server/src/routes/auth.js:82

### TESTSEC-absence-of-security-regression-tests — Complete Absence of Automated Security and Authorization Regression Testing
- Severity: medium
- Confidence: high
- Status: verified
- Asset: `server/package.json`
- Description: The project lacks any automated test infrastructure, security test suites, or CI regression testing. Critical authorization boundaries (e.g. IDOR on /api/matches/:matchId/messages), token validation logic, and WebSocket room join authorization have zero automated test coverage.
- Evidence: server/package.json:6; client/package.json:7

## Execution history

- 2026-10-31T23:29:12Z: **audit_initialized** — Initialized audit; AI-agent instruction skills registered; ledger v0
- 2026-10-31T23:29:15Z: **agent_skill_started** — reconnaissance assigned execution exec-5cbe933c2fb8
- 2026-10-31T23:30:20Z: **agent_skill_result_recorded** — reconnaissance result persisted from exec-5cbe933c2fb8.json; execution_mode=ai_agent_source_review; completed_at=2026-10-31T23:29:30Z
- 2026-10-31T23:54:36Z: **agent_skill_started** — threat-modeling assigned execution exec-598ec6a1cfe5
- 2026-10-31T23:55:06Z: **agent_skill_result_recorded** — threat-modeling result persisted from exec-598ec6a1cfe5.json; execution_mode=ai_agent_source_review; completed_at=2026-10-31T23:55:00Z
- 2026-10-31T23:55:44Z: **agent_skill_started** — authentication assigned execution exec-8e283be3dbc7
- 2026-10-31T23:56:12Z: **agent_skill_result_recorded** — authentication result persisted from exec-8e283be3dbc7.json; execution_mode=ai_agent_source_review; completed_at=2026-10-31T23:55:40Z
- 2026-10-31T23:56:58Z: **agent_skill_started** — session-security assigned execution exec-07a2059a9fce
- 2026-10-31T23:57:26Z: **agent_skill_result_recorded** — session-security result persisted from exec-07a2059a9fce.json; execution_mode=ai_agent_source_review; completed_at=2026-10-31T23:57:00Z
- 2026-10-31T23:58:10Z: **agent_skill_started** — authorization assigned execution exec-3cd4704cc727
- 2026-10-31T23:58:42Z: **agent_skill_result_recorded** — authorization result persisted from exec-3cd4704cc727.json; execution_mode=ai_agent_source_review; completed_at=2026-10-31T23:58:15Z
- 2026-10-31T23:59:05Z: **agent_skill_started** — api-security assigned execution exec-ca9e25b5f058
- 2026-10-31T23:59:42Z: **agent_skill_result_recorded** — api-security result persisted from exec-ca9e25b5f058.json; execution_mode=ai_agent_source_review; completed_at=2026-10-31T23:59:10Z
- 2026-11-01T00:00:35Z: **agent_skill_started** — websocket-realtime assigned execution exec-da3dde4ff1e3
- 2026-11-01T00:01:09Z: **agent_skill_result_recorded** — websocket-realtime result persisted from exec-da3dde4ff1e3.json; execution_mode=ai_agent_source_review; completed_at=2026-11-01T00:00:35Z
- 2026-11-01T00:02:07Z: **agent_skill_started** — crypto-secrets assigned execution exec-eb803fb063eb
- 2026-11-01T00:02:45Z: **agent_skill_result_recorded** — crypto-secrets result persisted from exec-eb803fb063eb.json; execution_mode=ai_agent_source_review; completed_at=2026-11-01T00:02:00Z
- 2026-11-01T00:16:47Z: **agent_skill_started** — input-security assigned execution exec-a4503fa75774
- 2026-11-01T00:17:27Z: **agent_skill_result_recorded** — input-security result persisted from exec-a4503fa75774.json; execution_mode=ai_agent_source_review; completed_at=2026-11-01T00:16:50Z
- 2026-11-01T00:18:03Z: **agent_skill_started** — data-security assigned execution exec-82e22d58f2f0
- 2026-11-01T00:18:29Z: **agent_skill_result_recorded** — data-security result persisted from exec-82e22d58f2f0.json; execution_mode=ai_agent_source_review; completed_at=2026-11-01T00:18:10Z
- 2026-11-01T00:19:17Z: **agent_skill_started** — dependency-security assigned execution exec-e8d1423e7b49
- 2026-11-01T00:19:41Z: **agent_skill_result_recorded** — dependency-security result persisted from exec-e8d1423e7b49.json; execution_mode=ai_agent_source_review; completed_at=2026-11-01T00:19:15Z
- 2026-11-01T00:20:03Z: **agent_skill_started** — infrastructure assigned execution exec-38c71c4ed4b4
- 2026-11-01T00:20:27Z: **agent_skill_result_recorded** — infrastructure result persisted from exec-38c71c4ed4b4.json; execution_mode=ai_agent_source_review; completed_at=2026-11-01T00:20:00Z
- 2026-11-01T00:21:38Z: **agent_skill_started** — business-logic assigned execution exec-2092100522c8
- 2026-11-01T00:22:02Z: **agent_skill_result_recorded** — business-logic result persisted from exec-2092100522c8.json; execution_mode=ai_agent_source_review; completed_at=2026-11-01T00:21:30Z
- 2026-11-01T00:22:27Z: **agent_skill_started** — file-security assigned execution exec-035d473ed4cb
- 2026-11-01T00:22:44Z: **agent_skill_result_recorded** — file-security result persisted from exec-035d473ed4cb.json; execution_mode=ai_agent_source_review; completed_at=2026-11-01T00:22:20Z
- 2026-11-01T00:23:06Z: **agent_skill_started** — frontend-security assigned execution exec-ee2ec9c28beb
- 2026-11-01T00:23:30Z: **agent_skill_result_recorded** — frontend-security result persisted from exec-ee2ec9c28beb.json; execution_mode=ai_agent_source_review; completed_at=2026-11-01T00:23:00Z
- 2026-11-01T00:24:26Z: **agent_skill_started** — mobile-client assigned execution exec-fe1c16237118
- 2026-11-01T00:27:53Z: **agent_skill_result_recorded** — mobile-client result persisted from exec-fe1c16237118.json; execution_mode=ai_agent_source_review; completed_at=2026-11-01T00:28:00Z
- 2026-11-01T00:28:06Z: **agent_skill_started** — third-party-integrations assigned execution exec-ad0430bc17fa
- 2026-11-01T00:28:26Z: **agent_skill_result_recorded** — third-party-integrations result persisted from exec-ad0430bc17fa.json; execution_mode=ai_agent_source_review; completed_at=2026-11-01T00:28:30Z
- 2026-11-01T00:28:38Z: **agent_skill_started** — availability assigned execution exec-ca9d1c47fd6c
- 2026-11-01T00:29:01Z: **agent_skill_result_recorded** — availability result persisted from exec-ca9d1c47fd6c.json; execution_mode=ai_agent_source_review; completed_at=2026-11-01T00:29:00Z
- 2026-11-01T00:29:18Z: **agent_skill_started** — logging-monitoring assigned execution exec-a1b4994c1883
- 2026-11-01T00:29:38Z: **agent_skill_result_recorded** — logging-monitoring result persisted from exec-a1b4994c1883.json; execution_mode=ai_agent_source_review; completed_at=2026-11-01T00:29:30Z
- 2026-11-01T00:29:49Z: **agent_skill_started** — security-testing assigned execution exec-f4082e8aea34
- 2026-11-01T00:30:19Z: **agent_skill_result_recorded** — security-testing result persisted from exec-f4082e8aea34.json; execution_mode=ai_agent_source_review; completed_at=2026-11-01T00:30:30Z

> This ledger is a project-local record. A clean or partial result is not a guarantee that the application is secure.

# Final Security Audit Report

- Project: **sparkduo**
- Audit ID: `audit-20261031T232912Z-5053e4a1`
- Report version: `v1`
- Audit status: `completed_with_limitations`
- Scope: Authorized local source repository; read-only source review. No active testing or remediation.

## Executive summary

This report contains 19 recorded finding(s). Results reflect only the skills and checks actually executed; see coverage and limitations below.

## Skill coverage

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

## Findings

### AUTH-unthrottled-login — Authentication Endpoints Lack Rate Limiting and Brute-Force Protection
- Severity: medium
- Confidence: high
- Status: verified
- Affected asset: `server/src/routes/auth.js`
- Verification: source_code_inspection
- Description: The /api/auth/login and /api/auth/register routes do not implement request rate-limiting, failed attempt lockouts, or proof-of-work/CAPTCHA challenges. An attacker can perform automated credential stuffing or dictionary attacks against user accounts without restriction.
- Impact: Allows automated brute-force attacks against user credentials and potential denial of service through unthrottled registration requests.
- Recommendation: Implement express-rate-limit or Redis-backed rate limiting on auth endpoints (e.g. max 5 failed attempts per IP/account within 15 minutes), and introduce progressive delays or account lockouts.
- Evidence:
  - `server/src/routes/auth.js:74-126` — Login route processes authentication attempts without rate limiting, exposing the endpoint to brute-force attacks

### SESS-hardcoded-jwt-secret — Hardcoded JWT Secret Fallback Enables Token Forgery
- Severity: high
- Confidence: high
- Status: verified
- Affected asset: `server/src/middleware/auth.js`
- Verification: source_code_inspection
- Description: server/src/middleware/auth.js defines a fallback hardcoded secret string ('sparkduo_super_secret_jwt_key_2026_dev_prod') when process.env.JWT_SECRET is unset. An attacker with access to this public repository can sign custom JWT tokens with arbitrary user IDs and completely bypass authentication.
- Impact: Complete authentication bypass and full account takeover if the application is deployed without explicit environment variable configuration.
- Recommendation: Enforce that server startup fails immediately if process.env.JWT_SECRET is undefined, preventing execution with default or predictable secret keys.
- Evidence:
  - `server/src/middleware/auth.js:5-5` — A static predictable fallback string is used when process.env.JWT_SECRET is missing, allowing offline token forging

### AUTHZ-idor-match-messages — Broken Object-Level Authorization (IDOR) Exposes Private Match Messages
- Severity: high
- Confidence: high
- Status: verified
- Affected asset: `server/src/routes/matches.js`
- Verification: source_code_inspection
- Description: In server/src/routes/matches.js, the GET /:matchId/messages and POST /:matchId/messages routes use optionalAuth middleware instead of requireAuth, and fallback to Match.findOne({ id: matchId }) without filtering by the authenticated user's ID. An attacker can supply any matchId parameter to read private transcripts between arbitrary daters or inject messages into their conversation.
- Impact: Unauthorized access and disclosure of private dating messages, candidate profiles, and date rankings across all application users.
- Recommendation: Enforce requireAuth on all /api/matches routes and strictly require that the match record contains the authenticated req.userId as either the primary user or the matched candidate before returning messages or accepting new posts.
- Evidence:
  - `server/src/routes/matches.js:141-144` — If user-scoped query returns null, the endpoint queries Match by id alone without ownership checks, returning private messages to unauthorized callers

### API-cors-wildcard — Permissive Global Wildcard CORS Policy
- Severity: medium
- Confidence: high
- Status: verified
- Affected asset: `server/src/index.js`
- Verification: source_code_inspection
- Description: server/src/index.js configures cors middleware with origin: '*', allowing web pages on any external domain to make requests to the backend API.
- Impact: Enables cross-origin read and mutation capabilities from arbitrary domains when clients interact with the API.
- Recommendation: Restrict CORS origins to authorized frontend domains specified via environment variable (e.g. process.env.ALLOWED_ORIGINS) rather than using a wildcard.
- Evidence:
  - `server/src/index.js:27-30` — Wildcard origin '*' is configured across all API routes

### API-unauthenticated-demo-endpoint — Unauthenticated Demo Login Route Issues Valid Production JWTs
- Severity: medium
- Confidence: high
- Status: verified
- Affected asset: `server/src/routes/auth.js`
- Verification: source_code_inspection
- Description: The /api/auth/demo-login endpoint unconditionally returns a valid, signed JWT for user 'usr_john_doe' without requiring credentials.
- Impact: Allows any unauthenticated user to obtain legitimate session credentials and interact with user resources without authentication.
- Recommendation: Disable or remove the demo-login endpoint in production environments, or protect it behind strict environment gating (e.g. process.env.NODE_ENV !== 'production').
- Evidence:
  - `server/src/routes/auth.js:132-150` — Unauthenticated endpoint issues signed JWT without requiring a password or secret

### API-error-message-disclosure — Central Error Handler Reflects Raw Exception Messages
- Severity: low
- Confidence: high
- Status: verified
- Affected asset: `server/src/index.js`
- Verification: source_code_inspection
- Description: server/src/index.js implements a central error handler that includes err.message directly in 500 JSON responses.
- Impact: Leaking database exception details, query parameters, or file paths assists attackers in fingerprinting backend architecture and debugging injection vectors.
- Recommendation: Sanitize production error responses to return generic messages (e.g. 'An unexpected error occurred') while logging detailed diagnostics only to secure server logs.
- Evidence:
  - `server/src/index.js:56-62` — Raw error message string is reflected back to the HTTP client on unhandled exceptions

### WS-unauthorized-room-join — Missing Room Authorization on WebSocket match:join Allows Eavesdropping
- Severity: high
- Confidence: high
- Status: verified
- Affected asset: `server/src/services/socketService.js`
- Verification: source_code_inspection
- Description: In server/src/services/socketService.js, the match:join event handler subscribes the client socket to the match room room without verifying that socket.userId is an authorized member of that match.
- Impact: Allows an authenticated attacker to join arbitrary match chat rooms and intercept real-time conversation messages and signaling events of other users.
- Recommendation: Query the Match model or database before socket.join to confirm socket.userId is either user1 or user2 in the match, rejecting unauthorized room join requests.
- Evidence:
  - `server/src/services/socketService.js:54-58` — Clients can join any match room without membership or ownership verification

### WS-unauthorized-call-initiation — WebRTC Call Signaling Lacks Match Validation Prior to Direct Invocations
- Severity: medium
- Confidence: high
- Status: verified
- Affected asset: `server/src/services/socketService.js`
- Verification: source_code_inspection
- Description: The call:initiate event accepts arbitrary calleeId and matchId parameters from the client and broadcasts call:incoming without validating whether an active, valid match exists between the caller and callee.
- Impact: Enables harassment and unsolicited audio/video call spam against arbitrary users on the platform.
- Recommendation: Verify active match relationship and recipient consent prior to establishing WebRTC signaling state and dispatching incoming call alerts.
- Evidence:
  - `server/src/services/socketService.js:69-75` — Call initiation registers and broadcasts incoming call payload without checking match validity

### CRYPTO-hardcoded-secret-and-demo-password — Hardcoded Secret Fallback and Static Demo Password Present in Repository Code
- Severity: high
- Confidence: high
- Status: verified
- Affected asset: `server/src/services/socketService.js`
- Verification: source_code_inspection
- Description: server/src/services/socketService.js:6 duplicates the hardcoded fallback JWT_SECRET string ('sparkduo_super_secret_jwt_key_2026_dev_prod'), and server/src/routes/auth.js:109 embeds a plaintext demo password check ('Demo@123') directly in application logic.
- Impact: Enables unauthorized access, token forgery across WebSocket sessions, and credential compromise if code is exposed.
- Recommendation: Extract all secrets into environment variables without fallback values in source code, and remove hardcoded password strings.
- Evidence:
  - `server/src/services/socketService.js:6-6` — Hardcoded secret duplicated in socket service

### INP-unbounded-message-payload — Unbounded Message Text Length Allows Database and Memory Bloat
- Severity: low
- Confidence: high
- Status: verified
- Affected asset: `server/src/routes/matches.js`
- Verification: source_code_inspection
- Description: POST /api/matches/:matchId/messages verifies that req.body.text is not empty, but enforces no maximum string length bound. Callers can submit multi-megabyte text payloads, consuming disproportionate database storage and heap memory.
- Impact: Storage exhaustion and potential denial of service if oversized messages are repeatedly submitted.
- Recommendation: Enforce a reasonable upper bound on message length (e.g. max 2000 characters) in route validation.
- Evidence:
  - `server/src/routes/matches.js:213-215` — Message validation only checks for presence, lacking any maximum character constraint

### DATA-plaintext-local-datastore — Unencrypted Local JSON File Fallback Stores Application Data in Repository Directory
- Severity: medium
- Confidence: high
- Status: verified
- Affected asset: `server/src/config/db.js`
- Verification: source_code_inspection
- Description: server/src/config/db.js implements an automatic fallback persistent store that writes daters, messages, matches, and preferences directly to a plaintext JSON file (server/data-store.json). If deployed in this mode or committed to source control, sensitive personal dating information and communication transcripts are stored unencrypted on disk.
- Impact: Local or repository exposure of daters' personal profiles, message logs, and location preferences.
- Recommendation: Ensure data-store.json is added to .gitignore, and disallow fallback file storage in staging and production environments by requiring a valid managed database connection.
- Evidence:
  - `server/src/config/db.js:14-16` — Fallback database persists user profiles and messages into an unencrypted local JSON file

### DEP-vite-dev-server-vulnerabilities — Vite Dev Server Dependency Vulnerabilities in Client Package
- Severity: high
- Confidence: high
- Status: verified
- Affected asset: `client/package.json`
- Verification: source_code_inspection
- Description: client/package.json:31 specifies vite version ^5.4.21. National and GitHub advisory databases report multiple vulnerabilities in Vite <=6.4.3 (including GHSA-587h-7wmj-h5pm High severity Windows path handling, GHSA-4w7w-66w2-5vf9 path traversal, and esbuild GHSA-67mh-4wv8-2f99 dev server request bypass).
- Impact: Path traversal and arbitrary command execution during local development if malicious projects or crafted requests reach the Vite dev server on Windows.
- Recommendation: Upgrade vite in client/package.json to version 6.4.4+ or 8.x to remediate known dev server path traversal and command execution advisories.
- Evidence:
  - `client/package.json:31-31` — client/package.json pins Vite to a version vulnerable to path traversal and dev server exploitation

### INFRA-missing-security-headers — Missing Standard HTTP Security Headers (Helmet Not Configured)
- Severity: low
- Confidence: high
- Status: verified
- Affected asset: `server/src/index.js`
- Verification: source_code_inspection
- Description: server/src/index.js mounts express, cors, and morgan middleware, but does not configure standard HTTP security response headers (such as helmet). Responses lack X-Content-Type-Options, Strict-Transport-Security, X-Frame-Options, and Content-Security-Policy.
- Impact: Leaves browser clients susceptible to MIME-type sniffing, clickjacking embedding, and protocol downgrade without HSTS enforcement.
- Recommendation: Install and mount helmet middleware (e.g. app.use(helmet())) to inject standard defensive HTTP headers.
- Evidence:
  - `server/src/index.js:26-33` — Express server sets up cors, json, and morgan, but omits helmet or equivalent security headers

### BIZ-unauthenticated-workflow-override — Unauthenticated State Transition Overrides Core Dater Duo Drop Workflow
- Severity: medium
- Confidence: high
- Status: verified
- Affected asset: `server/src/routes/duo.js`
- Verification: source_code_inspection
- Description: POST /api/duo/select utilizes optionalAuth without requiring user verification. When accessed unauthenticated, it defaults userId to 'usr_john_doe' and locks in a candidate selection, mutating the active DuoDrop state and forging match records for that account.
- Impact: Unauthorized mutation of user dating choices and race condition injection in the core matchmaking workflow.
- Recommendation: Enforce requireAuth on /api/duo/select to prevent unauthorized or anonymous callers from triggering choice lock-ins.
- Evidence:
  - `server/src/routes/duo.js:82-84` — Endpoint allows unauthenticated callers to execute state transitions for John Doe

### FE-insecure-token-storage-and-missing-framing — Browser LocalStorage Token Persistence and Missing Frame Ancestors
- Severity: medium
- Confidence: high
- Status: verified
- Affected asset: `client/src/services/api.js`
- Verification: source_code_inspection
- Description: client/src/services/api.js stores the authenticated dater JWT in browser localStorage, accessible to any running script. Concurrently, the application lacks frame-ancestors CSP and X-Frame-Options headers, leaving the dating interface vulnerable to clickjacking overlay attacks.
- Impact: Allows token extraction if client scripts are compromised, and enables UI redressing/clickjacking.
- Recommendation: Migrate authentication tokens to secure, HttpOnly, SameSite cookies, and configure Content-Security-Policy: frame-ancestors 'none'.
- Evidence:
  - `client/src/services/api.js:32-33` — JWT is read from and written to browser localStorage without HttpOnly protection

### MOB-cleartext-and-insecure-backup — Cleartext Traffic Permitted and Sensitive Auth Token Exposed via Android Backup
- Severity: high
- Confidence: high
- Status: verified
- Affected asset: `client/capacitor.config.json`
- Verification: static_code_inspection
- Description: The Android application package enables cleartext HTTP traffic (usesCleartextTraffic=true in AndroidManifest.xml and cleartext: true in capacitor.config.json) and allows full application backup (android:allowBackup=true). In conjunction with storing JWT auth tokens in localStorage, sensitive credentials can be intercepted in transit on untrusted networks or extracted via adb backup.
- Impact: Unencrypted HTTP allows man-in-the-middle credential and chat interception over local Wi-Fi. In addition, allowBackup permits unauthorized extraction of user sessions from physical devices.
- Recommendation: Set android:usesCleartextTraffic="false" and cleartext: false for production builds, set android:allowBackup="false" in AndroidManifest.xml, and migrate JWT storage to Capacitor Secure Storage plugin.
- Evidence:
  - `client/capacitor.config.json:7-10` — Capacitor server configuration permits cleartext HTTP network requests
  - `client/android/app/src/main/AndroidManifest.xml:6-11` — AndroidManifest enables cleartext traffic and backup extraction of application data

### AVAIL-unbounded-chat-and-lack-of-rate-limiting — Global Absence of Rate Limiting and Unthrottled Resource Consumption
- Severity: medium
- Confidence: high
- Status: verified
- Affected asset: `server/src/index.js`
- Verification: static_code_inspection
- Description: The Express application and Socket.IO server do not implement rate limiting, concurrency caps, or message throttling across any HTTP endpoints or WebSocket events. An attacker can send thousands of messages or connection requests in seconds, exhausting memory and server event loops.
- Impact: Denial of service against real-time chat and matchmaking services; memory exhaustion from unthrottled concurrent connections and message arrays.
- Recommendation: Implement express-rate-limit on all API endpoints and integrate sliding-window message velocity limiting in Socket.IO handlers.
- Evidence:
  - `server/src/index.js:26-35` — Express application registers no rate limiting middleware before route handlers
  - `server/src/services/socketService.js:47-64` — Socket message event broadcasts immediately without message frequency throttling

### LOG-absence-of-security-audit-logging — Absence of Security Event Audit Logging and Centralized Monitoring
- Severity: low
- Confidence: high
- Status: verified
- Affected asset: `server/src/index.js`
- Verification: static_code_inspection
- Description: The application lacks any dedicated security event logging mechanism. Critical security events—including authentication failures, brute force attempts, unauthorized resource access attempts, and administrative actions—are not logged or structured. The server only utilizes Morgan in dev mode to log HTTP verbs to stdout without persistent retention or alert monitoring.
- Impact: In the event of an attack or breach, security incident responders have no forensic audit trail to investigate unauthorized access, account takeover, or data exfiltration.
- Recommendation: Implement structured JSON security logging (e.g. Winston or Pino) capturing authentication attempts (success/failure, email hash/id, client IP, user agent) and authorization failures, and pipe to a persistent log store.
- Evidence:
  - `server/src/index.js:32-32` — Logging is limited to generic HTTP verb outputs in dev format without security metadata
  - `server/src/routes/auth.js:82-85` — Failed authentication events return error responses without recording security log audit entries

### TESTSEC-absence-of-security-regression-tests — Complete Absence of Automated Security and Authorization Regression Testing
- Severity: medium
- Confidence: high
- Status: verified
- Affected asset: `server/package.json`
- Verification: static_code_inspection
- Description: The project lacks any automated test infrastructure, security test suites, or CI regression testing. Critical authorization boundaries (e.g. IDOR on /api/matches/:matchId/messages), token validation logic, and WebSocket room join authorization have zero automated test coverage.
- Impact: Code modifications and refactors can inadvertently introduce or reintroduce severe security vulnerabilities without regression alerts.
- Recommendation: Implement an automated integration test framework (e.g. Vitest + Supertest) covering authentication flows, authorization checks (preventing IDOR regressions), and WebSocket event boundaries, and integrate into a CI pipeline.
- Evidence:
  - `server/package.json:6-9` — Server configuration lacks test runner or test command definitions
  - `client/package.json:7-14` — Client configuration lacks test runner or automated testing suites

### Check outcomes by type

| Check type | Passed | Failed | Inconclusive | Not tested | Blocked | Not applicable |
|---|---:|---:|---:|---:|---:|---:|
| discovery | 7 | 0 | 0 | 0 | 0 | 0 |
| risk_assessment | 7 | 0 | 0 | 0 | 0 | 0 |
| security_control | 34 | 42 | 13 | 0 | 0 | 33 |

## Coverage and limitations

- Skill execution is performed by the configured AI coding agent or explicitly authorized analysis tool; the CLI records and validates submitted results.
- Discovery checks are inventory outcomes and are not security-control passes.
- Mock fixtures are excluded from real audit coverage.
- Unexecuted skills and checks are not considered passed.
- No source code was modified by the orchestrator.

## Conclusion

This report is a scoped source-review record, not a penetration-test certification or guarantee of security.

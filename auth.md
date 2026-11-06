# SparkDuo: Complete Authentication & Authorization System Architecture (Zero-Trust Model)

> **Document Version:** 1.0.0  
> **Target System:** SparkDuo Dating Platform (Node.js/Express, MongoDB/PostgreSQL, React/Redux/Capacitor)  
> **Status:** Architecture Blueprint & Implementation Standard  
> **Last Updated:** November 2026

---

## 1. Executive Summary & Security Philosophy

SparkDuo handles highly sensitive, intimate personal data: user identities, romantic preferences, private chat transcripts, live audio/video calls, and physical date locations. Consequently, security cannot be an afterthought or a simple perimeter check.

We adhere to a **Zero-Trust Security Architecture**:
1. **Never Trust, Always Verify:** Every incoming request must be cryptographically verified and checked against resource ownership boundaries (Anti-BOLA/IDOR).
2. **Least Privilege by Default:** Users, background tasks, and API services operate with the bare minimum permissions necessary.
3. **Defense in Depth:** Multiple independent security layers (rate limiting, secure cookie flags, memory-only access tokens, schema validation, CSRF defenses, timing attack mitigation) ensure that if one layer fails, others prevent compromise.
4. **Assume Breach & Fast Revocation:** Authentication tokens must be revocable in real time. Compromised credentials or tokens must be neutralizable without waiting for expiration.

---

## 2. Current State ("As-Is") vs. Target State ("To-Be") Gap Analysis

| Security Dimension | Current Implementation ("As-Is") | Target Production Architecture ("To-Be") | Risk Addressed |
| :--- | :--- | :--- | :--- |
| **Token Storage** | `localStorage` (`sparkduo_token`) | **Memory (State/Closure)** for Access Token + **HttpOnly, Secure, SameSite=Strict** Cookie for Refresh Token | Eliminates Token Exfiltration via Cross-Site Scripting (XSS) (CWE-79 / OWASP A03) |
| **Token Lifespan** | Static 7-day JWT without refresh | **15-minute Access Token** + **7-day Rotating Refresh Token** with family tracking | Limits token replay window if intercepted; enforces fresh state |
| **Token Invalidation** | Impossible before 7-day expiration | **Token Revocation via Refresh Token Family Invalidation** + Redis/DB denylist | Stolen tokens can be revoked immediately on logout or password change |
| **Route Protection** | `optionalAuth` used on almost all routes | Strict **`requireAuth`** on all private endpoints; `optionalAuth` strictly limited to public discovery previews | Eliminates unauthorized access & fallback identity spoofing |
| **Authorization Model** | Ad-hoc checks inside route handlers | Structured **RBAC** (Roles: `USER`, `VERIFIED_USER`, `PREMIUM`, `MODERATOR`, `ADMIN`) + **ABAC/ReBAC** (Match participant ownership check) | Prevents Broken Object Level Authorization (BOLA/IDOR - OWASP API1) |
| **Brute Force Defense** | Basic IP-based rate limiter (30 req / 15 min) | Dual-layer: **IP Limiting + Progressive Account Lockout** (exponential backoff after 5 failures) + CAPTCHA trigger | Protects against credential stuffing & distributed botnets |
| **Password Hashing** | Bcrypt (10 rounds) | **Argon2id** (or Bcrypt with 12 rounds + dedicated pepper) + strict entropy checks | Mitigates GPU/ASIC rainbow table cracking |
| **CSRF Defense** | Relying on bearer header (unsafe once cookies are used) | **SameSite=Strict Cookies** + Custom `X-CSRF-Token` / Origin-Header validation on mutation endpoints | Prevents Cross-Site Request Forgery (CSRF) |
| **Session Control** | No session tracking; single user can log in unbounded | **Device-aware Sessions** (IP, User-Agent, Device ID); ability to view active sessions and "Log Out Everywhere" | Account takeover detection & session visibility |
| **WebSocket Security** | Single token validation at initial handshake | Initial handshake validation + **periodic in-flight heartbeat verification** + immediate disconnect on session revocation | Prevents unauthorized persistent socket connections |
| **Anti-Enumeration** | Response timing/message differences disclose email existence | **Constant-time string comparisons** (`crypto.timingSafeEqual`) and **uniform responses** for registration/login | Prevents user enumeration and account harvesting |

---

## 3. Core Authentication Flow Specifications

```mermaid
flowchart TD
    subgraph Client ["Client Browser / Mobile App"]
        C1[User Enters Credentials]
        C2[Store Access Token in Memory Only]
        C3[Cookie Stored in Browser Jar: httpOnly, Secure]
    end

    subgraph Edge ["Security Perimeter / Reverse Proxy"]
        E1[TLS 1.3 Termination]
        E2[DDoS & WAF Protection]
        E3[IP Rate Limiter]
    end

    subgraph AuthServer ["SparkDuo Auth Service"]
        A1{IP Rate Limit Exceeded?}
        A2{Account Locked?}
        A3[Verify Password Hash - Constant Time]
        A4[Generate Token Pair: AT 15m, RT 7d]
        A5[Persist Session Record with Device Fingerprint]
    end

    C1 --> E1 --> E2 --> E3 --> A1
    A1 -- Yes --> R1[429 Too Many Requests]
    A1 -- No --> A2
    A2 -- Yes --> R2[423 Locked / Delay Required]
    A2 -- No --> A3
    A3 -- Invalid --> R3[401 Invalid Credentials + Log Failure]
    A3 -- Valid --> A4 --> A5
    A5 --> C2
    A5 --> C3
```

### 3.1 Registration & Identity Onboarding Flow

1. **Client Submission:**
   - User submits `email`, `password`, `name`, `age`, `gender`, `interestedIn`.
2. **Password Entropy & Complexity Enforcement:**
   - Minimum 10 characters.
   - Must contain at least one uppercase letter, one lowercase letter, one number, and one special symbol (`[!@#$%^&*]`).
   - Rejection of common leaked passwords (via HaveIBeenPwned k-Anonymity bloom filter or top 100k dictionary).
3. **Sanitization & Normalization:**
   - Email is lowercased and trimmed.
   - Disposable email domains (`mailinator`, `tempmail`, etc.) are rejected.
4. **Duplicate Detection & Anti-Enumeration:**
   - If email is registered, respond with a generic success message: *"If this email is not already registered, a verification link has been sent."*
   - Send verification email containing a cryptographically secure random token (64 hex bytes generated via `crypto.randomBytes(32)`), hashed in the database with SHA-256, expiring in 24 hours.
5. **Initial Role Assignment:**
   - Role initialized as `UNVERIFIED_USER`. Swiping, messaging, and duo-comparison are gated until email verification is complete.

---

### 3.2 Dual-Token Architecture (Access Token + Refresh Token)

To balance **high performance** (stateless authorization at the edge) and **instant revocability** (stateful session management), we implement a dual-token strategy:

#### A. Access Token (Short-Lived, Stateless)
- **Format:** Signed JSON Web Token (JWT), using asymmetric `RS256` (or `HS256` with 512-bit secret).
- **Lifespan:** 15 minutes.
- **Payload:**
  ```json
  {
    "sub": "usr_948201a7d",
    "email": "user@sparkduo.app",
    "role": "USER",
    "isVerified": true,
    "sessionId": "ses_88291f0",
    "iat": 1793836800,
    "exp": 1793837700
  }
  ```
- **Storage:** Stored **strictly in application memory** (React state / Redux variable / closure). **Never** written to `localStorage` or `sessionStorage`.

#### B. Refresh Token (Long-Lived, Stateful, Rotated)
- **Format:** Cryptographically random opaque token (or JWT with unique `jti`), stored hashed (SHA-256) in the database.
- **Lifespan:** 7 days (sliding window).
- **Storage:** Stored in an **`httpOnly`**, **`Secure`**, **`SameSite=Strict`** cookie restricted to `Path=/api/auth`.
- **Cookie Attributes:**
  ```http
  Set-Cookie: sparkduo_rt=a7f9b8...; Path=/api/auth; HttpOnly; Secure; SameSite=Strict; Max-Age=604800
  ```

---

### 3.3 Silent Refresh & Token Rotation with Reuse Detection

Refresh Token Rotation (RTR) ensures that every time a refresh token is used to issue a new access token, the refresh token itself is invalidated and replaced with a new one.

```mermaid
sequenceDiagram
    autonumber
    actor User as Dater Browser
    participant Client as Frontend (Memory)
    participant API as SparkDuo Server
    participant DB as Redis / Mongo Session Store

    User->>Client: Triggers action after 15m (Access Token Expired)
    Client->>API: GET /api/duo/current [Bearer Token: Expired]
    API-->>Client: 401 Unauthorized (jwt_expired)
    
    Note over Client,API: Automatic Silent Refresh Interceptor
    Client->>API: POST /api/auth/refresh [Cookie: sparkduo_rt=T1]
    API->>DB: Lookup Session by hashed(T1)
    
    alt Token Valid & Active
        API->>DB: Invalidate T1, Issue & Hash T2 (Family F1)
        API-->>Client: 200 OK { accessToken: newAT } + Set-Cookie: sparkduo_rt=T2
        Client->>API: Retry original request: GET /api/duo/current [Bearer: newAT]
        API-->>Client: 200 OK [Duo Drop Payload]
    else Token Reused (Compromised / Replay Attack)
        Note over API,DB: CRITICAL: Token T1 was already consumed!
        API->>DB: Revoke entire Family F1 (Invalidate all sessions for user)
        API->>API: Log Security Alert: REFRESH_TOKEN_REUSE_DETECTED
        API-->>Client: 403 Forbidden (Session Revoked) + Clear Cookie
        Client->>User: Force Redirect to Login + Alert Notification
    end
```

#### Token Reuse Detection Mechanism (Token Families):
1. Every login initiates a `familyId`.
2. When Refresh Token $T_n$ is presented, the server validates it.
3. Server transitions status of $T_n$ to `USED` and issues $T_{n+1}$ under the same `familyId`.
4. If an attacker and a legitimate client both attempt to use $T_n$:
   - The second attempt sees that $T_n$ is already `USED`.
   - **Immediate Defense:** The server immediately destroys the entire `familyId` session tree, invalidating all associated tokens and forcing full re-authentication for all devices in that family.

---

### 3.4 Multi-Device Session Management

Users may be active across a desktop web browser and a native mobile device (Android/iOS via Capacitor).

1. **Session Registry (`sessions` table/collection):**
   - Each login generates a distinct `sessionId`.
   - Captures metadata: `userId`, `familyId`, `ipAddress`, `userAgent`, `deviceType` (Mobile / Desktop / Tablet), `lastActiveAt`, `isRevoked`.
2. **Session Inspection Endpoint (`GET /api/auth/sessions`):**
   - Allows users to review all logged-in devices:
     ```json
     [
       {
         "sessionId": "ses_01",
         "device": "Chrome on Windows 11",
         "ip": "103.21.244.12",
         "current": true,
         "lastActive": "2 minutes ago"
       },
       {
         "sessionId": "ses_02",
         "device": "SparkDuo Mobile (Pixel 8 / Android 15)",
         "ip": "49.36.120.4",
         "current": false,
         "lastActive": "3 hours ago"
       }
     ]
     ```
3. **Targeted & Global Revocation:**
   - `DELETE /api/auth/sessions/:sessionId` (Logs out a specific suspicious device).
   - `POST /api/auth/logout-all` (Invalidates all active sessions except current, or all sessions globally).

---

### 3.5 Password Reset & Account Recovery

To prevent account takeover via reset flows:
1. **Request Reset:** User submits email. Server always responds: *"If the account exists, a reset link has been dispatched."* (Prevents enumeration).
2. **Cryptographic Token:**
   - 32-byte cryptographically secure random token (`crypto.randomBytes(32).toString('hex')`).
   - Store `crypto.createHash('sha256').update(rawToken).digest('hex')` in DB.
   - Token expires in **15 minutes**.
   - Single-use flag (`used: true`).
3. **Execution:**
   - Client sends `rawToken` and `newPassword`.
   - Server validates hash and expiration.
   - Updates password with new hash.
   - **Crucial:** Immediately revokes **all** existing refresh tokens and sessions for this user.
   - Sends confirmation email: *"Your SparkDuo password was just changed. If you did not do this, contact support immediately."*

---

### 3.6 Multi-Factor Authentication (MFA / 2FA via TOTP)

Optional for daters, mandatory for Moderators and Admins:
1. **RFC 6238 Standard:** Time-based One-Time Passwords (compatible with Google Authenticator, Authy, 1Password).
2. **Setup:**
   - Server generates Base32 secret (`crypto.randomBytes(20)`).
   - Generates `otpauth://` URI and QR code.
   - User verifies 1 valid token before MFA is marked `active`.
3. **Backup Recovery Codes:**
   - Generates 10 single-use recovery codes (hashed in DB with bcrypt/Argon2).

---

### 3.7 WebSocket (Socket.io) Real-Time Authentication

WebSockets bypass HTTP request-response middleware, requiring specialized connection lifecycle security:
1. **Initial Handshake Auth:**
   - Client supplies access token in `auth.token` parameter.
   - Server verifies token signature, expiry, and user status.
2. **Socket Session Binding:**
   - Socket is bound to `userId` and joins isolated room `user_${userId}`.
   - Socket strictly prevented from joining arbitrary rooms without resource authorization checks.
3. **Token Expiration in Long-Lived Sockets:**
   - Since sockets can remain open for hours, the client sends an in-flight re-authentication event:
     ```javascript
     socket.emit('auth:renew', { token: newAccessToken });
     ```
   - Server validates renewed token. If token is invalid or user is revoked in DB/Redis, the server invokes `socket.disconnect(true)`.

---

## 4. Authorization Framework (RBAC & ABAC / ReBAC)

Authentication proves **who you are**; Authorization determines **what you are permitted to do**.

```mermaid
flowchart LR
    Req[Incoming API Request] --> MW1[requireAuth: Verify JWT]
    MW1 --> MW2[requireVerified: Email Check]
    MW2 --> MW3[requireRole: RBAC Permissions]
    MW3 --> MW4[verifyResourceBoundary: ABAC/ReBAC]
    MW4 --> Controller[Controller Logic Execution]
    
    MW1 -. Failure .-> R401[401 Unauthorized]
    MW2 -. Failure .-> R403V[403 Email Not Verified]
    MW3 -. Failure .-> R403R[403 Forbidden: Insufficient Role]
    MW4 -. Failure .-> R403B[403 Forbidden: BOLA Violation]
```

### 4.1 Role Hierarchy & Permissions Matrix (RBAC)

```
[ANONYMOUS] 
   └── [UNVERIFIED_USER] 
          └── [USER] (Standard Dater)
                 ├── [PREMIUM_USER] (Expanded duo filters, date concierge)
                 └── [MODERATOR] (Review reports, ban malicious users)
                        └── [ADMIN] (System config, security auditing)
```

| Permission Key | UNVERIFIED | USER | PREMIUM | MODERATOR | ADMIN |
| :--- | :---: | :---: | :---: | :---: | :---: |
| `auth:self` (Manage profile, settings) | Yes | Yes | Yes | Yes | Yes |
| `dating:swipe` (Candidate pool swiping) | No | Yes | Yes | No | No |
| `duo:compare` (Intentional Duo selection) | No | Yes | Yes | No | No |
| `matches:chat` (Messaging matched daters) | No | Yes | Yes | No | No |
| `dates:schedule` (Venue selection & scheduling) | No | Yes | Yes | No | No |
| `duo:unlimited_calibration` | No | No | Yes | No | No |
| `moderation:view_reports` | No | No | No | Yes | Yes |
| `moderation:ban_user` | No | No | No | Yes | Yes |
| `system:manage_keys` | No | No | No | No | Yes |
| `system:view_audit_logs` | No | No | No | Yes | Yes |

---

### 4.2 Resource-Based & Relationship Authorization (ReBAC / Anti-BOLA)

In a dating application, the most catastrophic vulnerabilities are Broken Object Level Authorization (BOLA/IDOR), allowing User A to read User B's chats, swipes, or date details by manipulating an `id` parameter.

#### Strict Relationship Rules:
1. **Match Conversation Access (`/api/matches/:matchId/messages`):**
   - The requesting `userId` must exist in `match.userIds` array.
   - The match status must be `active` (not `unmatched`, `expired`, or `blocked`).
   - If user is not an active participant, return **`404 Not Found`** or **`403 Forbidden`** immediately without exposing match metadata.
2. **Duo Drop Decision Isolation (`/api/duo/select`):**
   - The selected candidate must be one of the two candidates in the user's *current active* Duo Drop.
   - Users cannot submit selections for expired drops or drops belonging to other users.
3. **Date Scheduling Isolation (`/api/dates/:matchId/schedule`):**
   - Both daters must be mutually verified participants of the match.
   - Proposed times and venues require atomic two-way verification (User 1 proposes, User 2 accepts/counters).
4. **Candidate Profile Privacy:**
   - When returning a candidate profile, strip: `email`, `lastActiveAt` (if hidden in privacy settings), exact GPS coordinates (fuzzy distance only, e.g. "Within 5 miles"), internal compatibility scores, and past swipe records.

---

### 4.3 Defense-in-Depth Middleware Pipeline Implementation

```javascript
// Example Middleware Pipeline for SparkDuo API Routes

// 1. Strict Authentication
export const requireAuth = async (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader?.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Authentication required' });
  }

  const token = authHeader.split(' ')[1];
  try {
    const payload = jwt.verify(token, config.jwtPublicKey, { algorithms: ['RS256'] });
    
    // Check if session or user was revoked in Redis fast-cache
    const isRevoked = await checkSessionRevocation(payload.sessionId);
    if (isRevoked) {
      return res.status(401).json({ error: 'Session has been revoked. Please log in again.' });
    }

    req.user = payload;
    req.userId = payload.sub;
    next();
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      return res.status(401).json({ code: 'TOKEN_EXPIRED', error: 'Token expired' });
    }
    return res.status(401).json({ error: 'Invalid authentication token' });
  }
};

// 2. Role-Based Authorization
export const requireRole = (...allowedRoles) => (req, res, next) => {
  if (!req.user || !allowedRoles.includes(req.user.role)) {
    return res.status(403).json({ error: 'Forbidden: Insufficient privileges' });
  }
  next();
};

// 3. Resource Boundary Verification (Anti-BOLA/IDOR)
export const requireMatchParticipant = async (req, res, next) => {
  const { matchId } = req.params;
  const match = await Match.findById(matchId);
  
  if (!match) {
    return res.status(404).json({ error: 'Match not found' });
  }

  // Ensure requester is one of the two dater participants
  const isParticipant = match.userIds.some(id => id.toString() === req.userId.toString());
  if (!isParticipant) {
    logSecurityEvent('BOLA_VIOLATION_ATTEMPT', { userId: req.userId, matchId, ip: req.ip });
    return res.status(403).json({ error: 'Access denied: You are not a participant in this connection' });
  }

  req.match = match;
  next();
};
```

---

## 5. Comprehensive Security Points & Defense Matrix

### 5.1 OWASP API Security Top 10 (2023) Hardening

| OWASP API Standard | Vulnerability Description | SparkDuo Architectural Countermeasure |
| :--- | :--- | :--- |
| **API1:2023 - BOLA** | Manipulating `matchId`, `userId`, or `messageId` to access other users' data. | Mandatory `requireMatchParticipant` and `requireResourceOwner` middlewares on all entity-specific routes. Never accept `userId` from request body; always read from verified JWT `req.userId`. |
| **API2:2023 - Broken Auth** | Weak passwords, credential stuffing, token forgery. | Argon2id/Bcrypt 12 hashing; 15-minute access token lifespan; refresh token rotation; account lockout after 5 consecutive failed attempts. |
| **API3:2023 - BOPLA** | Mass assignment updating private fields (e.g. `role: 'ADMIN'`). | Strict Zod request body schemas with `.strict()`, rejecting unpermitted fields. Sensitive fields (`role`, `isVerified`) are immutable via public profile endpoints. |
| **API4:2023 - Unrestricted Resource Consumption** | DoS via oversized payloads, flood swipes, or unpaginated message queries. | Global request size capped at 500kb; pagination enforced (`limit` max 50); rate limits per IP and per authenticated user. |
| **API5:2023 - BFLA** | Regular user calling `/api/admin/metrics` or `/api/moderation/ban`. | Enforce `requireRole('ADMIN')` / `requireRole('MODERATOR')` hierarchy before any controller code executes. |
| **API6:2023 - Unrestricted Access to Sensitive Business Flows** | Bots scraping all dating profiles or mass auto-swiping. | Action quotas (e.g. max 50 swipes/hour for non-verified); anti-bot fingerprinting; velocity checks. |
| **API7:2023 - Server-Side Request Forgery (SSRF)** | Fetching external candidate photo URLs or webhooks. | Strict URL whitelist for profile image domains (Unsplash, Cloudinary, AWS S3); private IP ranges (`10.0.0.0/8`, `127.0.0.0/8`, `169.254.0.0/16`) blocked. |
| **API8:2023 - Security Misconfiguration** | Verbose error stack traces, unpatched dependencies, missing security headers. | Helmet security headers enabled; centralized error handler that sanitizes internal error details in production; automated npm audit in CI. |
| **API9:2023 - Improper Inventory Management** | Zombie or shadow API endpoints (e.g. `/api/v1/auth/insecure-login`). | Fully documented OpenAPI/Swagger specification; deprecation headers; staging-to-prod pipeline audits. |
| **API10:2023 - Unsafe Consumption of APIs** | Blindly trusting responses from third-party services (e.g. LLM scoring service). | Timeout limits, input validation on outgoing payloads, and sanitization of LLM responses prior to DB persistence. |

---

### 5.2 Protection Against Timing Attacks

When validating passwords, tokens, or security hashes, standard string comparisons (`===`) terminate at the first mismatched byte, creating timing discrepancies detectable by attackers.

**Implementation Standard:**
```javascript
import crypto from 'crypto';

// Safe constant-time comparison
export function constantTimeCompare(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string') return false;
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) {
    // Run dummy timing to prevent length leak
    crypto.timingSafeEqual(bufA, bufA);
    return false;
  }
  return crypto.timingSafeEqual(bufA, bufB);
}
```

In addition, user lookup failures in `/api/auth/login` must execute a dummy password comparison to ensure identical response duration whether an email exists or not:
```javascript
if (!user) {
  // Execute dummy hash comparison to eliminate response time variance
  await bcrypt.compare(password, DUMMY_HASH);
  return res.status(401).json({ error: 'Invalid email or password' });
}
```

---

### 5.3 Brute Force & Credential Stuffing Prevention

A multi-tiered rate limiting and lockout strategy:

```mermaid
flowchart TD
    Req[Login Request] --> CheckIP{IP Requests > 30 / 15min?}
    CheckIP -- Yes --> BlockIP[429 Too Many Requests]
    CheckIP -- No --> CheckAcct{Account Failures in 15min?}
    
    CheckAcct -- ">= 5 failures" --> LockAcct[Lock Account for 15m + Notify User via Email]
    CheckAcct -- "3 to 4 failures" --> Delay[Apply Progressive 2-second Delay + CAPTCHA]
    CheckAcct -- "< 3 failures" --> Verify[Proceed to Password Verification]
    
    Verify -- Success --> ResetCount[Reset Failed Attempts Counter to 0]
    Verify -- Failure --> Increment[Increment Failed Attempts Counter]
```

---

### 5.4 Token & Cookie Security Attributes

When cookies are issued for refresh tokens or session identifiers:

```http
Set-Cookie: sparkduo_rt=xyz...;
  Domain=sparkduo.in;
  Path=/api/auth;
  HttpOnly;                  <-- Inaccessible to JavaScript document.cookie (Defeats XSS)
  Secure;                    <-- Only sent over HTTPS
  SameSite=Strict;           <-- Never sent on cross-site requests (Defeats CSRF)
  Max-Age=604800;            <-- Explicit 7-day expiration
```

> **For Mobile / Capacitor:**  
> When the app runs inside a native webview (`capacitor://localhost`), third-party cookie restrictions or origin variations can occur. For Capacitor mobile targets, we use Capacitor's native HTTP plugin (`@capacitor-community/http`) or secure native storage (Android Keystore / iOS Keychain) to store the refresh token safely out of webview DOM access.

---

## 6. Architecture & Sequence Diagrams

### 6.1 End-to-End Registration & Verification Lifecycle

```mermaid
sequenceDiagram
    autonumber
    actor Dater as New User
    participant Client as SparkDuo Frontend
    participant Server as Auth API Server
    participant Mail as Email Service (SendGrid/Postmark)
    participant DB as Database

    Dater->>Client: Enters Email & Strong Password
    Client->>Server: POST /api/auth/register { email, password, name, age }
    Server->>Server: Validate Password Complexity & Normalize Email
    Server->>DB: Check existing email
    Server->>Server: Hash Password (Argon2id/Bcrypt salt=12)
    Server->>Server: Generate 32-byte Verification Token & Hash
    Server->>DB: Save User (role: UNVERIFIED_USER, verificationHash, expiresAt)
    Server->>Mail: Send Verification Link (contains rawToken)
    Server-->>Client: 201 Created { message: "Check your email to verify account" }
    
    Dater->>Mail: Clicks "Verify My SparkDuo Account" Link
    Mail->>Client: Opens sparkduo.app/verify?token=rawToken
    Client->>Server: POST /api/auth/verify-email { token: rawToken }
    Server->>Server: Hash rawToken with SHA-256
    Server->>DB: Find user by tokenHash and verify expiry
    Server->>DB: Update user: isEmailVerified = true, role = 'USER', delete tokenHash
    Server-->>Client: 200 OK { message: "Account verified! Welcome to SparkDuo." }
```

---

### 6.2 Token Refresh & Silent Re-Authentication Flow

```mermaid
sequenceDiagram
    autonumber
    actor User as Authenticated Dater
    participant Client as React App (Memory)
    participant Interceptor as Axios/Fetch Interceptor
    participant Server as API Gateway
    participant Redis as Session / Revocation Store

    User->>Client: Browses matches / sends message
    Client->>Interceptor: Request GET /api/matches
    Interceptor->>Interceptor: Check Access Token (is expired?)
    
    alt Token Still Valid
        Interceptor->>Server: GET /api/matches [Authorization: Bearer validAT]
        Server-->>Client: 200 OK (Matches Data)
    else Token Expired
        Note over Interceptor,Server: Trigger Silent Refresh Before Request
        Interceptor->>Server: POST /api/auth/refresh [Cookie: sparkduo_rt]
        Server->>Redis: Validate Refresh Token & Session
        Server->>Redis: Invalidate Old RT, Save New RT
        Server-->>Interceptor: 200 OK { accessToken: newAT } + New Cookie
        Interceptor->>Server: Retries GET /api/matches [Authorization: Bearer newAT]
        Server-->>Client: 200 OK (Matches Data)
    end
```

---

## 7. Database Schemas & Data Models

### 7.1 Enhanced User Schema (`models/User.js`)

```javascript
import mongoose from 'mongoose';

const userSchema = new mongoose.Schema({
  id: { type: String, required: true, unique: true, index: true },
  email: { 
    type: String, 
    required: true, 
    unique: true, 
    lowercase: true, 
    trim: true,
    index: true 
  },
  password: { 
    type: String, 
    required: true, 
    select: false 
  },
  role: { 
    type: String, 
    enum: ['UNVERIFIED_USER', 'USER', 'PREMIUM_USER', 'MODERATOR', 'ADMIN'], 
    default: 'UNVERIFIED_USER' 
  },
  isEmailVerified: { type: Boolean, default: false },
  emailVerificationTokenHash: { type: String, select: false },
  emailVerificationExpiresAt: { type: Date, select: false },
  
  // Account Lockout & Security
  failedLoginAttempts: { type: Number, default: 0 },
  lockUntil: { type: Date },
  passwordChangedAt: { type: Date },
  
  // Password Reset
  passwordResetTokenHash: { type: String, select: false },
  passwordResetExpiresAt: { type: Date, select: false },
  
  // Multi-Factor Authentication (MFA)
  mfaEnabled: { type: Boolean, default: false },
  mfaSecret: { type: String, select: false },
  mfaRecoveryCodes: { type: [String], select: false },

  // Profile fields (Dating metadata)
  name: { type: String, required: true },
  age: { type: Number, required: true },
  profession: { type: String },
  location: { type: String },
  photo: { type: String },
  bio: { type: String },
  tags: [String],
  mode: { type: String, enum: ['hybrid', 'duo_only'], default: 'hybrid' },
  showLastActive: { type: Boolean, default: true },
  lastActiveAt: { type: Date, default: Date.now },
  calibrationProgress: { type: Number, default: 0 }
}, {
  timestamps: true
});

// Virtual to determine if account is currently locked
userSchema.virtual('isLocked').get(function() {
  return !!(this.lockUntil && this.lockUntil > Date.now());
});
```

---

### 7.2 Session & Refresh Token Schema (`models/Session.js`)

```javascript
import mongoose from 'mongoose';

const sessionSchema = new mongoose.Schema({
  id: { type: String, required: true, unique: true, index: true },
  userId: { type: String, required: true, index: true },
  familyId: { type: String, required: true, index: true },
  refreshTokenHash: { type: String, required: true, select: false },
  isRevoked: { type: Boolean, default: false },
  
  // Device & Network Metadata
  deviceInfo: {
    userAgent: String,
    browser: String,
    os: String,
    deviceType: { type: String, enum: ['mobile', 'desktop', 'tablet', 'unknown'] },
  },
  ipAddress: { type: String, required: true },
  lastActiveAt: { type: Date, default: Date.now },
  expiresAt: { type: Date, required: true, index: { expires: '7d' } }
}, {
  timestamps: true
});
```

---

### 7.3 Security Audit Log Schema (`models/SecurityAuditLog.js`)

```javascript
import mongoose from 'mongoose';

const securityAuditLogSchema = new mongoose.Schema({
  eventType: {
    type: String,
    required: true,
    enum: [
      'AUTH_LOGIN_SUCCESS',
      'AUTH_LOGIN_FAILED',
      'AUTH_ACCOUNT_LOCKED',
      'AUTH_LOGOUT',
      'AUTH_PASSWORD_RESET_REQUESTED',
      'AUTH_PASSWORD_RESET_COMPLETED',
      'AUTH_MFA_ENABLED',
      'AUTH_TOKEN_REUSE_DETECTED',
      'AUTH_SESSION_REVOKED',
      'BOLA_VIOLATION_ATTEMPT',
      'RATE_LIMIT_EXCEEDED'
    ],
    index: true
  },
  userId: { type: String, index: true },
  ipAddress: { type: String, required: true },
  userAgent: { type: String },
  details: { type: mongoose.Schema.Types.Mixed },
  severity: { type: String, enum: ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'], default: 'LOW' }
}, {
  timestamps: true
});
```

---

## 8. Client-Side Secure State Architecture

```mermaid
flowchart TD
    subgraph Browser Storage
        CookieJar[Browser Cookie Jar: sparkduo_rt (httpOnly, Secure)]
        LocalStorage[LocalStorage: ONLY non-sensitive UI theme / sound prefs]
    end

    subgraph React Memory / Redux
        MemStore[Redux State: user profile, accessToken (in-memory)]
    end

    subgraph API Communication
        ClientReq[Axios / Fetch Client]
    end

    MemStore -->|Attach Authorization: Bearer AT| ClientReq
    CookieJar -->|Automatic withCredentials: true| ClientReq
    LocalStorage -.->|NEVER STORE TOKENS HERE| Forbidden[XSS Vulnerability]
```

### Client Rules:
1. **Never store tokens in `localStorage` or `sessionStorage`:** If an attacker succeeds in executing any arbitrary script via third-party libraries, NPM packages, or CDN injections, `localStorage` is instantly readable.
2. **Access Token in Redux State:** If the user refreshes the page, the in-memory access token disappears. The React app immediately calls `/api/auth/refresh` on page load (which succeeds automatically via the `httpOnly` cookie) and restores the access token into memory seamlessly.
3. **Multi-Tab Synchronization:** Use `BroadcastChannel('sparkduo_auth')` so that logging out in one browser tab immediately terminates sessions across all other open tabs without a page refresh.

---

## 9. Phased Implementation Roadmap

```mermaid
gantt
    title SparkDuo Authentication & Authorization Rollout
    dateFormat  YYYY-MM-DD
    section Phase 1: Critical Hardening
    Audit & Replace optionalAuth with requireAuth :2026-11-06, 2d
    Implement Dual-Layer Rate Limiting & Lockout :2026-11-08, 2d
    Sanitize User JSON & Eliminate Token Leaks   :2026-11-10, 1d
    section Phase 2: Dual Token & Session Store
    Implement HttpOnly Cookie Refresh Tokens      :2026-11-11, 3d
    Token Family Rotation & Reuse Detection      :2026-11-14, 2d
    Client In-Memory Storage & Axios Interceptor :2026-11-16, 2d
    section Phase 3: Authorization (RBAC & BOLA)
    Standardize Role Hierarchy Middleware       :2026-11-18, 2d
    Strict Resource Boundary (Matches, Dates)    :2026-11-20, 3d
    Security Audit Suite & IDOR Automated Tests  :2026-11-23, 2d
    section Phase 4: Account Recovery & MFA
    Password Reset via Cryptographic Token Hash  :2026-11-25, 2d
    TOTP 2FA for Moderation & Admin Accounts     :2026-11-27, 3d
```

### Next Immediate Milestones:
- [ ] **Milestone 1:** Replace `optionalAuth` with strict `requireAuth` on private routes (`matches`, `dates`, `duo`, `profile`).
- [ ] **Milestone 2:** Implement `auth.controller.js` and `session.controller.js` with `httpOnly` cookie support and token rotation.
- [ ] **Milestone 3:** Refactor client `api.js` and `authSlice.js` to eliminate `localStorage.getItem('sparkduo_token')` in favor of memory tokens and silent refresh.
- [ ] **Milestone 4:** Run full automated penetration test covering IDOR, BOLA, token replay, and rate limit evasion.

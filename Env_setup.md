# SparkDuo — Full-Stack Environment Architecture & Setup Guide

> **Target Audience:** Engineering Team & DevOps  
> **Target System:** SparkDuo Dating Platform (Node.js/Express, MongoDB/PostgreSQL, React 19/Redux, Capacitor)  
> **Status:** Active Standard (November 2026)

---

## 1. Executive Summary & Architecture Philosophy

SparkDuo strictly separates runtime behavior into two distinct modes:

```
┌────────────────────────────────────────────────────────────────────────┐
│                        SparkDuo Environment Modes                      │
├───────────────────────────────────┬────────────────────────────────────┤
│   🛠️ Development (NODE_ENV=dev)    │    🛡️ Production (NODE_ENV=prod)   │
├───────────────────────────────────┼────────────────────────────────────┤
│ • In-browser `__SPARKDUO_DEV__`   │ • Zero-Trust Perimeter Hardening   │
│ • Local MongoDB Atlas Dev Cluster │ • Dedicated Production MongoDB     │
│ • Interactive Swagger UI (/docs)  │ • Docs & Dev Endpoints Disabled    │
│ • Fast JWT Minting (/api/dev/token)│ • High-Entropy 256-bit Secrets    │
│ • Localhost & Mobile LAN CORS     │ • Strict HTTPS Domain CORS         │
│ • Detailed Morgan Debug Logging   │ • Minified Logs, Stack Traces Hidden│
└───────────────────────────────────┴────────────────────────────────────┘
```

This ensures that developer productivity is maximized during local development while production deployments adhere strictly to **Zero-Trust Security** principles.

---

## 2. Environment File Hierarchy

```
sparkduo/
├── .env.example                     # Root reference template
├── .gitignore                       # Ensures .env.* files are never committed to Git
├── server/
│   ├── .env.development            # Active development backend credentials & dev flags
│   ├── .env.production             # Production credentials template & security gates
│   └── .env.example                # Documented reference for all backend variables
└── client/
    ├── .env.development            # Active development frontend configuration
    ├── .env.production             # Production API target & hardening flags
    └── .env.example                # Documented reference for all frontend variables
```

### Loading Precedence:
1. **In Development (`NODE_ENV=development`):**
   - Backend checks: `server/.env.development.local` → `server/.env.development` → `server/.env.local` → `server/.env`
   - Frontend checks: `client/.env.development.local` → `client/.env.development` → `client/.env.local` → `client/.env`
2. **In Production (`NODE_ENV=production`):**
   - Backend checks: `server/.env.production` → `server/.env`
   - Frontend checks: `client/.env.production` → `client/.env`

---

## 3. Environment Variables Reference

### 3.1 Backend Variables (`server/.env.*`)

| Variable | Type | Development Default | Production Requirement | Purpose & Security Impact |
| :--- | :--- | :--- | :--- | :--- |
| `NODE_ENV` | `string` | `development` | `production` | Switches server between dev and prod modes. |
| `PORT` | `number` | `5000` | `5000` (or platform `$PORT`) | Server listening port. |
| `DB_TYPE` | `string` | `mongo` | `mongo` | Database adapter (`mongo`, `postgres`, or `memory`). |
| `MONGODB_URI` | `string` | Dev Atlas connection URI | Production MongoDB Atlas URI | Database connection string. Must never be shared publicly. |
| `JWT_SECRET` | `string` | Dev test secret key | High-entropy key (≥64 chars) | Cryptographic signature secret for authentication tokens. |
| `JWT_EXPIRES_IN`| `string` | `7d` | `1d` | Token lifetime before expiration. |
| `ALLOWED_ORIGINS`| `csv` | Localhost, 127.0.0.1, LAN IP, Capacitor | `https://sparkduo.in,https://www.sparkduo.in` | CORS allowed origins. Enforces HTTPS on prod domains. |
| `LOG_LEVEL` | `string` | `debug` | `info` | Log verbosity. |
| `ENABLE_CONSOLE_LOGGER` | `boolean` | `true` | `false` | Enables colored Morgan HTTP logs in development terminal. |
| `ENABLE_SWAGGER` | `boolean` | `true` | `false` | Exposes `/api/docs` OpenAPI documentation. |
| `ENABLE_DEV_ROUTES` | `boolean` | `true` | `false` | Mounts `/api/dev/*` diagnostics and token minting. |
| `ALLOW_DEMO_LOGIN` | `boolean` | `true` | `false` | Allows single-click authentication via `/api/auth/demo-login`. |
| `MATCHMAKING_SERVICE_URL` | `string` | `http://localhost:8001/score` | `https://engine.sparkduo.in/score` | Internal Python matchmaking engine microservice endpoint. |

### 3.2 Frontend Variables (`client/.env.*`)

| Variable | Type | Development Default | Production Requirement | Purpose |
| :--- | :--- | :--- | :--- | :--- |
| `VITE_APP_ENV` | `string` | `development` | `production` | Vite runtime environment mode. |
| `VITE_API_URL` | `string` | `/api` (proxied by Vite) | `https://sparkduo.in/api` | API base URL. |
| `VITE_SOCKET_URL` | `string` | `http://localhost:5000` | `https://sparkduo.in` | WebRTC and Socket.IO signaling URL. |
| `VITE_MOBILE_DEV_URL` | `string` | `http://10.61.164.235:5000` | None (n/a) | LAN server URL for testing on physical phone over Wi-Fi. |
| `VITE_ENABLE_DEV_CONSOLE` | `boolean` | `true` | `false` | Exposes `window.__SPARKDUO_DEV__` in Chrome DevTools. |
| `VITE_ENABLE_DEBUG_LOGS` | `boolean` | `true` | `false` | Enables verbose console logging for API & sockets. |

---

## 4. Developer-Friendly Features in Development Mode

When running in **Development Mode**, the system provides specialized developer tools to accelerate building, testing, and debugging:

### 4.1 Floating Visual Dev Dashboard (1-Click UI Panel)
In the bottom-right corner of the application on `http://localhost:5173`, a discreet floating pill `[ ⚡ DEV DASHBOARD ]` is available. Clicking it opens a dark-mode glassmorphic control dashboard that allows you to:
- **1-Click Authentication**: Switch instantly between pre-configured test personas (`John Doe`, `Maya Lin`, `Elena Rostova`, `Marcus Chen`) without typing passwords.
- **Token Inspection**: Copy the active JWT bearer token to your clipboard with one click for cURL, Postman, or Swagger testing.
- **Real-Time Health & Database Diagnostics**: View backend latency, MongoDB connection status, and memory stats live.
- **Direct Link to Swagger Docs**: Opens `http://localhost:5000/api/docs` in a new tab.
- **Session Control**: Single-click "Clear Session" or "Reset Mock Data" to return to a clean baseline.

*(This component is strictly guarded with `isDev` and is completely unmounted in production builds).*

### 4.2 Interactive Dev Console Capabilities
All developer testing capabilities are consolidated inside the floating Dev Console dashboard:

- **Operations Tab (Single-Accordion View)**:
  - `POST /api/auth/demo-login`: 1-click authentication as preset dater John Doe.
  - `POST /api/dev/switch-persona`: Select pre-seeded personas (`maya`, `elena`, `marcus`, `julian`) or enter any custom user ID to dynamically materialize and sign in as that user without passwords.
  - `GET /api/auth/me`: Displays the active JWT bearer token with a 1-click "COPY TOKEN" button for cURL, Postman, or Swagger testing.
  - `GET /api/dev/status`: Displays live server health, latency ping, uptime, Node version, memory heap, and MongoDB status.
  - `SWAGGER UI ↗`: Quick launch button opening the interactive OpenAPI docs at `http://localhost:5000/api/docs`.
  - `RESET DATA`: Cleanses mock state and resets to the seed baseline.
  - `LOGOUT`: Safely wipes local session and returns to guest state.
- **Redux State Tab**:
  - Live inspection of all Redux slices (`auth`, `matches`, `duo`, `call`, `ui`) with 1-click "COPY REDUX STATE".
- **Test Accounts Tab**:
  - Reference directory of all available personas with names, roles, tags, and 1-click "LOGIN AS" buttons.

### 4.2 Terminal Startup Dashboard
When starting `npm run dev:server`, a branded developer dashboard appears in the terminal:

```
╔══════════════════════════════════════════════════════════════╗
║               ✨ SPARKDUO API SERVER [DEVELOPMENT]           ║
╠══════════════════════════════════════════════════════════════╣
║  • Mode:            DEVELOPMENT                              ║
║  • Local API:       http://localhost:5000                     ║
║  • Health Check:    http://localhost:5000/api/health          ║
║  • Swagger UI:      http://localhost:5000/api/docs            ║
║  • Dev Diagnostics: http://localhost:5000/api/dev/status      ║
║  • Dev Token Mint:  http://localhost:5000/api/dev/token       ║
║  • Test Account:    john.doe@sparkduo.app (Password: Demo@123) ║
╚══════════════════════════════════════════════════════════════╝
```

### 4.3 Developer Diagnostics & Endpoints (`/api/dev/*`)
Available only when `ENABLE_DEV_ROUTES=true` in development:
- **`GET /api/dev/status`**: System memory usage, heap, Node version, and database state.
- **`GET /api/dev/token?userId=<id>&name=<name>`**: Generates an instant signed JWT token for use in cURL, Postman, or Swagger testing without needing to enter a password.
- **`GET /api/dev/test-accounts`**: Returns pre-seeded test accounts and notes.
- **`POST /api/dev/reset-data`**: Clears dynamic mock state back to baseline.

> **Note:** In production mode, all `/api/dev/*` routes return `404 Not Found`.

---

## 5. Production Hardening & Fail-Fast Safeguards

In **Production Mode** (`NODE_ENV=production`):
1. **Secret Entropy Assertion:** The server validates `JWT_SECRET` at startup. If the key is less than 32 characters or uses known default/dev fallbacks, an immediate security alert is triggered.
2. **Leak Prevention:** 
   - Stack traces are stripped from API error responses (`errorHandler.js`).
   - Swagger documentation (`/api/docs`) is unmounted.
   - Browser console helpers (`window.__SPARKDUO_DEV__`) are completely excluded.
3. **Strict Origin Validation (CWE-346):**
   - Only `https://sparkduo.in`, `https://www.sparkduo.in`, and Capacitor apps are permitted.
   - Plain HTTP on production domains is blocked.
   - Subdomain suffix spoofing (e.g. `evilsparkduo.in`) is rejected.
4. **Rate Limiting:** Production limits are strictly enforced (500 requests per 15 minutes globally, 30 per 15 minutes on `/api/auth/*`).

---

## 6. How to Run & Build

### Development Mode (Default)
```bash
# 1. Install dependencies across root, server, and client
npm run install:all

# 2. Run both Backend Server and Frontend Client concurrently in Dev Mode
npm run dev

# 3. Or run them individually:
npm run dev:server   # Starts Node backend with --watch on http://localhost:5000
npm run dev:client   # Starts Vite on http://localhost:5173
```

### Production Mode
```bash
# 1. Build frontend client for production (outputs optimized static bundle to client/dist)
npm run build

# 2. Start production backend server
npm run start:prod
# or
npm start
```

### Running Test Suite
```bash
# Runs the full security and regression test suite (20 automated tests)
npm test
```

---

## 7. Generating Production Secrets

Before deploying to production, generate a cryptographically strong 256-bit+ JWT secret using Node.js crypto:

```bash
node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
```

Copy the generated 128-character hexadecimal string into `server/.env.production` as `JWT_SECRET`.


# Project Profile

- **Project:** sparkduo
- **Root:** `C:\Users\Ritesh\Downloads\sparkduo`
- **Audit ID:** `audit-20261031T232912Z-5053e4a1`
- **Framework version:** `0.4.1`

## Technology stack

### Languages
- `JavaScript (ES Modules)`
- `HTML5`
- `CSS3`

### Frameworks
- `Express.js 4.21.2`
- `React 19.3.1`
- `Vite 5.4.21`
- `Socket.io 4.8.4`
- `Capacitor 8.5.3`

### Package Managers
- `npm`

### Entry Points
- `server/src/index.js`
- `client/src/main.jsx`

### Api Surfaces
- `REST: /api/health`
- `REST: /api/auth`
- `REST: /api/candidates`
- `REST: /api/duo`
- `REST: /api/matches`
- `REST: /api/dates`
- `REST: /api/profile`
- `WebSocket: Socket.io real-time chat & WebRTC audio/video signaling`

### Auth Locations
- `server/src/middleware/auth.js`
- `server/src/routes/auth.js`
- `client/src/components/auth/AuthModal.jsx`

### Data Layer Locations
- `server/src/config/db.js`
- `server/src/models/index.js`
- `server/src/models/User.js`
- `server/src/models/Candidate.js`
- `server/src/models/DuoDrop.js`
- `server/src/models/Match.js`
- `server/src/models/Message.js`
- `server/src/models/Swipe.js`

### Security Config Locations
- `server/src/index.js (CORS setup)`
- `server/src/middleware/auth.js (JWT validation)`
- `server/src/config/db.js (database connection fallback)`

### Test Capabilities
- `oxlint (client linting: npm --prefix client run lint)`
- `vite build (client build verification)`

### Notable Paths
- `server/src/services/matchingEngine.js`
- `server/src/services/socketService.js`
- `client/src/context/CallContext.jsx`

### Coverage Limitations
- `Excludes active runtime fuzzing, credential cracking, or destructive attacks.`
- `Excludes .env and local data-store contents per framework policy.`

> Generated from reconnaissance output. This is discovery context, not a security verdict.

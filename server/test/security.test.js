import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import express from 'express';
import jwt from 'jsonwebtoken';
import { getJwtSecret } from '../src/middleware/auth.js';
import matchesRouter from '../src/routes/matches.js';
import authRouter from '../src/routes/auth.js';
import devRouter from '../src/routes/dev.js';
import { db } from '../src/config/db.js';

test('Security Suite: JWT Secret Resolution', () => {
  const secret = getJwtSecret();
  assert.ok(secret, 'JWT secret must not be empty');
  assert.ok(typeof secret === 'string', 'JWT secret must be a string');
  assert.notEqual(secret, 'sparkduo_super_secret_jwt_key_2026_dev_prod', 'Must not use legacy hardcoded dev/prod key');
});

test('Security Suite: IDOR & BOLA Boundary Protection on Matches', async (t) => {
  const app = express();
  app.use(express.json());
  app.use('/api/matches', matchesRouter);

  const server = http.createServer(app);
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const port = server.address().port;
  const baseUrl = `http://127.0.0.1:${port}`;

  t.after(() => {
    server.closeAllConnections?.();
    server.close();
  });

  // Ensure test users and match exist
  db.data.users['usr_malicious_attacker_999'] = { id: 'usr_malicious_attacker_999', name: 'Eve Attacker' };
  const testMatch = {
    id: 'match_test_secure_123',
    userId: 'usr_john_doe',
    candidateId: 'cand_maya',
    userIds: ['usr_john_doe', 'cand_maya'],
    timestamp: new Date().toISOString()
  };
  db.addMatch(testMatch, 'usr_john_doe');

  await t.test('Unauthenticated access to matches is rejected with 401 Unauthorized', async () => {
    const res = await fetch(`${baseUrl}/api/matches`);
    assert.equal(res.status, 401, 'Unauthenticated request must be blocked with 401');
  });

  await t.test('Authorized participant (John Doe) can access match conversation', async () => {
    const validToken = jwt.sign({ userId: 'usr_john_doe', email: 'john@sparkduo.app' }, getJwtSecret());
    const res = await fetch(`${baseUrl}/api/matches/match_test_secure_123/messages`, {
      headers: { 'Authorization': `Bearer ${validToken}` }
    });
    assert.equal(res.status, 200);
  });

  await t.test('Unauthorized third-party user is rejected with 403 Forbidden (Anti-IDOR)', async () => {
    const attackerToken = jwt.sign({ userId: 'usr_malicious_attacker_999', email: 'eve@attacker.com' }, getJwtSecret());
    const res = await fetch(`${baseUrl}/api/matches/match_test_secure_123/messages`, {
      headers: { 'Authorization': `Bearer ${attackerToken}` }
    });
    assert.equal(res.status, 403, 'Cross-user IDOR access must be blocked with 403 Forbidden');
    const data = await res.json();
    assert.match(data.error, /Forbidden/);
  });

  await t.test('Unbounded payload (>2000 chars) is rejected with 400 Bad Request', async () => {
    const validToken = jwt.sign({ userId: 'usr_john_doe', email: 'john@sparkduo.app' }, getJwtSecret());
    const giantPayload = 'A'.repeat(2500);
    const res = await fetch(`${baseUrl}/api/matches/match_test_secure_123/messages`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${validToken}`
      },
      body: JSON.stringify({ text: giantPayload })
    });
    assert.equal(res.status, 400);
    const data = await res.json();
    assert.match(data.error, /2000 characters/);
  });
});

test('Security Suite: Authentication & Password Verification', async (t) => {
  const app = express();
  app.use(express.json());
  app.use('/api/auth', authRouter);

  const server = http.createServer(app);
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const port = server.address().port;
  const baseUrl = `http://127.0.0.1:${port}`;

  t.after(() => {
    server.closeAllConnections?.();
    server.close();
  });

  await t.test('Demo login route returns a valid signed JWT token', async () => {
    const res = await fetch(`${baseUrl}/api/auth/demo-login`, { method: 'POST' });
    assert.equal(res.status, 200);
    const data = await res.json();
    assert.ok(data.token, 'Demo login must return token');
    const decoded = jwt.verify(data.token, getJwtSecret());
    assert.ok(decoded.userId);
  });

  await t.test('Invalid credentials return 401 Unauthorized', async () => {
    const res = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'john.doe@sparkduo.app', password: 'WrongPassword!' })
    });
    assert.equal(res.status, 401);
  });

  await t.test('Valid demo password (Demo@123) succeeds via bcrypt verification', async () => {
    const res = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'john.doe@sparkduo.app', password: 'Demo@123' })
    });
    assert.equal(res.status, 200);
    const data = await res.json();
    assert.ok(data.token);
  });

  await t.test('Production mode blocks fallback demo credentials when allowDemoLogin is false', async () => {
    const { default: config } = await import('../src/config/index.js');
    const prevIsProd = config.isProd;
    const prevAllowDemo = config.allowDemoLogin;
    config.isProd = true;
    config.allowDemoLogin = false;
    try {
      const loginRes = await fetch(`${baseUrl}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: 'demo@sparkduo.app', password: 'Demo@123' })
      });
      assert.equal(loginRes.status, 401, 'Demo fallback email must fail with 401 in production');

      const demoRes = await fetch(`${baseUrl}/api/auth/demo-login`, { method: 'POST' });
      assert.equal(demoRes.status, 403, 'Demo login endpoint must return 403 in production');
    } finally {
      config.isProd = prevIsProd;
      config.allowDemoLogin = prevAllowDemo;
    }
  });
});

test('Security Suite: CORS Origin Whitelist and Anti-Bypass Protection (CWE-346)', async (t) => {
  const { isAllowedOrigin } = await import('../src/config/index.js');

  await t.test('Legitimate production origins are permitted', () => {
    assert.equal(isAllowedOrigin('https://sparkduo.in'), true);
    assert.equal(isAllowedOrigin('https://www.sparkduo.in'), true);
    assert.equal(isAllowedOrigin('https://app.sparkduo.in'), true);
  });

  await t.test('Insecure HTTP on production domain is blocked in production mode', () => {
    const prevEnv = process.env.NODE_ENV;
    process.env.NODE_ENV = 'production';
    try {
      assert.equal(isAllowedOrigin('http://sparkduo.in'), false, 'Plain HTTP on production domain must be blocked');
      assert.equal(isAllowedOrigin('http://www.sparkduo.in'), false, 'Plain HTTP on production domain must be blocked');
    } finally {
      process.env.NODE_ENV = prevEnv;
    }
  });

  await t.test('Suffix bypass attacks are strictly blocked (e.g. evilsparkduo.in)', () => {
    assert.equal(isAllowedOrigin('https://evilsparkduo.in'), false);
    assert.equal(isAllowedOrigin('https://attacker-sparkduo.in'), false);
    assert.equal(isAllowedOrigin('https://fakeparkduo.in'), false);
    assert.equal(isAllowedOrigin('https://sparkduo.in.attacker.com'), false);
  });

  await t.test('Unrelated third-party origins are blocked', () => {
    assert.equal(isAllowedOrigin('https://malicious-site.com'), false);
    assert.equal(isAllowedOrigin('https://google.com'), false);
  });

  await t.test('Non-browser / same-origin requests without Origin header are permitted', () => {
    assert.equal(isAllowedOrigin(undefined), true);
    assert.equal(isAllowedOrigin(null), true);
  });
});

test('Security Suite: Dev vs Prod Environment Differentiation & Dev Tools Isolation', async (t) => {
  const app = express();
  app.use(express.json());
  app.use('/api/dev', devRouter);

  const server = http.createServer(app);
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const port = server.address().port;
  const baseUrl = `http://127.0.0.1:${port}`;

  t.after(() => {
    server.closeAllConnections?.();
    server.close();
  });

  await t.test('Dev diagnostic route (/api/dev/status) returns system info in development', async () => {
    const res = await fetch(`${baseUrl}/api/dev/status`);
    assert.equal(res.status, 200);
    const data = await res.json();
    assert.equal(data.status, 'online');
    assert.equal(data.environment, 'development');
    assert.ok(data.memory);
    assert.ok(data.database);
  });

  await t.test('Dev token generator (/api/dev/token) mints valid signed test JWT', async () => {
    const res = await fetch(`${baseUrl}/api/dev/token?userId=usr_tester_99`);
    assert.equal(res.status, 200);
    const data = await res.json();
    assert.ok(data.token);
    assert.equal(data.userId, 'usr_tester_99');

    // Verify token validity with current jwt secret
    const decoded = jwt.verify(data.token, getJwtSecret());
    assert.equal(decoded.userId, 'usr_tester_99');
    assert.equal(decoded.role, 'DEV_TESTER');
  });

  await t.test('Dev token generator resolves and materializes candidate persona (cand_maya)', async () => {
    const res = await fetch(`${baseUrl}/api/dev/token?userId=cand_maya&name=Maya+Lin`);
    assert.equal(res.status, 200);
    const data = await res.json();
    assert.ok(data.token);
    assert.equal(data.userId, 'cand_maya');
    assert.equal(data.name, 'Maya Lin');

    // Verify user can be queried by requireAuth / db.getUser
    const mayaUser = db.getUser('cand_maya');
    assert.ok(mayaUser, 'Persona user must exist in database');
    assert.equal(mayaUser.name, 'Maya Lin');
  });

  await t.test('Dev pre-configured test accounts are accessible for rapid testing', async () => {
    const res = await fetch(`${baseUrl}/api/dev/test-accounts`);
    assert.equal(res.status, 200);
    const data = await res.json();
    assert.ok(Array.isArray(data.accounts));
    assert.ok(data.accounts.some(a => a.email === 'john.doe@sparkduo.app'));
  });

  await t.test('Dev routes are strictly unmounted/blocked when dev routes disabled or in production', async () => {
    const { default: config } = await import('../src/config/index.js');
    const prevDevRoutes = config.enableDevRoutes;
    config.enableDevRoutes = false;
    try {
      const res = await fetch(`${baseUrl}/api/dev/status`);
      assert.equal(res.status, 404);
    } finally {
      config.enableDevRoutes = prevDevRoutes;
    }
  });
});


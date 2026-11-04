import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import express from 'express';
import jwt from 'jsonwebtoken';
import { getJwtSecret } from '../src/middleware/auth.js';
import matchesRouter from '../src/routes/matches.js';
import authRouter from '../src/routes/auth.js';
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

  // Ensure a test match exists for John Doe
  const testMatch = {
    id: 'match_test_secure_123',
    userId: 'usr_john_doe',
    candidateId: 'cand_maya',
    userIds: ['usr_john_doe', 'cand_maya'],
    timestamp: new Date().toISOString()
  };
  db.addMatch(testMatch, 'usr_john_doe');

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
});

import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import express from 'express';
import cookieParser from 'cookie-parser';
import jwt from 'jsonwebtoken';
import { getJwtSecret } from '../src/middleware/auth.js';
import candidatesRouter from '../src/routes/candidates.js';
import duoRouter from '../src/routes/duo.js';
import datesRouter from '../src/routes/dates.js';
import matchesRouter from '../src/routes/matches.js';
import profileRouter from '../src/routes/profile.js';
import { db } from '../src/config/db.js';

test('Integration Suite: Request Validation & Error Contracts Across API Routes', async (t) => {
  const app = express();
  app.use(express.json());
  app.use(cookieParser('test_secret'));

  app.use('/api/candidates', candidatesRouter);
  app.use('/api/duo', duoRouter);
  app.use('/api/dates', datesRouter);
  app.use('/api/matches', matchesRouter);
  app.use('/api/profile', profileRouter);

  const server = http.createServer(app);
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const port = server.address().port;
  const baseUrl = `http://127.0.0.1:${port}`;

  t.after(() => {
    server.closeAllConnections?.();
    server.close();
  });

  const testUserId = 'usr_integration_tester';
  db.data.users[testUserId] = {
    id: testUserId,
    name: 'Integration Tester',
    email: 'tester@sparkduo.app',
    role: 'USER',
    isEmailVerified: true,
    showLastActive: true
  };

  const validToken = jwt.sign({ userId: testUserId, email: 'tester@sparkduo.app' }, getJwtSecret());
  const authHeaders = {
    'Authorization': `Bearer ${validToken}`,
    'Content-Type': 'application/json'
  };

  // Seed test match
  const testMatchId = 'match_integ_test_101';
  db.addMatch({
    id: testMatchId,
    userId: testUserId,
    candidateId: 'cand_maya',
    candidate: { id: 'cand_maya', name: 'Maya Lin', dateActivities: [{ id: 'act_1', title: 'Coffee' }] },
    status: 'active'
  }, testUserId);

  await t.test('POST /api/candidates/swipe: Rejects invalid action with structured VALIDATION_ERROR details', async () => {
    const res = await fetch(`${baseUrl}/api/candidates/swipe`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({ candidateId: 'cand_maya', action: 'invalid_action' })
    });
    assert.equal(res.status, 400);
    const data = await res.json();
    assert.equal(data.code, 'VALIDATION_ERROR');
    assert.ok(Array.isArray(data.details));
    assert.equal(data.details[0].field, 'action');
  });

  await t.test('POST /api/candidates/swipe: Accepts valid swipe and records action', async () => {
    const res = await fetch(`${baseUrl}/api/candidates/swipe`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({ candidateId: 'cand_maya', action: 'like' })
    });
    assert.equal(res.status, 200);
    const data = await res.json();
    assert.equal(data.success, true);
    assert.ok(data.calibration);
  });

  await t.test('POST /api/duo/select: Rejects missing candidateId with 400', async () => {
    const res = await fetch(`${baseUrl}/api/duo/select`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({})
    });
    assert.equal(res.status, 400);
    const data = await res.json();
    assert.equal(data.code, 'VALIDATION_ERROR');
    assert.match(data.error, /candidateId is required/);
  });

  await t.test('POST /api/dates/:matchId/rank: Rejects empty activity array with 400', async () => {
    const res = await fetch(`${baseUrl}/api/dates/${testMatchId}/rank`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({ rankedActivityIds: [] })
    });
    assert.equal(res.status, 400);
    const data = await res.json();
    assert.equal(data.code, 'VALIDATION_ERROR');
    assert.match(data.error, /rankedActivityIds must be a non-empty array/);
  });

  await t.test('POST /api/dates/:matchId/schedule: Rejects incomplete proposal payload', async () => {
    const res = await fetch(`${baseUrl}/api/dates/${testMatchId}/schedule`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({ activityTitle: 'Matcha Tasting' }) // missing dateTime & venueName
    });
    assert.equal(res.status, 400);
    const data = await res.json();
    assert.equal(data.code, 'VALIDATION_ERROR');
    assert.match(data.error, /activityTitle, dateTime, and venueName are required/);
  });

  await t.test('POST /api/profile/last-active: Rejects non-boolean status toggle', async () => {
    const res = await fetch(`${baseUrl}/api/profile/last-active`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({ showLastActive: 'invalid_string' })
    });
    assert.equal(res.status, 400);
    const data = await res.json();
    assert.equal(data.code, 'VALIDATION_ERROR');
    assert.match(data.error, /showLastActive must be a boolean/);
  });

  await t.test('POST /api/profile/last-active: Accepts valid boolean toggle', async () => {
    const res = await fetch(`${baseUrl}/api/profile/last-active`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({ showLastActive: false })
    });
    assert.equal(res.status, 200);
    const data = await res.json();
    assert.equal(data.success, true);
    assert.equal(data.showLastActive, false);
  });

});

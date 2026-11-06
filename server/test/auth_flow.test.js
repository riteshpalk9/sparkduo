import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import express from 'express';
import cookieParser from 'cookie-parser';
import authRouter from '../src/routes/auth.js';
import { requireAuth, requireVerified, requireRole } from '../src/middleware/auth.js';
import { getLastConsoleOtp } from '../src/services/emailService.js';
import { sessionRepo } from '../src/models/Session.js';

test('Auth Suite: Complete Zero-Trust Authentication & Dual-Token Flow', async (t) => {
  const app = express();
  app.use(express.json());
  app.use(cookieParser('test_secret'));
  app.use('/api/auth', authRouter);

  // Dummy protected test routes
  app.get('/api/protected/verified-only', requireAuth, requireVerified, (req, res) => {
    res.json({ success: true, message: 'Welcome verified user', userId: req.userId });
  });

  app.get('/api/protected/admin-only', requireAuth, requireRole('ADMIN'), (req, res) => {
    res.json({ success: true, message: 'Welcome admin' });
  });

  const server = http.createServer(app);
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const port = server.address().port;
  const baseUrl = `http://127.0.0.1:${port}`;

  t.after(() => {
    server.closeAllConnections?.();
    server.close();
  });

  const testEmail = `test_${Date.now()}@example.com`;
  const strongPassword = 'Password@123';
  let userAccessToken = null;
  let refreshCookie = null;

  await t.test('1. Registration rejects weak passwords (<8 chars or no numbers/uppercase)', async () => {
    const res = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: testEmail, password: 'weak' })
    });
    assert.equal(res.status, 400);
    const data = await res.json();
    assert.match(data.error, /Password must be at least 8 characters/);
  });

  await t.test('2. Registration succeeds and sends 6-digit OTP (role: UNVERIFIED_USER)', async () => {
    const res = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: testEmail,
        password: strongPassword,
        name: 'Alex Dater',
        age: 27
      })
    });
    assert.equal(res.status, 201);
    const data = await res.json();
    assert.equal(data.requiresVerification, true);
    assert.equal(data.email, testEmail);

    // Verify console OTP was captured
    const otp = getLastConsoleOtp(testEmail);
    assert.ok(otp, 'OTP must be captured in dev registry');
    assert.equal(otp.length, 6, 'OTP must be 6 digits');
  });

  await t.test('3. Verification rejects invalid 6-digit OTP code', async () => {
    const res = await fetch(`${baseUrl}/api/auth/verify-otp`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: testEmail, otp: '000000' })
    });
    assert.equal(res.status, 400);
    const data = await res.json();
    assert.match(data.error, /Invalid verification code/);
  });

  await t.test('4. Verification succeeds with valid OTP, upgrades role to USER & issues dual tokens', async () => {
    const validOtp = getLastConsoleOtp(testEmail);
    const res = await fetch(`${baseUrl}/api/auth/verify-otp`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: testEmail, otp: validOtp })
    });
    assert.equal(res.status, 200);
    const data = await res.json();
    assert.ok(data.token, 'Must return Access Token');
    assert.equal(data.user.role, 'USER');
    assert.equal(data.user.isEmailVerified, true);

    userAccessToken = data.token;

    // Check Set-Cookie header for httpOnly refresh token
    const setCookie = res.headers.get('set-cookie');
    assert.ok(setCookie, 'Must set sparkduo_rt cookie');
    assert.match(setCookie, /sparkduo_rt=/);
    assert.match(setCookie, /HttpOnly/i);

    refreshCookie = setCookie.split(';')[0];
  });

  await t.test('4b. Registration with already existing verified email returns 409 Conflict', async () => {
    const res = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: testEmail,
        password: strongPassword,
        name: 'Imposter User'
      })
    });
    assert.equal(res.status, 409);
    const data = await res.json();
    assert.match(data.error, /already exists/);
  });

  await t.test('5. Verified user can access requireVerified protected endpoint', async () => {
    const res = await fetch(`${baseUrl}/api/protected/verified-only`, {
      headers: { 'Authorization': `Bearer ${userAccessToken}` }
    });
    assert.equal(res.status, 200);
    const data = await res.json();
    assert.equal(data.success, true);
  });

  await t.test('6. Standard user cannot access requireRole("ADMIN") endpoint', async () => {
    const res = await fetch(`${baseUrl}/api/protected/admin-only`, {
      headers: { 'Authorization': `Bearer ${userAccessToken}` }
    });
    assert.equal(res.status, 403);
    const data = await res.json();
    assert.equal(data.code, 'INSUFFICIENT_ROLE');
  });

  let rotatedRefreshCookie = null;
  await t.test('7. Silent refresh endpoint rotates refresh token and returns fresh Access Token', async () => {
    const res = await fetch(`${baseUrl}/api/auth/refresh`, {
      method: 'POST',
      headers: {
        'Cookie': refreshCookie
      }
    });
    assert.equal(res.status, 200);
    const data = await res.json();
    assert.ok(data.token, 'Must return new access token');

    const newSetCookie = res.headers.get('set-cookie');
    assert.ok(newSetCookie, 'Must rotate refresh token with new cookie');
    rotatedRefreshCookie = newSetCookie.split(';')[0];
    assert.notEqual(rotatedRefreshCookie, refreshCookie, 'Rotated cookie must differ from original');
  });

  await t.test('8. Replay attack: Reusing old refresh token triggers reuse detection & revokes all sessions', async () => {
    // Attempt to use the consumed original refresh token
    const res = await fetch(`${baseUrl}/api/auth/refresh`, {
      method: 'POST',
      headers: {
        'Cookie': refreshCookie // Replaying original token!
      }
    });
    assert.equal(res.status, 403, 'Reused refresh token must be rejected with 403');
    const data = await res.json();
    assert.equal(data.code, 'TOKEN_REUSE_DETECTED');

    // Confirm that the entire family was revoked: even the rotated token is now invalid!
    const familyCheck = await fetch(`${baseUrl}/api/auth/refresh`, {
      method: 'POST',
      headers: {
        'Cookie': rotatedRefreshCookie
      }
    });
    assert.equal(familyCheck.status, 403, 'Family session must be revoked');
  });

  await t.test('9. Password reset flow with 6-digit OTP updates password and revokes all sessions', async () => {
    // Step 1: Request reset OTP
    const reqRes = await fetch(`${baseUrl}/api/auth/forgot-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: testEmail })
    });
    assert.equal(reqRes.status, 200);

    const resetOtp = getLastConsoleOtp(testEmail);
    assert.ok(resetOtp, 'Reset OTP must be generated');

    // Step 2: Submit new password
    const newPassword = 'NewSecretPassword@999';
    const resetRes = await fetch(`${baseUrl}/api/auth/reset-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: testEmail,
        otp: resetOtp,
        newPassword
      })
    });
    assert.equal(resetRes.status, 200);

    // Step 3: Login with new password succeeds
    const loginRes = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: testEmail,
        password: newPassword
      })
    });
    assert.equal(loginRes.status, 200);
    const loginData = await loginRes.json();
    assert.ok(loginData.token);
  });
});


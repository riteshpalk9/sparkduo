import express from 'express';
import bcrypt from 'bcryptjs';
import rateLimit from 'express-rate-limit';
import { User, userRepo } from '../models/User.js';
import { db } from '../config/db.js';
import config from '../config/index.js';
import { 
  requireAuth, 
  generateAccessToken, 
  generateRefreshToken, 
  setRefreshTokenCookie, 
  clearRefreshTokenCookie 
} from '../middleware/auth.js';
import { sessionRepo, hashToken } from '../models/Session.js';
import { 
  sendOtpEmail, 
  generateNumericOtp, 
  hashOtp, 
  verifyOtpHash, 
  getLastConsoleOtp 
} from '../services/emailService.js';
import { logSecurityEvent } from '../utils/auditLogger.js';
import { validateRequest } from '../middlewares/validate.js';
import {
  registerSchema,
  loginSchema,
  verifyOtpSchema,
  resendOtpSchema,
  forgotPasswordSchema,
  resetPasswordSchema
} from '../schemas/auth.schema.js';

const router = express.Router();

// Rate limiter for authentication endpoints (prevents brute-force / credential stuffing)
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 40, // 40 attempts per 15 minutes per IP
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many authentication attempts. Please try again in 15 minutes.' }
});

// Strict rate limiter for OTP requests (max 10 requests per 10 minutes)
const otpLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  max: 10,
  message: { error: 'Too many OTP requests. Please wait before requesting another code.' }
});

// Bcrypt hash for demo dater account (password: Demo@123)
const DEMO_PASSWORD_HASH = '$2b$10$EFnaUMaiHxZigSWQI73vxuTDs9x1nkhxhlrjOnrF3rfoEWjJuk/LW';
// Dummy hash used for constant-time comparison against missing users (anti-timing attacks)
const DUMMY_HASH = '$2b$10$2u1c9K9o/J3Y8jOQ1W7bdeF5C6F7E8A9B0C1D2E3F4A5B6C7D8E9F';

/**
 * Helper: Validate password strength (min 8 chars, uppercase, lowercase, number)
 */
function validatePasswordStrength(password) {
  if (!password || typeof password !== 'string') return false;
  if (password.length < 8) return false;
  const hasUpper = /[A-Z]/.test(password);
  const hasLower = /[a-z]/.test(password);
  const hasDigit = /[0-9]/.test(password);
  return hasUpper && hasLower && hasDigit;
}

/**
 * POST /api/auth/register
 * Step 1: Creates account with UNVERIFIED_USER role and dispatches 6-digit email OTP
 */
router.post('/register', authLimiter, validateRequest(registerSchema), async (req, res) => {
  try {
    const { email, password, name, age, profession, location } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }

    if (!validatePasswordStrength(password)) {
      return res.status(400).json({ 
        error: 'Password must be at least 8 characters long and include an uppercase letter, a lowercase letter, and a number.' 
      });
    }

    const cleanEmail = email.toLowerCase().trim();

    // Check if email already registered
    const existingUser = await userRepo.findByEmail(cleanEmail);

    if (existingUser) {
      if (existingUser.isEmailVerified) {
        return res.status(409).json({ error: 'An account with this email already exists. Please log in.' });
      }
      // If user exists but is not verified, generate and resend fresh OTP
      const otp = generateNumericOtp();
      existingUser.otpHash = hashOtp(otp);
      existingUser.otpExpiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes
      existingUser.otpAttempts = 0;
      await existingUser.save();

      await sendOtpEmail({ email: cleanEmail, otp, type: 'verification' });

      return res.status(200).json({
        success: true,
        requiresVerification: true,
        email: cleanEmail,
        message: 'Account pending verification. A fresh 6-digit code has been sent to your email.'
      });
    }

    // Generate 6-digit OTP
    const otp = generateNumericOtp();
    const otpHash = hashOtp(otp);
    const otpExpiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes

    const userId = 'usr_' + Date.now();
    const newUser = await userRepo.create({
      id: userId,
      email: cleanEmail,
      password,
      role: 'UNVERIFIED_USER',
      isEmailVerified: false,
      otpHash,
      otpExpiresAt,
      otpAttempts: 0,
      name: name?.trim() || 'New Dater',
      age: Number(age) || 26,
      profession: profession?.trim() || 'Creative Professional',
      location: location?.trim() || 'Chicago, IL',
      calibrationProgress: 0,
      swipesCount: 0
    });

    // Sync to in-memory fallback (non-production only)
    if (!config.isProd) {
      db.updateUser(newUser.toJSON(), newUser.id);
    }

    // Send email or console OTP; roll back newly created unverified account if delivery fails
    try {
      await sendOtpEmail({ email: cleanEmail, otp, type: 'verification' });
    } catch (emailErr) {
      try {
        if (typeof newUser.deleteOne === 'function') {
          await newUser.deleteOne();
        }
        if (!config.isProd && db.data?.users?.[newUser.id]) {
          delete db.data.users[newUser.id];
          db.save();
        }
      } catch {}
      throw emailErr;
    }

    logSecurityEvent('AUTH_REGISTER_PENDING_OTP', { userId, email: cleanEmail, ip: req.ip });

    res.status(201).json({
      success: true,
      requiresVerification: true,
      email: cleanEmail,
      message: 'Account created! Please enter the 6-digit verification code sent to your email.'
    });
  } catch (err) {
    if (err.status === 409 || err.code === 11000 || err.code === 'DUPLICATE_EMAIL') {
      return res.status(409).json({ error: 'An account with this email already exists. Please log in.' });
    }
    console.error('Registration Error:', err);
    res.status(err.status || 500).json({ error: err.message || 'Registration failed' });
  }
});

/**
 * POST /api/auth/verify-otp
 * Step 2: Verifies the 6-digit OTP, activates user, creates session, and issues dual tokens
 */
router.post('/verify-otp', authLimiter, validateRequest(verifyOtpSchema), async (req, res) => {
  try {
    const { email, otp } = req.body;

    if (!email || !otp) {
      return res.status(400).json({ error: 'Email and 6-digit verification code are required' });
    }

    const cleanEmail = email.toLowerCase().trim();
    const user = await userRepo.findByEmail(cleanEmail, { selectSensitive: true });

    if (!user) {
      return res.status(404).json({ error: 'Account not found. Please register first.' });
    }

    if (user.isEmailVerified) {
      return res.status(200).json({ 
        success: true, 
        message: 'Account is already verified. Please log in.' 
      });
    }

    // Check maximum OTP verification attempts (max 5)
    if (user.otpAttempts >= 5) {
      return res.status(429).json({ 
        error: 'Too many invalid attempts. Please request a new verification code.' 
      });
    }

    // Check expiration
    if (!user.otpExpiresAt || new Date() > user.otpExpiresAt) {
      return res.status(400).json({ 
        error: 'Verification code has expired. Please request a new code.' 
      });
    }

    // Verify OTP using constant-time hash comparison
    const isValid = verifyOtpHash(otp.trim(), user.otpHash);
    if (!isValid) {
      user.otpAttempts = (user.otpAttempts || 0) + 1;
      await user.save();
      logSecurityEvent('AUTH_OTP_FAILED', { email: cleanEmail, attempts: user.otpAttempts, ip: req.ip });
      return res.status(400).json({ 
        error: `Invalid verification code. ${5 - user.otpAttempts} attempts remaining.` 
      });
    }

    // Mark verified and upgrade role to USER
    user.isEmailVerified = true;
    user.role = 'USER';
    user.otpHash = undefined;
    user.otpExpiresAt = undefined;
    user.otpAttempts = 0;
    await user.save();
    if (!config.isProd && typeof user.toJSON === 'function') {
      db.updateUser(user.toJSON(), user.id);
    }

    // Create persistent session
    const rawRefreshToken = generateRefreshToken();
    const session = await sessionRepo.create({
      userId: user.id,
      rawRefreshToken,
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'] || 'Unknown Browser'
    });

    // Set rotating refresh token in httpOnly cookie
    setRefreshTokenCookie(res, rawRefreshToken);

    // Generate short-lived access token
    const accessToken = generateAccessToken(user, session.id);
    const userJson = user.toJSON();

    logSecurityEvent('AUTH_VERIFIED_SUCCESS', { userId: user.id, email: cleanEmail, ip: req.ip });

    res.json({
      success: true,
      message: 'Email verified successfully! Welcome to SparkDuo.',
      token: accessToken,
      user: userJson
    });
  } catch (err) {
    console.error('Verify OTP Error:', err);
    res.status(500).json({ error: 'Verification failed' });
  }
});

/**
 * POST /api/auth/resend-otp
 * Dispatches a new 6-digit OTP code to the user's email
 */
router.post('/resend-otp', otpLimiter, validateRequest(resendOtpSchema), async (req, res) => {
  try {
    const { email } = req.body;
    if (!email) {
      return res.status(400).json({ error: 'Email is required' });
    }

    const cleanEmail = email.toLowerCase().trim();
    const user = await userRepo.findByEmail(cleanEmail, { selectSensitive: true });

    if (!user) {
      // Uniform response for security (anti-enumeration)
      return res.json({ 
        success: true, 
        message: 'If an account exists, a new verification code has been dispatched.' 
      });
    }

    if (user.isEmailVerified) {
      return res.status(400).json({ error: 'This account is already verified. Please log in.' });
    }

    const otp = generateNumericOtp();
    user.otpHash = hashOtp(otp);
    user.otpExpiresAt = new Date(Date.now() + 10 * 60 * 1000);
    user.otpAttempts = 0;
    await user.save();

    await sendOtpEmail({ email: cleanEmail, otp, type: 'verification' });

    res.json({
      success: true,
      message: 'A fresh 6-digit verification code has been dispatched to your email.'
    });
  } catch (err) {
    console.error('Resend OTP Error:', err);
    res.status(err.status || 500).json({ error: err.message || 'Could not resend verification code' });
  }
});

/**
 * POST /api/auth/login
 * Validates credentials, checks account lockout, creates session, and issues dual tokens
 */
router.post('/login', authLimiter, validateRequest(loginSchema), async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }

    const cleanEmail = email.toLowerCase().trim();
    let user = await userRepo.findByEmail(cleanEmail, { selectSensitive: true });

    // Support fallback demo account only in non-production or when demo login is explicitly enabled
    if (!user && (!config.isProd || config.allowDemoLogin)) {
      const fallbackUser = db.getUser();
      if (cleanEmail === 'john.doe@sparkduo.app' || cleanEmail === 'demo@sparkduo.app' || cleanEmail === 'demo@sparkduo.com') {
        user = fallbackUser;
      }
    }

    // Account lockout check
    if (user && user.lockUntil && new Date() < user.lockUntil) {
      const waitMinutes = Math.ceil((new Date(user.lockUntil) - new Date()) / 60000);
      logSecurityEvent('AUTH_LOGIN_BLOCKED_LOCKED', { email: cleanEmail, ip: req.ip });
      return res.status(423).json({ 
        error: `Account is temporarily locked due to multiple failed login attempts. Please try again in ${waitMinutes} minute(s).` 
      });
    }

    if (!user) {
      // Execute dummy bcrypt comparison to thwart timing-attack username enumeration
      await bcrypt.compare(password, DUMMY_HASH);
      logSecurityEvent('AUTH_LOGIN_FAILED', { email: cleanEmail, ip: req.ip, reason: 'user_not_found' });
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    // Verify password
    let isMatch = false;
    if (typeof user.comparePassword === 'function') {
      isMatch = await user.comparePassword(password);
    } else if (!config.isProd || config.allowDemoLogin) {
      isMatch = bcrypt.compareSync(password, DEMO_PASSWORD_HASH);
    }

    if (!isMatch) {
      if (typeof user.save === 'function') {
        user.failedLoginAttempts = (user.failedLoginAttempts || 0) + 1;
        if (user.failedLoginAttempts >= 5) {
          user.lockUntil = new Date(Date.now() + 15 * 60 * 1000); // 15-minute lock
          logSecurityEvent('AUTH_ACCOUNT_LOCKED', { email: cleanEmail, ip: req.ip });
        }
        await user.save();
      }
      logSecurityEvent('AUTH_LOGIN_FAILED', { email: cleanEmail, ip: req.ip, reason: 'bad_password' });
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    // Reset failed login attempts on successful password verification
    if (typeof user.save === 'function' && (user.failedLoginAttempts > 0 || user.lockUntil)) {
      user.failedLoginAttempts = 0;
      user.lockUntil = undefined;
      await user.save();
    }

    // If email is not yet verified, require OTP verification before issuing session
    if (user.isEmailVerified === false) {
      const otp = generateNumericOtp();
      user.otpHash = hashOtp(otp);
      user.otpExpiresAt = new Date(Date.now() + 10 * 60 * 1000);
      user.otpAttempts = 0;
      await user.save();

      await sendOtpEmail({ email: cleanEmail, otp, type: 'verification' });

      return res.status(200).json({
        success: false,
        requiresVerification: true,
        email: cleanEmail,
        message: 'Account is pending email verification. A fresh 6-digit code has been dispatched.'
      });
    }

    // Create persistent session
    const rawRefreshToken = generateRefreshToken();
    const session = await sessionRepo.create({
      userId: user.id,
      rawRefreshToken,
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'] || 'Unknown Browser'
    });

    // Set rotating refresh token in httpOnly cookie
    setRefreshTokenCookie(res, rawRefreshToken);

    // Generate short-lived access token
    const accessToken = generateAccessToken(user, session.id);
    const userJson = typeof user.toJSON === 'function' ? user.toJSON() : user;

    logSecurityEvent('AUTH_LOGIN_SUCCESS', { userId: user.id, email: cleanEmail, ip: req.ip });

    res.json({
      success: true,
      message: `Welcome back, ${user.name}!`,
      token: accessToken,
      user: userJson
    });
  } catch (err) {
    console.error('Login Error:', err);
    res.status(err.status || 500).json({ error: err.status ? err.message : 'Login failed' });
  }
});

/**
 * POST /api/auth/refresh
 * Silent Refresh: Reads httpOnly cookie, validates session, rotates refresh token, and detects reuse
 */
router.post('/refresh', async (req, res) => {
  try {
    const rawRefreshToken = req.cookies?.sparkduo_rt || req.body?.refreshToken;
    if (!rawRefreshToken) {
      return res.status(401).json({ 
        error: 'No refresh token provided', 
        code: 'NO_REFRESH_TOKEN' 
      });
    }

    const tokenHash = hashToken(rawRefreshToken);
    const session = await sessionRepo.findByTokenHash(tokenHash);

    // REUSE DETECTION: If token exists but is marked revoked or was previously consumed, attacker is attempting a replay attack!
    if (session && (session.isRevoked || session.isReused)) {
      logSecurityEvent('AUTH_TOKEN_REUSE_DETECTED', {
        sessionId: session.id,
        familyId: session.familyId,
        userId: session.userId,
        ip: req.ip
      });
      // Invalidate the ENTIRE token family immediately
      await sessionRepo.revokeFamily(session.familyId);
      clearRefreshTokenCookie(res);
      return res.status(403).json({
        error: 'Security alert: Refresh token reuse detected. All active sessions have been terminated.',
        code: 'TOKEN_REUSE_DETECTED'
      });
    }

    if (!session || new Date() > new Date(session.expiresAt)) {
      clearRefreshTokenCookie(res);
      return res.status(401).json({ 
        error: 'Session expired or invalid. Please log in again.', 
        code: 'INVALID_SESSION' 
      });
    }

    // Resolve user
    const user = await userRepo.findById(session.userId);
    if (!user) {
      clearRefreshTokenCookie(res);
      return res.status(401).json({ error: 'User no longer exists', code: 'USER_NOT_FOUND' });
    }

    // Rotate Refresh Token (Issue Tn+1, update hash)
    const newRawRefreshToken = generateRefreshToken();
    await sessionRepo.rotateToken(session.id, newRawRefreshToken);

    // Set new cookie
    setRefreshTokenCookie(res, newRawRefreshToken);

    // Issue new 15-minute Access Token
    const accessToken = generateAccessToken(user, session.id);
    const userJson = typeof user.toJSON === 'function' ? user.toJSON() : user;

    res.json({
      success: true,
      token: accessToken,
      user: userJson
    });
  } catch (err) {
    console.error('Refresh Error:', err);
    res.status(500).json({ error: 'Token refresh failed' });
  }
});

/**
 * POST /api/auth/logout
 * Revokes current session and clears httpOnly cookie
 */
router.post('/logout', async (req, res) => {
  try {
    const rawRefreshToken = req.cookies?.sparkduo_rt;
    if (rawRefreshToken) {
      const tokenHash = hashToken(rawRefreshToken);
      const session = await sessionRepo.findByTokenHash(tokenHash);
      if (session) {
        await sessionRepo.revoke(session.id);
      }
    }
    clearRefreshTokenCookie(res);
    res.json({
      success: true,
      message: 'Logged out successfully'
    });
  } catch (err) {
    res.status(500).json({ error: 'Logout failed' });
  }
});

/**
 * POST /api/auth/logout-all
 * Requires authentication; invalidates all sessions across all devices for the current user
 */
router.post('/logout-all', requireAuth, async (req, res) => {
  try {
    await sessionRepo.revokeAllUserSessions(req.userId);
    clearRefreshTokenCookie(res);
    logSecurityEvent('AUTH_LOGOUT_ALL', { userId: req.userId, ip: req.ip });
    res.json({
      success: true,
      message: 'All active sessions have been terminated across all devices.'
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to revoke sessions' });
  }
});

/**
 * POST /api/auth/forgot-password
 * Generates and dispatches a 6-digit password reset OTP
 */
router.post('/forgot-password', otpLimiter, validateRequest(forgotPasswordSchema), async (req, res) => {
  try {
    const { email } = req.body;
    if (!email) {
      return res.status(400).json({ error: 'Email is required' });
    }

    const cleanEmail = email.toLowerCase().trim();
    const user = await userRepo.findByEmail(cleanEmail, { selectSensitive: true });

    // Uniform response to protect against account enumeration
    if (!user) {
      return res.json({
        success: true,
        message: 'If an account exists with this email, a 6-digit password reset code has been sent.'
      });
    }

    const otp = generateNumericOtp();
    user.passwordResetOtpHash = hashOtp(otp);
    user.passwordResetOtpExpiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes
    user.passwordResetAttempts = 0;
    await user.save();

    await sendOtpEmail({ email: cleanEmail, otp, type: 'password_reset' });

    logSecurityEvent('AUTH_PASSWORD_RESET_REQUESTED', { email: cleanEmail, ip: req.ip });

    res.json({
      success: true,
      message: 'If an account exists with this email, a 6-digit password reset code has been sent.'
    });
  } catch (err) {
    console.error('Forgot Password Error:', err);
    res.status(err.status || 500).json({ error: err.status ? err.message : 'Failed to process request' });
  }
});

/**
 * POST /api/auth/reset-password
 * Verifies reset OTP and updates user password (revoking all prior sessions)
 */
router.post('/reset-password', authLimiter, validateRequest(resetPasswordSchema), async (req, res) => {
  try {
    const { email, otp, newPassword } = req.body;

    if (!email || !otp || !newPassword) {
      return res.status(400).json({ error: 'Email, verification code, and new password are required' });
    }

    if (!validatePasswordStrength(newPassword)) {
      return res.status(400).json({ 
        error: 'Password must be at least 8 characters long and include an uppercase letter, a lowercase letter, and a number.' 
      });
    }

    const cleanEmail = email.toLowerCase().trim();
    const user = await userRepo.findByEmail(cleanEmail, { selectSensitive: true });

    if (!user || !user.passwordResetOtpHash) {
      return res.status(400).json({ error: 'Invalid or expired password reset request' });
    }

    if (user.passwordResetAttempts >= 5) {
      return res.status(429).json({ error: 'Too many invalid attempts. Please request a new reset code.' });
    }

    if (!user.passwordResetOtpExpiresAt || new Date() > user.passwordResetOtpExpiresAt) {
      return res.status(400).json({ error: 'Reset code has expired. Please request a new code.' });
    }

    const isValid = verifyOtpHash(otp.trim(), user.passwordResetOtpHash);
    if (!isValid) {
      user.passwordResetAttempts = (user.passwordResetAttempts || 0) + 1;
      await user.save();
      return res.status(400).json({ 
        error: `Invalid reset code. ${5 - user.passwordResetAttempts} attempts remaining.` 
      });
    }

    // Update password
    if (typeof user.isModified === 'function') {
      user.password = newPassword;
    } else {
      const salt = bcrypt.genSaltSync(10);
      user.password = bcrypt.hashSync(newPassword, salt);
    }
    user.passwordResetOtpHash = undefined;
    user.passwordResetOtpExpiresAt = undefined;
    user.passwordResetAttempts = 0;
    user.failedLoginAttempts = 0;
    user.lockUntil = undefined;
    await user.save();
    if (!config.isProd && typeof user.toJSON === 'function') {
      db.updateUser(user.toJSON(), user.id);
    }

    // Revoke ALL existing sessions for security
    await sessionRepo.revokeAllUserSessions(user.id);
    clearRefreshTokenCookie(res);

    logSecurityEvent('AUTH_PASSWORD_RESET_SUCCESS', { userId: user.id, email: cleanEmail, ip: req.ip });

    res.json({
      success: true,
      message: 'Password reset successfully! Please log in with your new password.'
    });
  } catch (err) {
    console.error('Reset Password Error:', err);
    res.status(500).json({ error: 'Password reset failed' });
  }
});

/**
 * POST /api/auth/demo-login
 * Instant 1-click test login as John Doe
 */
router.post('/demo-login', authLimiter, async (req, res) => {
  try {
    if (config.isProd && !config.allowDemoLogin) {
      logSecurityEvent('AUTH_DEMO_LOGIN_BLOCKED', { ip: req.ip, reason: 'disabled_in_production' });
      return res.status(403).json({ error: 'Demo login is disabled in production environments' });
    }

    let user = await userRepo.findByEmail('john.doe@sparkduo.app');
    if (!user) {
      user = await userRepo.findById('usr_john_doe');
    }
    if (!user) {
      user = db.getUser();
    }

    logSecurityEvent('AUTH_DEMO_LOGIN', { ip: req.ip, userId: user?.id || 'usr_john_doe' });

    // Create session
    const rawRefreshToken = generateRefreshToken();
    const session = await sessionRepo.create({
      userId: user.id || 'usr_john_doe',
      rawRefreshToken,
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'] || 'Demo Client'
    });

    setRefreshTokenCookie(res, rawRefreshToken);
    const token = generateAccessToken(user, session.id);
    const userJson = typeof user.toJSON === 'function' ? user.toJSON() : user;

    res.json({
      success: true,
      message: 'Logged in as John Doe (Demo Account)',
      token,
      user: userJson
    });
  } catch (err) {
    res.status(500).json({ error: 'Demo login failed' });
  }
});

/**
 * GET /api/auth/me
 * Retrieves current authenticated user profile
 */
router.get('/me', requireAuth, async (req, res) => {
  try {
    const userJson = typeof req.user.toJSON === 'function' ? req.user.toJSON() : req.user;
    res.json({
      success: true,
      user: userJson
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to retrieve profile' });
  }
});

/**
 * GET /api/auth/sessions
 * Returns active sessions for the current authenticated user
 */
router.get('/sessions', requireAuth, async (req, res) => {
  try {
    const sessions = await sessionRepo.listUserSessions(req.userId);
    res.json({
      success: true,
      currentSessionId: req.sessionId,
      sessions
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to retrieve active sessions' });
  }
});

/**
 * GET /api/auth/dev/otp/:email
 * Dev-only convenience route to retrieve the latest console OTP for automated testing
 */
if (config.isDev) {
  router.get('/dev/otp/:email', (req, res) => {
    const otp = getLastConsoleOtp(req.params.email);
    if (!otp) {
      return res.status(404).json({ error: 'No active OTP found for this email' });
    }
    res.json({ success: true, email: req.params.email, otp });
  });
}

export default router;

import express from 'express';
import asyncWrapper from '../middlewares/asyncWrapper.js';
import bcrypt from 'bcryptjs';
import rateLimit from 'express-rate-limit';
import { User } from '../models/User.js';
import { db } from '../config/db.js';
import { requireAuth, generateToken } from '../middleware/auth.js';
import { logSecurityEvent } from '../utils/auditLogger.js';

const router = express.Router();

// Rate limiter for authentication endpoints (prevents brute-force / credential stuffing)
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 30, // 30 attempts per 15 minutes per IP
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many authentication attempts. Please try again in 15 minutes.' }
});

// Bcrypt hash for demo dater account (password: Demo@123)
const DEMO_PASSWORD_HASH = '$2b$10$EFnaUMaiHxZigSWQI73vxuTDs9x1nkhxhlrjOnrF3rfoEWjJuk/LW';

/**
 * POST /api/auth/register
 * Creates a new dater account, hashes password, and returns a JWT token
 */
/**
 * @openapi
 * /api/auth/register:
 *   post:
 *     tags:
 *       - Auth
 *     summary: Register a new user
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               email:
 *                 type: string
 *                 format: email
 *               password:
 *                 type: string
 *               name:
 *                 type: string
 *               age:
 *                 type: integer
 *               profession:
 *                 type: string
 *               location:
 *                 type: string
 *     responses:
 *       201:
 *         description: User created successfully
 *       400:
 *         description: Bad request – missing or invalid fields
 *       409:
 *         description: Email already exists
 */
router.post('/register', authLimiter, async (req, res) => {
  try {
    const { email, password, name, age, profession, location } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }

    if (password.length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters' });
    }

    const cleanEmail = email.toLowerCase().trim();

    // Check if email already registered
    let existingUser = null;
    try {
      existingUser = await User.findOne({ email: cleanEmail });
    } catch (e) {
      // Mongo query check
    }

    if (existingUser) {
      return res.status(409).json({ error: 'An account with this email already exists. Please log in.' });
    }

    const userId = 'usr_' + Date.now();
    const newUser = new User({
      id: userId,
      email: cleanEmail,
      password,
      name: name?.trim() || 'New Dater',
      age: Number(age) || 26,
      profession: profession?.trim() || 'Creative Professional',
      location: location?.trim() || 'Chicago, IL',
      calibrationProgress: 0,
      swipesCount: 0
    });

    await newUser.save();

    // Sync to fallback db if needed
    db.updateUser(newUser.toJSON(), newUser.id);

    const token = generateToken(newUser);

    res.status(201).json({
      success: true,
      message: 'Account created successfully! Welcome to SparkDuo.',
      token,
      user: newUser.toJSON()
    });
  } catch (err) {
    console.error('Registration Error:', err);
    res.status(500).json({ error: err.message || 'Registration failed' });
  }
});

/**
 * POST /api/auth/login
 * Validates credentials and returns JWT token
 */
/**
 * @openapi
 * /api/auth/login:
 *   post:
 *     tags:
 *       - Auth
 *     summary: Authenticate user and obtain JWT
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               email:
 *                 type: string
 *                 format: email
 *               password:
 *                 type: string
 *     responses:
 *       200:
 *         description: Successful authentication
 *       400:
 *         description: Missing email or password
 *       401:
 *         description: Invalid credentials
 */
router.post('/login', authLimiter, async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }

    const cleanEmail = email.toLowerCase().trim();

    let user = null;
    try {
      user = await User.findOne({ email: cleanEmail }).select('+password');
    } catch (e) {
      // Check fallback
    }

    // Also support fallback John Doe demo login if needed
    if (!user) {
      const fallbackUser = db.getUser();
      if (cleanEmail === 'john.doe@sparkduo.app' || cleanEmail === 'demo@sparkduo.app' || cleanEmail === 'demo@sparkduo.com') {
        user = fallbackUser;
      }
    }

    if (!user) {
      logSecurityEvent('AUTH_LOGIN_FAILED', { email: cleanEmail, ip: req.ip, reason: 'user_not_found' });
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    // Verify password if user has one (or compare against hashed demo password)
    let isMatch = false;
    if (typeof user.comparePassword === 'function') {
      isMatch = await user.comparePassword(password);
    } else {
      isMatch = bcrypt.compareSync(password, DEMO_PASSWORD_HASH);
    }

    if (!isMatch) {
      logSecurityEvent('AUTH_LOGIN_FAILED', { email: cleanEmail, ip: req.ip, reason: 'bad_password' });
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    logSecurityEvent('AUTH_LOGIN_SUCCESS', { userId: user.id, email: cleanEmail, ip: req.ip });

    const token = generateToken(user);
    const userJson = typeof user.toJSON === 'function' ? user.toJSON() : user;

    res.json({
      success: true,
      message: `Welcome back, ${user.name}!`,
      token,
      user: userJson
    });
  } catch (err) {
    console.error('Login Error:', err);
    res.status(500).json({ error: 'Login failed' });
  }
});

/**
 * POST /api/auth/demo-login
 * Instant 1-click test login as John Doe (Demo@123)
 */
/**
 * @openapi
 * /api/auth/demo-login:
 *   post:
 *     tags:
 *       - Auth
 *     summary: Demo login as a preset user
 *     responses:
 *       200:
 *         description: Successful demo login
 *       403:
 *         description: Demo login disabled in production
 */
router.post('/demo-login', authLimiter, async (req, res) => {
  try {
    if (process.env.NODE_ENV === 'production' && process.env.ALLOW_DEMO_LOGIN === 'false') {
      logSecurityEvent('AUTH_DEMO_LOGIN_BLOCKED', { ip: req.ip, reason: 'disabled_in_production' });
      return res.status(403).json({ error: 'Demo login is disabled in production environments' });
    }

    let user = null;
    try {
      user = await User.findOne({ email: 'john.doe@sparkduo.app' });
      if (!user) {
        user = await User.findOne({ id: 'usr_john_doe' });
      }
    } catch (e) {
      // Mongo not ready or offline
    }
    if (!user) {
      user = db.getUser();
    }

    logSecurityEvent('AUTH_DEMO_LOGIN', { ip: req.ip, userId: user?.id || 'usr_john_doe' });

    const token = generateToken(user);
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
 * Retrieves authenticated user data using Bearer JWT
 */
/**
 * @openapi
 * /api/auth/me:
 *   get:
 *     tags:
 *       - Auth
 *     summary: Retrieve authenticated user profile
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: User profile data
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
 * POST /api/auth/logout
 */
router.post('/logout', (req, res) => {
  res.json({
    success: true,
    message: 'Logged out successfully'
  });
});

export default router;

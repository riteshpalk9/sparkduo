import express from 'express';
import { User } from '../models/User.js';
import { db } from '../config/db.js';
import { requireAuth, generateToken } from '../middleware/auth.js';

const router = express.Router();

/**
 * POST /api/auth/register
 * Creates a new dater account, hashes password, and returns a JWT token
 */
router.post('/register', async (req, res) => {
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
router.post('/login', async (req, res) => {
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
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    // Verify password if user has one
    if (typeof user.comparePassword === 'function') {
      const isMatch = await user.comparePassword(password);
      if (!isMatch) {
        return res.status(401).json({ error: 'Invalid email or password' });
      }
    } else if (password !== 'Demo@123') {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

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
    res.status(500).json({ error: err.message || 'Login failed' });
  }
});

/**
 * POST /api/auth/demo-login
 * Instant 1-click test login as John Doe (Demo@123)
 */
router.post('/demo-login', async (req, res) => {
  try {
    let user = await User.findOne({ email: 'john.doe@sparkduo.app' });
    if (!user) {
      user = await User.findOne({ id: 'usr_john_doe' });
    }
    if (!user) {
      user = db.getUser();
    }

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

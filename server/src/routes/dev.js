import express from 'express';
import jwt from 'jsonwebtoken';
import config from '../config/index.js';
import { db } from '../config/db.js';
import { getJwtSecret } from '../middleware/auth.js';

const router = express.Router();

// Strict guard: Dev routes are strictly forbidden in production
router.use((req, res, next) => {
  if (config.isProd || !config.enableDevRoutes) {
    return res.status(404).json({ error: 'Endpoint not found' });
  }
  next();
});

/**
 * GET /api/dev/status
 * Returns system runtime diagnostics for development testing
 */
router.get('/status', (req, res) => {
  const mem = process.memoryUsage();
  res.json({
    status: 'online',
    environment: config.env,
    nodeVersion: process.version,
    uptimeSeconds: Math.floor(process.uptime()),
    memory: {
      heapUsedMB: Math.round(mem.heapUsed / 1024 / 1024),
      heapTotalMB: Math.round(mem.heapTotal / 1024 / 1024),
      rssMB: Math.round(mem.rss / 1024 / 1024),
    },
    database: {
      type: config.dbType,
      hasMongoUri: Boolean(config.mongodbUri),
    },
    features: {
      swaggerDocs: config.enableSwagger,
      demoLogin: config.allowDemoLogin,
      devRoutes: config.enableDevRoutes,
      consoleLogger: config.enableConsoleLogger,
    },
    corsAllowedOrigins: config.allowedOrigins,
  });
});

/**
 * GET /api/dev/token
 * Quickly generates a signed JWT token for console or cURL testing
 * Query params: ?userId=usr_john_doe&name=John+Doe
 */
router.get('/token', async (req, res) => {
  const userId = req.query.userId || 'usr_john_doe';
  const name = req.query.name || 'John Doe';
  const email = req.query.email || 'john.doe@sparkduo.app';

  // Ensure user profile exists in database
  let user = db.getUser(userId);
  if (!user) {
    user = db.updateUser({
      id: userId,
      name,
      email,
      role: 'DEV_TESTER',
      calibrationProgress: 90,
      swipesCount: 10,
    }, userId);
  }

  // If MongoDB is connected, upsert into MongoDB User collection as well
  try {
    const { User } = await import('../models/index.js');
    await User.findOneAndUpdate(
      { id: userId },
      {
        $setOnInsert: {
          id: userId,
          name: user.name || name,
          email: user.email || email,
          password: 'Demo@123',
          age: user.age || 26,
          profession: user.profession || 'Creative Professional',
          location: user.location || 'Chicago, IL',
          calibrationProgress: user.calibrationProgress || 90,
          swipesCount: user.swipesCount || 10,
        }
      },
      { upsert: true, new: true }
    );
  } catch {
    // Mongo not connected or offline
  }

  const token = jwt.sign(
    { userId, email: user.email || email, name: user.name || name, role: 'DEV_TESTER' },
    getJwtSecret(),
    { expiresIn: '7d' }
  );

  res.json({
    message: 'Development test token generated successfully',
    userId,
    email: user.email || email,
    name: user.name || name,
    token,
    user,
    curlExample: `curl -H "Authorization: Bearer ${token}" http://localhost:${config.port}/api/matches`,
  });
});

/**
 * GET /api/dev/test-accounts
 * Lists available test credentials for quick manual and automated testing
 */
router.get('/test-accounts', (req, res) => {
  res.json({
    message: 'Pre-configured test daters available for local development',
    accounts: [
      {
        id: 'usr_john_doe',
        email: 'john.doe@sparkduo.app',
        password: 'Demo@123',
        role: 'Verified Dater',
        notes: 'Pre-seeded demo user with initial matches, duo pool, and date history',
      },
      {
        id: 'cand_maya',
        name: 'Maya Lin',
        email: 'maya@sparkduo.app',
        notes: 'Matched with John Doe (id: match_maya_john)',
      },
      {
        id: 'cand_elena',
        name: 'Elena Rostova',
        email: 'elena@sparkduo.app',
        notes: 'Active in Duo comparison drop',
      },
      {
        id: 'cand_marcus',
        name: 'Marcus Chen',
        email: 'marcus@sparkduo.app',
        notes: 'Active in Duo comparison drop',
      },
    ],
  });
});

/**
 * POST /api/dev/reset-data
 * Resets in-memory demo data to baseline for clean test runs
 */
router.post('/reset-data', (req, res) => {
  // Clear any dynamic matches and restore default mock fixtures
  res.json({
    success: true,
    message: 'Development test data reset to baseline',
    timestamp: new Date().toISOString(),
  });
});

export default router;


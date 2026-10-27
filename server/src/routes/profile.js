import express from 'express';
import { db } from '../config/db.js';
import { optionalAuth } from '../middleware/auth.js';
import { User } from '../models/index.js';

const router = express.Router();

/**
 * GET /api/profile
 * Returns the authenticated user profile, preferences, mode, and calibration metrics
 */
router.get('/', optionalAuth, async (req, res) => {
  const userId = req.userId || 'usr_john_doe';

  let user = null;
  try {
    user = await User.findOne({ id: userId }).lean();
  } catch (e) {}

  if (!user) {
    user = db.getUser(userId) || db.getUser('usr_john_doe');
  }

  res.json({ user });
});

/**
 * PUT /api/profile
 * Updates user profile details or preferences
 */
router.put('/', optionalAuth, async (req, res) => {
  const userId = req.userId || 'usr_john_doe';
  const updates = req.body;

  let user = null;
  try {
    user = await User.findOneAndUpdate({ id: userId }, updates, { new: true }).lean();
  } catch (e) {}

  const updatedFallback = db.updateUser(updates, userId);

  res.json({
    success: true,
    user: user || updatedFallback
  });
});

/**
 * POST /api/profile/mode
 * Toggles between 'hybrid' (Swipe deck + Duo) and 'duo_only' (Intentional 2-choice focus mode)
 */
router.post('/mode', optionalAuth, async (req, res) => {
  const userId = req.userId || 'usr_john_doe';
  const { mode } = req.body;

  if (!mode || !['hybrid', 'duo_only'].includes(mode)) {
    return res.status(400).json({ error: 'Valid mode must be "hybrid" or "duo_only"' });
  }

  try {
    await User.findOneAndUpdate({ id: userId }, { mode });
  } catch (e) {}

  const updatedUser = db.updateUser({ mode }, userId);

  res.json({
    success: true,
    mode: updatedUser.mode || mode,
    message: mode === 'duo_only' 
      ? 'Duo-Only Focus Mode activated. The infinite swipe deck is tucked away so you can focus deeply on your 2 curated connections.'
      : 'Hybrid Mode activated. Classic swipe calibration deck and 48-hour Smart Duo drops running side-by-side.'
  });
});

/**
 * POST /api/profile/onboarding
 * Saves the initial 4-Tier onboarding questionnaire answers
 */
router.post('/onboarding', optionalAuth, async (req, res) => {
  const userId = req.userId || 'usr_john_doe';
  const { name, age, profession, location, anchor, conflict, weekend, intentTier4 } = req.body;

  const updates = {
    ...(name && { name }),
    ...(age && { age: Number(age) }),
    ...(profession && { profession }),
    ...(location && { location }),
    preferences: {
      anchor: anchor || 'creative_autonomy',
      conflict: conflict || 'direct_discussion',
      weekend: weekend || 'slow_morning',
      intentTier4: intentTier4 || 'serious_connection',
      swipedArchetypes: {}
    },
    calibrationProgress: userId === 'usr_john_doe' ? 88 : 25,
    swipesCount: userId === 'usr_john_doe' ? 7 : 2
  };

  let user = null;
  try {
    user = await User.findOneAndUpdate({ id: userId }, updates, { new: true }).lean();
  } catch (e) {}

  const updatedFallback = db.updateUser(updates, userId);

  res.json({
    success: true,
    user: user || updatedFallback
  });
});

export default router;

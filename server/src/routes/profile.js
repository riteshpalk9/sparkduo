import express from 'express';
import { db } from '../config/db.js';
import { requireAuth } from '../middleware/auth.js';
import { User } from '../models/index.js';
import { getIO } from '../services/socketService.js';
import { validateRequest } from '../middlewares/validate.js';
import { updateProfileSchema, toggleLastActiveSchema } from '../schemas/profile.schema.js';

const router = express.Router();

// Strict Authentication: All profile operations require a verified session
router.use(requireAuth);

/**
 * GET /api/profile
 * Returns the authenticated user profile, preferences, mode, and calibration metrics
 */
router.get('/', async (req, res) => {
  const userId = req.userId;
  const now = new Date().toISOString();

  let user = null;
  try {
    user = await User.findOneAndUpdate(
      { id: userId },
      { lastActiveAt: now },
      { new: true }
    ).lean();
  } catch (e) {}

  if (!user) {
    db.updateUser({ lastActiveAt: now }, userId);
    user = db.getUser(userId);
  }

  // Ensure default showLastActive is true
  if (user && user.showLastActive === undefined) {
    user.showLastActive = true;
  }

  res.json({ user });
});

/**
 * PUT /api/profile
 * Updates user profile details or preferences
 */
router.put('/', validateRequest(updateProfileSchema), async (req, res) => {
  const userId = req.userId;
  const updates = {
    ...req.body,
    lastActiveAt: new Date().toISOString()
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

/**
 * POST /api/profile/last-active
 * Toggles visibility of last active status (WhatsApp reciprocity style)
 */
router.post('/last-active', validateRequest(toggleLastActiveSchema), async (req, res) => {
  const userId = req.userId;
  const { showLastActive } = req.body;
  const now = new Date().toISOString();

  const updates = {
    showLastActive: Boolean(showLastActive),
    lastActiveAt: now
  };

  try {
    await User.findOneAndUpdate({ id: userId }, updates);
  } catch (e) {}

  const updated = db.updateUser(updates, userId);

  // Broadcast real-time presence toggle to all connected clients & match rooms
  try {
    const io = getIO();
    if (io) {
      io.emit('user:presence_toggle', {
        userId,
        showLastActive: updated.showLastActive ?? true,
        lastActiveAt: updated.lastActiveAt
      });
    }
  } catch (e) {}

  res.json({
    success: true,
    showLastActive: updated.showLastActive ?? true,
    lastActiveAt: updated.lastActiveAt,
    message: updated.showLastActive
      ? 'Last active status is visible to matches.'
      : 'Last active status hidden. You will not see other users\' last active times either.'
  });
});

/**
 * POST /api/profile/mode
 * Toggles between 'hybrid' (Swipe deck + Duo) and 'duo_only' (Intentional 2-choice focus mode)
 */
router.post('/mode', async (req, res) => {
  const userId = req.userId;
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
router.post('/onboarding', async (req, res) => {
  const userId = req.userId;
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

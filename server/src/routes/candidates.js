import express from 'express';
import asyncWrapper from '../middlewares/asyncWrapper.js';
import { db } from '../config/db.js';
import { MatchingEngine } from '../services/matchingEngine.js';
import { requireAuth } from '../middleware/auth.js';
import { User, Match, Message, Swipe } from '../models/index.js';
import { validateRequest } from '../middlewares/validate.js';
import { swipeSchema } from '../schemas/candidates.schema.js';

const router = express.Router();

// Strict Authentication: Candidate swiping and deck access require a verified session
router.use(requireAuth);

/**
 * GET /api/candidates
 * Returns candidate deck with real-time compatibility scores for the authenticated user
 */
/**
 * @openapi
 * /api/candidates:
 *   get:
 *     tags:
 *       - Candidates
 *     summary: Get candidate deck with compatibility scores
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: List of candidates with enrichment
 */
router.get('/', async (req, res) => {
  const userId = req.userId;

  let user = null;
  try {
    user = await User.findOne({ id: userId });
  } catch (e) {}
  if (!user) user = db.getUser(userId);

  const candidates = db.getCandidates();

  const enriched = candidates.map(candidate => {
    const compatibility = MatchingEngine.computeCompatibility(user?.preferences || {}, candidate);
    return {
      ...candidate,
      compatibility
    };
  });

  const progress = user?.calibrationProgress || 0;
  const swipesCount = user?.swipesCount || 0;

  res.json({
    candidates: enriched,
    calibration: {
      progress,
      swipesCount,
      isUnlocked: progress >= 80
    }
  });
});

/**
 * POST /api/candidates/swipe
 * Records a swipe (like/pass/super_spark) and recalculates calibration
 */
/**
 * @openapi
 * /api/candidates/swipe:
 *   post:
 *     tags:
 *       - Candidates
 *     summary: Record a swipe action (like/pass/super_spark) and update calibration
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               candidateId:
 *                 type: string
 *               action:
 *                 type: string
 *                 enum: [like, pass, super_spark]
 *     responses:
 *       200:
 *         description: Swipe recorded with updated calibration and optional match creation
 */
router.post('/swipe', validateRequest(swipeSchema), async (req, res) => {
  const userId = req.userId;
  const { candidateId, action } = req.body;

  if (!candidateId || !action) {
    return res.status(400).json({ error: 'candidateId and action are required' });
  }

  // 1. Record swipe in mongo if available
  try {
    await Swipe.create({ userId, candidateId, action });
  } catch (e) {}

  const result = db.addSwipe(candidateId, action, userId);

  // Update Mongo User calibration
  let user = null;
  try {
    user = await User.findOneAndUpdate(
      { id: userId },
      { 
        $inc: { swipesCount: 1 },
        $set: { calibrationProgress: result.calibrationProgress }
      },
      { new: true }
    );
  } catch (e) {}

  if (!user) user = db.getUser(userId);
  const greetingName = user?.name ? user.name.split(' ')[0] : 'there';

  // If super spark or like and candidate is Maya or Julian, create an instant match trigger
  let createdMatch = null;
  if (action === 'like' || action === 'super_spark') {
    const candidate = db.getCandidates().find(c => c.id === candidateId);
    if (candidate) {
      const matchId = 'match_' + candidate.id + '_' + userId.slice(-6);
      const match = {
        id: matchId,
        userId,
        candidate,
        candidateId: candidate.id,
        matchedAt: new Date().toISOString(),
        expiresAt: new Date(Date.now() + 7 * 24 * 3600 * 1000).toISOString(), // 1-week decay timer
        source: action === 'super_spark' ? 'Super Spark' : 'Swipe Deck',
        status: 'active',
        unreadCount: 1
      };

      try {
        await Match.findOneAndUpdate({ id: matchId }, match, { upsert: true, new: true });
      } catch (e) {}
      db.addMatch(match, userId);
      
      // Seed initial welcoming message from candidate
      const welcomeMsg = {
        matchId,
        sender: 'candidate',
        text: `Hey ${greetingName}! Really excited we connected. I noticed we both love slow weekend mornings and direct conversations.`,
        timestamp: new Date().toISOString()
      };
      try {
        await Message.create(welcomeMsg);
      } catch (e) {}
      db.addMessage(matchId, welcomeMsg);

      createdMatch = match;
    }
  }

  res.json({
    success: true,
    calibration: {
      progress: result.calibrationProgress,
      swipesCount: result.swipesCount,
      isUnlocked: result.calibrationProgress >= 80
    },
    match: createdMatch
  });
});

export default router;

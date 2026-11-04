import express from 'express';
import { db } from '../config/db.js';
import { MatchingEngine } from '../services/matchingEngine.js';
import { optionalAuth } from '../middleware/auth.js';
import { User, DuoDrop, Match, Message } from '../models/index.js';
import { logSecurityEvent } from '../utils/auditLogger.js';

const router = express.Router();

/**
 * GET /api/duo/current
 * Returns the current active 48-hour Duo drop for the authenticated user
 */
router.get('/current', optionalAuth, async (req, res) => {
  const userId = req.userId || 'usr_john_doe';

  let user = null;
  try {
    user = await User.findOne({ id: userId });
  } catch (e) {}
  if (!user) {
    user = db.getUser(userId) || db.getUser('usr_john_doe');
  }

  let drop = null;
  try {
    drop = await DuoDrop.findOne({ userId, status: 'active', expiresAt: { $gt: new Date() } }).lean();
  } catch (e) {}

  if (!drop) {
    drop = db.getDuoDrop(userId);
  }

  // If no drop exists yet or expired, generate a new 48-hour drop for this user
  if (!drop || new Date(drop.expiresAt) < new Date()) {
    const candidates = db.getCandidates();
    // Curate two top contrasting matches (Maya & Julian or top archetypes)
    const duoPair = [candidates[0], candidates[1]].map(c => {
      const compatibility = MatchingEngine.computeCompatibility(user?.preferences || {}, c);
      return {
        ...c,
        compatibility
      };
    });

    const now = Date.now();
    drop = {
      id: 'drop_' + (userId.slice(-6)) + '_' + now,
      userId,
      candidates: duoPair,
      createdAt: new Date(now).toISOString(),
      expiresAt: new Date(now + 7 * 24 * 3600 * 1000).toISOString(), // 1-week (7-day) intentional cycle
      selectedCandidateId: null,
      status: 'active'
    };

    try {
      await DuoDrop.create(drop);
    } catch (e) {}
    db.setDuoDrop(drop, userId);
  } else {
    // Refresh real-time compatibility scores
    drop.candidates = (drop.candidates || []).map(c => {
      const fresh = db.getCandidates().find(cand => cand.id === c.id) || c;
      return {
        ...fresh,
        compatibility: MatchingEngine.computeCompatibility(user?.preferences || {}, fresh)
      };
    });
  }

  res.json({
    drop,
    userMode: user?.mode || 'hybrid',
    calibrationUnlocked: (user?.calibrationProgress || 0) >= 80
  });
});

/**
 * POST /api/duo/select
 * Locks in the user's choice between the two candidates
 */
router.post('/select', optionalAuth, async (req, res) => {
  // Guard against unauthenticated state mutation in production
  if (!req.userId && process.env.NODE_ENV === 'production') {
    logSecurityEvent('AUTHZ_UNAUTHENTICATED_DUO_SELECT', { ip: req.ip });
    return res.status(401).json({ error: 'Authentication required to select a Duo candidate' });
  }

  const userId = req.userId || 'usr_john_doe';
  const { candidateId } = req.body;

  if (!candidateId) {
    return res.status(400).json({ error: 'candidateId is required' });
  }

  let drop = null;
  try {
    drop = await DuoDrop.findOne({ userId, status: 'active' });
  } catch (e) {}
  if (!drop) {
    drop = db.getDuoDrop(userId);
  }

  if (!drop) {
    return res.status(404).json({ error: 'No active Duo drop found' });
  }

  const chosen = drop.candidates.find(c => c.id === candidateId);
  if (!chosen) {
    return res.status(400).json({ error: 'Candidate not in current Duo drop' });
  }

  drop.selectedCandidateId = candidateId;
  drop.status = 'selected';

  if (typeof drop.save === 'function') {
    await drop.save();
  }
  db.setDuoDrop(drop, userId);

  // Retrieve user name for warm greeting
  let user = null;
  try {
    user = await User.findOne({ id: userId });
  } catch (e) {}
  if (!user) user = db.getUser(userId) || db.getUser('usr_john_doe');
  const greetingName = user?.name ? user.name.split(' ')[0] : 'there';

  // Create match for the chosen candidate scoped to this user
  const matchId = 'match_' + chosen.id + '_' + userId.slice(-6);
  const matchData = {
    id: matchId,
    userId,
    candidate: chosen,
    candidateId: chosen.id,
    matchedAt: new Date().toISOString(),
    expiresAt: new Date(Date.now() + 7 * 24 * 3600 * 1000).toISOString(),
    source: 'Smart Duo Drop (N=2)',
    status: 'active',
    unreadCount: 1
  };

  try {
    await Match.findOneAndUpdate({ id: matchId }, matchData, { upsert: true, new: true });
  } catch (e) {}
  db.addMatch(matchData, userId);

  // Seed conversational kickstart
  const welcomeMsg = {
    matchId,
    sender: 'candidate',
    text: `Hello ${greetingName}! We were both selected in SparkDuo's weekly drop. I'm really drawn to your appreciation for intentional craft!`,
    timestamp: new Date().toISOString()
  };

  try {
    await Message.create(welcomeMsg);
  } catch (e) {}
  db.addMessage(matchId, welcomeMsg);

  res.json({
    success: true,
    drop,
    match: matchData
  });
});

/**
 * GET /api/duo/math/:candidateId
 * Returns the transparent 5-dimension trait math breakdown
 */
router.get('/math/:candidateId', optionalAuth, async (req, res) => {
  const userId = req.userId || 'usr_john_doe';
  const { candidateId } = req.params;

  let user = null;
  try {
    user = await User.findOne({ id: userId });
  } catch (e) {}
  if (!user) user = db.getUser(userId) || db.getUser('usr_john_doe');

  const candidate = db.getCandidates().find(c => c.id === candidateId);

  if (!candidate) {
    return res.status(404).json({ error: 'Candidate not found' });
  }

  const compatibility = MatchingEngine.computeCompatibility(user?.preferences || {}, candidate);

  res.json({
    candidateName: candidate.name,
    overall: compatibility.overall,
    highlightBadge: compatibility.highlightBadge,
    breakdowns: compatibility.breakdowns,
    userValues: {
      anchor: 'Creative Autonomy & Intellectual Curiosity',
      conflict: 'Direct Same-Day Vulnerability',
      weekend: 'Slow Mornings & Artisanal Coffee',
      intent: 'Serious Connection (Tier 4)'
    },
    candidateValues: {
      anchor: candidate.archetype,
      conflict: candidate.traits.conflict === 'direct_discussion' ? 'Direct Same-Day Vulnerability' : 'Calm Space then Vulnerable Discussion',
      weekend: candidate.traits.weekend === 'slow_morning' ? 'Slow Mornings & Stoneware' : 'Active Nature & Outdoor Problem Solving',
      intent: 'Serious Connection (Tier 4)'
    }
  });
});

export default router;

import express from 'express';
import asyncWrapper from '../middlewares/asyncWrapper.js';
import { db } from '../config/db.js';
import { requireAuth } from '../middleware/auth.js';
import { Match } from '../models/index.js';
import { validateRequest } from '../middlewares/validate.js';
import {
  rankDatesSchema,
  scheduleDateSchema,
  respondInviteSchema
} from '../schemas/dates.schema.js';

const router = express.Router();

// Strict Authentication: All date scheduling and ranking require a verified session
router.use(requireAuth);

async function findMatch(matchId, userId) {
  let match = null;
  try {
    match = await Match.findOne({ id: matchId }).lean();
  } catch (e) {}

  if (!match) {
    const userMatches = db.getMatches(userId);
    match = userMatches.find(m => m.id === matchId);
  }

  return match;
}

/**
 * GET /api/dates/:matchId
 * Returns date activities for this candidate and user's current ranking status
 */
/**
 * @openapi
 * /api/dates/{matchId}:
 *   get:
 *     tags:
 *       - Dates
 *     summary: Get date activities for a match
 *     parameters:
 *       - in: path
 *         name: matchId
 *         required: true
 *         schema:
 *           type: string
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Date activities and ranking info
 *       404:
 *         description: Match not found
 */
router.get('/:matchId', async (req, res) => {
  const { matchId } = req.params;
  const match = await findMatch(matchId, req.userId);

  if (!match) {
    return res.status(404).json({ error: 'Match not found' });
  }

  const activities = match.candidate?.dateActivities || [];
  const savedRanking = db.getDateRankings(matchId);

  res.json({
    activities,
    savedRanking,
    hasConsensus: savedRanking ? savedRanking.hasConsensus : false,
    matchedActivity: savedRanking ? savedRanking.matchedActivity : null
  });
});

/**
 * POST /api/dates/:matchId/rank
 * Submits user's top 3 ranked activities and resolves consensus
 */
router.post('/:matchId/rank', validateRequest(rankDatesSchema), async (req, res) => {
  const { matchId } = req.params;
  const { rankedActivityIds } = req.body;

  if (!rankedActivityIds || !Array.isArray(rankedActivityIds) || rankedActivityIds.length === 0) {
    return res.status(400).json({ error: 'rankedActivityIds must be a non-empty array of activity IDs' });
  }

  const match = await findMatch(matchId, req.userId);
  if (!match) {
    return res.status(404).json({ error: 'Match not found' });
  }

  const activities = match.candidate?.dateActivities || [];
  
  // Simulated candidate's top choice: candidate always ranks activity #1 or #2 first
  const candidateTopPick = activities[0]?.id || rankedActivityIds[0];
  const userTopPick = rankedActivityIds[0];

  // Consensus is achieved if user's pick #1 or #2 matches candidate's #1 pick
  const hasConsensus = rankedActivityIds.slice(0, 2).includes(candidateTopPick);
  const matchedActivityId = hasConsensus ? candidateTopPick : userTopPick;
  const matchedActivity = activities.find(a => a.id === matchedActivityId) || activities[0];

  const rankingResult = {
    userRankings: rankedActivityIds,
    candidateTopPick,
    hasConsensus,
    matchedActivity,
    submittedAt: new Date().toISOString()
  };

  db.setDateRankings(matchId, rankingResult);

  // Send an automated celebratory message into the chat channel!
  if (matchedActivity) {
    db.addMessage(matchId, {
      sender: 'system',
      text: `🎉 Mutual Date Consensus! You both picked: "${matchedActivity.title}". Take the next step and propose a time & spot below!`,
      activity: matchedActivity
    });
  }

  res.json({
    success: true,
    result: rankingResult
  });
});

/**
 * GET /api/dates/:matchId/venues
 * Returns curated venue suggestions based on the matched activity
 */
router.get('/:matchId/venues', async (req, res) => {
  const { matchId } = req.params;
  const match = await findMatch(matchId, req.userId);

  if (!match) {
    return res.status(404).json({ error: 'Match not found' });
  }

  const ranking = db.getDateRankings(matchId);
  const activityTitle = ranking?.matchedActivity?.title || match.candidate?.dateActivities?.[0]?.title || 'Artisanal Coffee';

  // Tailored recommendations
  const venues = [
    {
      id: 'venue_1',
      name: 'City Lit Books & Cafe',
      category: 'Independent Bookstore & Espresso Bar',
      address: '2523 N Kedzie Blvd, Logan Square',
      neighborhood: 'Logan Square',
      vibe: 'Warm, acoustic, sunlit reading nooks',
      priceLevel: '$',
      rating: 4.9,
      recommendedFor: 'Artisanal Pour-Over & Independent Bookstore Stroll',
      suggestedSlots: ['Friday 6:00 PM', 'Saturday 11:30 AM', 'Sunday 2:00 PM']
    },
    {
      id: 'venue_2',
      name: 'Penguin Foot Clay Studio',
      category: 'Craft Ceramic Studio & Tea Loft',
      address: '2514 W Armitage Ave, Bucktown',
      neighborhood: 'Bucktown',
      vibe: 'Hands-on creative, calm lo-fi beats, casual',
      priceLevel: '$$',
      rating: 4.8,
      recommendedFor: 'Ceramic Wheel Workshop & Casual Matcha',
      suggestedSlots: ['Saturday 3:00 PM', 'Sunday 4:30 PM']
    },
    {
      id: 'venue_3',
      name: 'Stereo Sound & Hi-Fi Lounge',
      category: 'Japanese Analog Vinyl Listening Bar',
      address: '1421 N Milwaukee Ave, Wicker Park',
      neighborhood: 'Wicker Park',
      vibe: 'Intimate candlelight, vintage Blue Note records, craft low-ABV cocktails',
      priceLevel: '$$',
      rating: 4.9,
      recommendedFor: 'Intimate Japanese Vinyl Listening Bar & Small Plates',
      suggestedSlots: ['Thursday 7:30 PM', 'Friday 8:00 PM', 'Saturday 8:30 PM']
    }
  ];

  res.json({ venues, activeInvite: db.getDateInvite(matchId) });
});

/**
 * POST /api/dates/:matchId/schedule
 * Proposes a formal date invitation with time, venue, and notes
 */
router.post('/:matchId/schedule', validateRequest(scheduleDateSchema), async (req, res) => {
  const { matchId } = req.params;
  const { activityTitle, dateTime, venueName, venueAddress, note } = req.body;

  if (!activityTitle || !dateTime || !venueName) {
    return res.status(400).json({ error: 'activityTitle, dateTime, and venueName are required' });
  }

  const match = await findMatch(matchId, req.userId);
  if (!match) {
    return res.status(404).json({ error: 'Match not found' });
  }

  const invite = {
    id: 'inv_' + Date.now(),
    matchId,
    activityTitle,
    dateTime,
    venueName,
    venueAddress: venueAddress || 'Neighborhood favorite',
    note: note || '',
    status: 'proposed',
    proposer: 'user',
    proposedAt: new Date().toISOString()
  };

  db.setDateInvite(matchId, invite);

  // Add rich date proposal card to chat
  const inviteMsg = db.addMessage(matchId, {
    sender: 'user',
    type: 'date_invite',
    text: `📅 Proposed Date: "${activityTitle}" at ${venueName} (${dateTime})`,
    invite
  });

  // Simulated candidate acceptance after 1.8 seconds!
  setTimeout(() => {
    invite.status = 'confirmed';
    db.setDateInvite(matchId, invite);

    // Update message status
    db.updateMessage(matchId, inviteMsg.id, { invite });

    // Send candidate enthusiasm
    db.addMessage(matchId, {
      sender: 'candidate',
      text: `That sounds wonderful! ${dateTime} at ${venueName} is perfect for me. I've locked it in my calendar ✨🥂`
    });
  }, 1800);

  res.json({
    success: true,
    invite,
    message: 'Date invitation sent! Awaiting confirmation from your match.'
  });
});

/**
 * POST /api/dates/:matchId/invite/respond
 * User or candidate responds to a date invitation
 */
router.post('/:matchId/invite/respond', validateRequest(respondInviteSchema), (req, res) => {
  const { matchId } = req.params;
  const { action, newTime } = req.body; // 'accept' | 'reschedule'

  const currentInvite = db.getDateInvite(matchId);
  if (!currentInvite) {
    return res.status(404).json({ error: 'No active date invite found' });
  }

  if (action === 'accept') {
    currentInvite.status = 'confirmed';
    db.setDateInvite(matchId, currentInvite);

    db.addMessage(matchId, {
      sender: 'system',
      text: `🥂 Date officially confirmed! "${currentInvite.activityTitle}" at ${currentInvite.venueName} on ${currentInvite.dateTime}.`,
      confirmedInvite: currentInvite
    });
  } else if (action === 'reschedule') {
    currentInvite.status = 'rescheduled';
    if (newTime) currentInvite.dateTime = newTime;
    db.setDateInvite(matchId, currentInvite);

    db.addMessage(matchId, {
      sender: 'user',
      text: `Would you be open to adjusting our meet time to: ${newTime || 'an hour later'}?`
    });
  }

  res.json({ success: true, invite: currentInvite });
});

export default router;

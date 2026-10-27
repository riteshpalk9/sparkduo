import express from 'express';
import { db } from '../config/db.js';
import { optionalAuth } from '../middleware/auth.js';
import { Match, Message } from '../models/index.js';

const router = express.Router();

/**
 * GET /api/matches
 * Returns all active matches with remaining hours and last message snippet for the authenticated user
 */
router.get('/', optionalAuth, async (req, res) => {
  const userId = req.userId || 'usr_john_doe';
  let matches = [];

  try {
    const mongoMatches = await Match.find({ userId }).lean();
    if (mongoMatches && mongoMatches.length > 0) {
      matches = mongoMatches;
    } else if (userId === 'usr_john_doe') {
      matches = db.getMatches('usr_john_doe');
    } else {
      matches = db.getMatches(userId); // returns [] for fresh accounts
    }
  } catch (err) {
    matches = db.getMatches(userId);
  }

  // Enrich with latest message and time remaining
  const enriched = await Promise.all(matches.map(async (match) => {
    let messages = [];
    try {
      messages = await Message.find({ matchId: match.id }).sort({ timestamp: 1 }).lean();
      if (!messages || messages.length === 0) {
        messages = db.getMessages(match.id);
      }
    } catch (e) {
      messages = db.getMessages(match.id);
    }

    const lastMessage = messages[messages.length - 1] || null;
    const expiresAt = new Date(match.expiresAt).getTime();
    const remainingMs = Math.max(0, expiresAt - Date.now());
    const remainingDays = Math.floor(remainingMs / (1000 * 60 * 60 * 24));
    const remainingHours = Math.floor((remainingMs % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
    const remainingMinutes = Math.floor((remainingMs % (1000 * 60 * 60)) / (1000 * 60));

    return {
      ...match,
      lastMessage,
      remainingDays,
      remainingHours,
      remainingMinutes,
      isExpiringSoon: remainingDays === 0 && remainingHours <= 12
    };
  }));

  res.json({ matches: enriched });
});

/**
 * GET /api/matches/:matchId/messages
 * Retrieves conversation transcript and candidate metadata for a match
 */
router.get('/:matchId/messages', optionalAuth, async (req, res) => {
  const { matchId } = req.params;
  const userId = req.userId || 'usr_john_doe';

  let match = null;
  try {
    match = await Match.findOne({ id: matchId }).lean();
  } catch (e) {}

  if (!match) {
    const matches = db.getMatches(userId);
    match = matches.find(m => m.id === matchId);
  }

  if (!match && userId === 'usr_john_doe') {
    match = db.getMatches('usr_john_doe').find(m => m.id === matchId);
  }

  if (!match) {
    return res.status(404).json({ error: 'Match not found' });
  }

  let messages = [];
  try {
    messages = await Message.find({ matchId }).sort({ timestamp: 1 }).lean();
  } catch (e) {}

  if (!messages || messages.length === 0) {
    messages = db.getMessages(matchId);
  }

  const dateRankings = db.getDateRankings(matchId);

  res.json({
    match,
    messages,
    dateRankings
  });
});

/**
 * POST /api/matches/:matchId/messages
 * Sends a message and triggers simulated thoughtful reply from match
 */
router.post('/:matchId/messages', optionalAuth, async (req, res) => {
  const { matchId } = req.params;
  const { text } = req.body;
  const userId = req.userId || 'usr_john_doe';

  if (!text || !text.trim()) {
    return res.status(400).json({ error: 'Message text cannot be empty' });
  }

  let match = null;
  try {
    match = await Match.findOne({ id: matchId }).lean();
  } catch (e) {}
  if (!match) {
    match = db.getMatches(userId).find(m => m.id === matchId) || db.getMatches('usr_john_doe').find(m => m.id === matchId);
  }

  if (!match) {
    return res.status(404).json({ error: 'Match not found' });
  }

  // 1. Add user message
  const userMsgData = {
    matchId,
    sender: 'user',
    text: text.trim(),
    timestamp: new Date().toISOString()
  };

  try {
    await Message.create(userMsgData);
  } catch (e) {}
  const userMsg = db.addMessage(matchId, userMsgData);

  // 2. Select smart contextual reply from candidate's repertoire
  const candidate = match.candidate;
  const replies = candidate.simulatedReplies || [
    "I appreciate your perspective on that! Unhurried conversations make all the difference.",
    "Totally agree with you on that. Should we pick one of the date activities to meet in person?",
    "That resonates deeply with me. What's your favorite spot in the neighborhood?"
  ];
  const replyIndex = Math.floor(Math.random() * replies.length);
  const replyText = replies[replyIndex];

  // Simulated candidate reply
  setTimeout(async () => {
    const candidateMsgData = {
      matchId,
      sender: 'candidate',
      text: replyText,
      timestamp: new Date().toISOString()
    };
    try {
      await Message.create(candidateMsgData);
    } catch (e) {}
    db.addMessage(matchId, candidateMsgData);
  }, 1200);

  res.json({
    success: true,
    sentMessage: userMsg,
    willReply: true
  });
});

/**
 * POST /api/matches/:matchId/messages/:messageId/react
 * Toggles an emoji reaction on a message
 */
router.post('/:matchId/messages/:messageId/react', optionalAuth, (req, res) => {
  const { matchId, messageId } = req.params;
  const { emoji } = req.body;

  if (!emoji) {
    return res.status(400).json({ error: 'Emoji is required' });
  }

  const updatedMsg = db.toggleReaction(matchId, messageId, emoji, 'user');
  if (!updatedMsg) {
    return res.status(404).json({ error: 'Message not found' });
  }

  // If user reacted with ❤️ or ✨, have the match reciprocate
  if (emoji === '❤️' || emoji === '✨') {
    setTimeout(() => {
      db.toggleReaction(matchId, messageId, emoji, 'candidate');
    }, 1400);
  }

  res.json({
    success: true,
    message: updatedMsg
  });
});

/**
 * POST /api/matches/:matchId/messages/voice
 * Simulates sending or exchanging an audio voice note
 */
router.post('/:matchId/messages/voice', optionalAuth, async (req, res) => {
  const { matchId } = req.params;
  const { duration = 24, transcript = 'Audio note from user' } = req.body;

  let match = null;
  try {
    match = await Match.findOne({ id: matchId }).lean();
  } catch (e) {}
  if (!match) {
    match = db.getMatches().find(m => m.id === matchId);
  }

  if (!match) {
    return res.status(404).json({ error: 'Match not found' });
  }

  const waveform = [30, 65, 45, 90, 75, 40, 85, 95, 60, 40, 70, 85, 55, 30, 50, 80, 60, 45];

  const voiceMsgData = {
    matchId,
    sender: 'user',
    type: 'voice',
    duration,
    transcript: transcript || 'Sent a 24s voice note',
    waveform,
    text: '🎙️ Voice Note (0:24)',
    timestamp: new Date().toISOString()
  };

  try {
    await Message.create(voiceMsgData);
  } catch (e) {}
  const voiceMsg = db.addMessage(matchId, voiceMsgData);

  // Candidate sends a voice note response!
  setTimeout(async () => {
    const candidateVoice = {
      matchId,
      sender: 'candidate',
      type: 'voice',
      duration: 32,
      transcript: `Loved listening to that! So much easier than typing out long paragraphs during the day.`,
      waveform: [40, 80, 60, 100, 85, 50, 70, 90, 75, 50, 85, 95, 60, 45, 65, 75, 50, 35],
      text: '🎙️ Voice Note (0:32)',
      timestamp: new Date().toISOString()
    };
    try {
      await Message.create(candidateVoice);
    } catch (e) {}
    db.addMessage(matchId, candidateVoice);
  }, 2200);

  res.json({
    success: true,
    voiceMsg
  });
});

/**
 * POST /api/matches/:matchId/extend
 * Anti-ghosting 24-hour extension
 */
router.post('/:matchId/extend', optionalAuth, async (req, res) => {
  const { matchId } = req.params;
  const userId = req.userId || 'usr_john_doe';

  let match = null;
  try {
    match = await Match.findOne({ id: matchId });
  } catch (e) {}
  if (!match) {
    match = db.getMatches(userId).find(m => m.id === matchId) || db.getMatches('usr_john_doe').find(m => m.id === matchId);
  }

  if (!match) {
    return res.status(404).json({ error: 'Match not found' });
  }

  const currentExpiry = new Date(match.expiresAt).getTime();
  const newExpiry = new Date(currentExpiry + 24 * 3600 * 1000).toISOString();
  match.expiresAt = newExpiry;
  match.extended = true;

  if (typeof match.save === 'function') {
    await match.save();
  }
  db.addMatch(match, userId);

  res.json({
    success: true,
    expiresAt: newExpiry,
    message: 'Grace extension granted: +24 hours added to your unhurried connection window.'
  });
});

export default router;

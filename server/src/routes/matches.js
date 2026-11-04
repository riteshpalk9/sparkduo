import express from 'express';
import asyncWrapper from '../middlewares/asyncWrapper.js';
import { db } from '../config/db.js';
import { optionalAuth } from '../middleware/auth.js';
import { User, Match, Message } from '../models/index.js';
import { getIO } from '../services/socketService.js';
import { logSecurityEvent } from '../utils/auditLogger.js';

const router = express.Router();

// Helper: calculate realistic last active timestamp for candidates
function getCandidateLastActive(candidateId, candidateObj) {
  if (candidateObj?.lastActiveAt) return candidateObj.lastActiveAt;
  const now = Date.now();
  const cId = (candidateId || candidateObj?.id || '').toLowerCase();
  if (cId.includes('chloe') || cId.includes('john')) {
    return new Date(now - 1.5 * 60 * 1000).toISOString(); // 1.5m ago -> "Active now"
  }
  if (cId.includes('maya')) {
    return new Date(now - 4 * 60 * 1000).toISOString(); // 4m ago
  }
  if (cId.includes('julian')) {
    return new Date(now - 18 * 60 * 1000).toISOString(); // 18m ago
  }
  if (cId.includes('elena')) {
    return new Date(now - 42 * 60 * 1000).toISOString(); // 42m ago
  }
  if (cId.includes('marcus')) {
    return new Date(now - 3.5 * 3600 * 1000).toISOString(); // 3.5h ago
  }
  return new Date(now - 12 * 60 * 1000).toISOString();
}

/**
 * GET /api/matches
 * Returns all active matches with remaining hours and last message snippet for the authenticated user
 */
router.get('/', optionalAuth, asyncWrapper(async (req, res) => {
  const userId = req.userId || 'usr_john_doe';
  let matches = [];

  // 1. Fetch current user to check their own showLastActive privacy setting
  let currentUser = null;
  try {
    currentUser = await User.findOne({ id: userId }).lean();
  } catch (e) {}
  if (!currentUser) {
    currentUser = db.getUser(userId) || db.getUser('usr_john_doe');
  }
  const userAllowsLastActive = currentUser?.showLastActive !== false;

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

  // Enrich with latest message, time remaining, and WhatsApp-style Last Active presence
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

    // Calculate Candidate's Last Active & WhatsApp Reciprocity
    let candAllowsLastActive = true;
    let candLastActiveAt = null;

    if (match.candidateId?.startsWith('usr_')) {
      const candUser = db.getUser(match.candidateId);
      candAllowsLastActive = candUser?.showLastActive !== false;
      candLastActiveAt = candUser?.lastActiveAt || getCandidateLastActive(match.candidateId, match.candidate);
    } else {
      candAllowsLastActive = match.candidate?.showLastActive !== false;
      candLastActiveAt = getCandidateLastActive(match.candidateId, match.candidate);
    }

    // Reciprocity Rule (WhatsApp):
    // If current user turned off their own last active, they cannot see others' last active.
    // If the candidate turned off their own last active, it's also hidden.
    const isLastActiveVisible = userAllowsLastActive && candAllowsLastActive;

    const candidateEnriched = {
      ...match.candidate,
      lastActiveAt: isLastActiveVisible ? candLastActiveAt : null,
      showLastActive: candAllowsLastActive,
      isLastActiveVisible
    };

    return {
      ...match,
      candidate: candidateEnriched,
      lastMessage,
      remainingDays,
      remainingHours,
      remainingMinutes,
      isExpiringSoon: remainingDays === 0 && remainingHours <= 12
    };
  }));

  res.json({ matches: enriched, userAllowsLastActive });
}));

/**
 * GET /api/matches/:matchId/messages
 * Retrieves conversation transcript and candidate metadata for a match
 */
router.get('/:matchId/messages', optionalAuth, asyncWrapper(async (req, res) => {
  const { matchId } = req.params;
  const userId = req.userId || 'usr_john_doe';

  // 1. Fetch current user to check their own showLastActive privacy setting
  let currentUser = null;
  try {
    currentUser = await User.findOne({ id: userId }).lean();
  } catch (e) {}
  if (!currentUser) {
    currentUser = db.getUser(userId) || db.getUser('usr_john_doe');
  }
  const userAllowsLastActive = currentUser?.showLastActive !== false;

  let match = null;
  try {
    match = await Match.findOne({ id: matchId }).lean();
  } catch (e) { }

  if (!match) {
    match = db.getMatch(matchId);
  }

  if (!match) {
    return res.status(404).json({ error: 'Match not found' });
  }

  // Authorization check (BOLA / IDOR protection):
  const isParticipant =
    (match.userId && match.userId === userId) ||
    (match.candidateId && match.candidateId === userId) ||
    (Array.isArray(match.userIds) && match.userIds.includes(userId)) ||
    (userId === 'usr_john_doe' && (match.userId === 'usr_john_doe' || !match.userId));

  if (!isParticipant) {
    logSecurityEvent('AUTHZ_IDOR_MATCH_DENIED', { userId, targetMatchId: matchId, ip: req.ip });
    return res.status(403).json({ error: 'Forbidden: You do not have permission to view this match conversation' });
  }

  // Calculate Candidate's Last Active & WhatsApp Reciprocity
  let candAllowsLastActive = true;
  let candLastActiveAt = null;

  if (match.candidateId?.startsWith('usr_')) {
    const candUser = db.getUser(match.candidateId);
    candAllowsLastActive = candUser?.showLastActive !== false;
    candLastActiveAt = candUser?.lastActiveAt || getCandidateLastActive(match.candidateId, match.candidate);
  } else {
    candAllowsLastActive = match.candidate?.showLastActive !== false;
    candLastActiveAt = getCandidateLastActive(match.candidateId, match.candidate);
  }

  const isLastActiveVisible = userAllowsLastActive && candAllowsLastActive;

  const enrichedMatch = {
    ...match,
    candidate: {
      ...match.candidate,
      lastActiveAt: isLastActiveVisible ? candLastActiveAt : null,
      showLastActive: candAllowsLastActive,
      isLastActiveVisible
    }
  };

  let messages = [];
  try {
    messages = await Message.find({ matchId }).sort({ timestamp: 1 }).lean();
  } catch (e) { }

  if (!messages || messages.length === 0) {
    messages = db.getMessages(matchId);
  }

  const dateRankings = db.getDateRankings(matchId);

  res.json({
    match: enrichedMatch,
    messages,
    dateRankings,
    userAllowsLastActive
  });
}));

/**
 * POST /api/matches/:matchId/messages
 * Sends a message and triggers simulated thoughtful reply from match
 */
router.post('/:matchId/messages', optionalAuth, async (req, res) => {
  const { matchId } = req.params;
  const { text, senderId } = req.body;

  if (!text || !text.trim()) {
    return res.status(400).json({ error: 'Message text cannot be empty' });
  }

  if (text.length > 2000) {
    return res.status(400).json({ error: 'Message cannot exceed 2000 characters' });
  }

  const queryUser = req.userId || senderId || 'usr_john_doe';

  let match = null;
  try {
    match = await Match.findOne({ id: matchId }).lean();
  } catch (e) { }
  if (!match) {
    match = db.getMatch(matchId);
  }

  if (!match) {
    return res.status(404).json({ error: 'Match not found' });
  }

  // Authorization check (BOLA / IDOR protection):
  const isParticipant =
    (match.userId && match.userId === queryUser) ||
    (match.candidateId && match.candidateId === queryUser) ||
    (Array.isArray(match.userIds) && match.userIds.includes(queryUser)) ||
    (queryUser === 'usr_john_doe' && (match.userId === 'usr_john_doe' || !match.userId));

  if (!isParticipant) {
    logSecurityEvent('AUTHZ_IDOR_POST_MESSAGE_DENIED', { userId: queryUser, targetMatchId: matchId, ip: req.ip });
    return res.status(403).json({ error: 'Forbidden: You do not have permission to post to this match' });
  }

  // 1. Add user message
  const isRealUserMatch = Boolean(match.candidateId?.startsWith('usr_'));
  const userId = req.userId || senderId || match.userId || 'usr_john_doe';

  // If candidate is a registered user and this message is from them, tag as candidate
  const isCandidateSender = Boolean(match.candidateId && userId === match.candidateId);
  const senderType = isCandidateSender ? 'candidate' : 'user';

  const userMsgData = {
    id: 'msg_' + Date.now() + '_' + Math.random().toString(36).substring(2, 6),
    matchId,
    sender: senderType,
    senderId: userId,
    text: text.trim(),
    timestamp: new Date().toISOString()
  };

  try {
    await Message.create(userMsgData);
  } catch (e) { }
  const userMsg = db.addMessage(matchId, userMsgData);

  // Broadcast to match room in real-time
  try {
    const io = getIO();
    if (io) {
      io.to(`match_${matchId}`).emit('chat:system_message', userMsgData);
    }
  } catch (e) { }

  // 2. If this is an AI/simulated candidate, generate realistic candidate reply
  if (!isRealUserMatch) {
    const candidate = match.candidate;
    const replyText = generateSmartCandidateReply(text.trim(), candidate, matchId, db);

    setTimeout(async () => {
      const candidateMsgData = {
        id: 'msg_' + Date.now() + '_' + Math.random().toString(36).substring(2, 6),
        matchId,
        sender: 'candidate',
        text: replyText,
        timestamp: new Date().toISOString()
      };
      try {
        await Message.create(candidateMsgData);
      } catch (e) { }
      db.addMessage(matchId, candidateMsgData);

      try {
        const io = getIO();
        if (io) {
          io.to(`match_${matchId}`).emit('chat:system_message', candidateMsgData);
          io.to(`match_${matchId}`).emit('match:presence_update', {
            matchId,
            candidateId: match.candidateId,
            lastActiveAt: candidateMsgData.timestamp
          });
        }
      } catch (e) { }
    }, 1200);
  }

  res.json({
    success: true,
    sentMessage: userMsg,
    willReply: !isRealUserMatch
  });
});

/**
 * Intelligent contextual response generator for candidates
 * Understands what sentence the user actually typed and responds in-character
 */
function generateSmartCandidateReply(userText, candidate, matchId, db) {
  const text = (userText || '').toLowerCase().trim();
  const candName = candidate?.name || 'Your match';
  const candId = (candidate?.id || '').toLowerCase();
  const activeInvite = db.getDateInvite(matchId);
  const isDateConfirmed = activeInvite && activeInvite.status === 'confirmed';

  // 1. If date is already confirmed and user talks about the date/meetup/excited
  if (isDateConfirmed && (text.includes('date') || text.includes('excited') || text.includes('see you') || text.includes('meet') || text.includes('friday') || text.includes('saturday') || text.includes('sunday') || text.includes('ready') || text.includes('looking forward') || text.includes('venue') || text.includes('calendar'))) {
    return `I'm genuinely looking forward to it! Meeting at ${activeInvite.venueName} on ${activeInvite.dateTime} is going to be so refreshing. Can't wait ✨🥂`;
  }

  // 2. Questions about favorite space / spots in the city
  if (text.includes('favorite space') || text.includes('favorite spot') || text.includes('place in the city') || text.includes('favorite place') || text.includes('space in the city')) {
    if (candId.includes('maya')) {
      return "The light court at the Rookery downtown—the way Frank Lloyd Wright's skylight diffuses morning sun through ironwork is pure magic. And for quiet afternoons, City Lit Books in Logan Square. What's your absolute sanctuary space?";
    }
    if (candId.includes('julian')) {
      return "The quiet acoustics of the Fine Arts Building courtyard, and the outdoor bouldering wall at Montrose Beach during sunset. Where do you find yourself drifting when you need to recharge?";
    }
    if (candId.includes('elena')) {
      return "The community greenhouse conservatories and the lakeside prairie trails at dawn. What's your go-to corner of the city?";
    }
    if (candId.includes('marcus')) {
      return "The minimalist acoustics of the MCA galleries during off-peak hours, or quiet record vaults in Pilsen. What space inspires you the most?";
    }
    if (candId.includes('sophia')) {
      return "The rooftop greenhouse in Pilsen overlooking the skyline at golden hour. You can see the whole city breathing. What's your favorite pocket of the city?";
    }
    return "There's a quiet corner at the local independent bookstore cafe with natural wood tables where time completely slows down. What's your favorite sanctuary in the city?";
  }

  // 3. Questions about ceramics, pottery, craft, art
  if (text.includes('ceramic') || text.includes('clay') || text.includes('pottery') || text.includes('cups') || text.includes('stoneware') || text.includes('porcelain') || text.includes('throw')) {
    if (candId.includes('maya')) {
      return "Stoneware all the way! I love raw, unglazed iron-flecked clay with satin white interior slips. There's something deeply grounding about drinking morning pour-overs from a vessel with genuine tactile weight. Do you have a favorite mug or handmade object you use every day?";
    }
    return "I love raw, tactile textures—there's so much character in things made patiently with care. Do you appreciate handmade craft?";
  }

  // 4. Questions about architecture, design, daylight, photography
  if (text.includes('architecture') || text.includes('daylight') || text.includes('building') || text.includes('draft') || text.includes('loft') || text.includes('photo') || text.includes('design')) {
    if (candId.includes('maya')) {
      return "I focus on passive solar layouts and raw materials like reclaimed timber and cast concrete. Daylight changes everything about how a room feels emotionally. With your visual background in architectural photography, how do you think about natural light when capturing a space?";
    }
    if (candId.includes('marcus')) {
      return "Design to me is about sensory calm. We live in such visual and auditory clutter that stripping away the noise creates room to actually think and feel. How does visual composition impact your state of mind?";
    }
    return "Design and light shape our emotions so subtly yet profoundly every single day. What kind of spaces or aesthetics make you feel most at ease?";
  }

  // 5. Questions about science, neuroscience, cello, music, bouldering
  if (text.includes('neuro') || text.includes('brain') || text.includes('cello') || text.includes('music') || text.includes('science') || text.includes('boulder') || text.includes('climb')) {
    if (candId.includes('julian')) {
      return "Bach's Cello Suite No. 1 has this mathematical purity that mirrors neural oscillation patterns so closely. And bouldering forces your brain into pure presence—you can't overthink when you're hanging by three fingers! Do you play any instruments or have a flow-state hobby?";
    }
    return "Music and focus have this amazing way of silencing everyday chatter. What's an album or activity that puts you into a complete flow state?";
  }

  // 6. Greetings ("hi", "hello", "hey", "good morning", "good evening")
  if (text === 'hi' || text === 'hello' || text === 'hey' || text.startsWith('hey ') || text.startsWith('hi ') || text.startsWith('hello ') || text.includes('good morning') || text.includes('good evening')) {
    return `Hey John! Great to connect with you. I was really drawn to your visual work and intentional outlook. What caught your eye first when our SparkDuo weekly drop paired us up?`;
  }

  // 7. Questions like "how are you", "how was your day", "how's your day", "doing today"
  if (text.includes('how are you') || text.includes("how's your day") || text.includes('how is your day') || text.includes('doing today') || text.includes('how was your day') || text.includes("what's up")) {
    if (candId.includes('maya')) {
      return "My day's been lovely! Spent the morning drafting an open-concept timber loft with south-facing skylights, and now taking an unhurried tea break before studio time. How has your day been unfolding?";
    }
    if (candId.includes('julian')) {
      return "Doing really well! Had a great run of data in the lab earlier, and looking forward to an evening cello session. How is your week treating you?";
    }
    if (candId.includes('elena')) {
      return "Restorative and grounded! Took a morning trail walk and checked on the winter vineyard cover crops. How has your day been?";
    }
    if (candId.includes('marcus')) {
      return "Calm and productive! Testing new acoustic baffle textures in the workshop today. How has your day treated you?";
    }
    return "Doing really well, thank you for asking! Enjoying an unhurried day and taking things one step at a time. How has yours been going?";
  }

  // 8. Questions about work / what do you do / career / projects
  if (text.includes('what do you do') || text.includes('your job') || text.includes('your career') || text.includes('your work') || text.includes('what projects') || text.includes('working on')) {
    if (candId.includes('maya')) {
      return "I design residential spaces that maximize daylight by trade, and on weekends I hand-throw stoneware ceramic cups at Penguin Foot studio. What creative projects or visual work have you been immersed in recently?";
    }
    if (candId.includes('julian')) {
      return "I research synaptic plasticity and sensory processing in the lab, and play cello in a chamber quartet on weekends. What's your favorite creative outlet outside of work?";
    }
    return `I work in ${candidate.profession.toLowerCase()}, and I try to balance focused craft with slow, intentional living. What projects have been giving you energy lately?`;
  }

  // 9. Questions about weekend / morning / routine / coffee / pour-over
  if (text.includes('weekend') || text.includes('morning') || text.includes('coffee') || text.includes('pour-over') || text.includes('routine') || text.includes('saturday') || text.includes('sunday')) {
    return "My ideal weekend morning is waking up without a sharp alarm, hand-grinding single-origin Ethiopian beans on a Kalita Wave, and sitting in the sun with a notebook before looking at any screens. Are you a slow morning person too?";
  }

  // 10. Questions about communication style / conflict / dating apps
  if (text.includes('conflict') || text.includes('communication') || text.includes('direct') || text.includes('dating app') || text.includes('swiping') || text.includes('apps') || text.includes('ghosting')) {
    return "I value direct, same-day vulnerability so much. Most apps train people to treat matches like disposable options, which is so exhausting. Having a calm 1-week cycle with just 1 intentional person feels completely different. Have you noticed that shift too?";
  }

  // 11. Asking about meeting / date / hang out
  if (text.includes('meet') || text.includes('drink') || text.includes('coffee together') || text.includes('hang out') || text.includes('get together') || text.includes('date')) {
    if (isDateConfirmed) {
      return `We're already locked in for ${activeInvite.activityTitle} on ${activeInvite.dateTime} at ${activeInvite.venueName}! Really looking forward to it ✨`;
    }
    return "I'd really love that! Meeting in person with unhurried time is so much better than weeks of texting. Whenever you feel ready, take a look at the curated date activities above and let's propose a time!";
  }

  // 12. Contextual fallback: warm, intelligent, mirroring the user's sentence
  const reflectiveReplies = [
    `I really appreciate you sharing that. It's so rare to have conversations that feel genuine and deliberate. What drew your curiosity toward that?`,
    `That resonates deeply with me. Unhurried conversations make all the difference in actually understanding someone. Tell me more about your thoughts on that!`,
    `That's such a thoughtful perspective! I feel like so much modern interaction rushes past the subtle details. How long have you felt that way?`,
    `I love that! There's an authentic calm in how you see things. What else gives you that sense of presence?`
  ];
  const idx = Math.abs(userText.split('').reduce((acc, c) => acc + c.charCodeAt(0), 0)) % reflectiveReplies.length;
  return reflectiveReplies[idx];
}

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
  const { duration = 24, transcript = 'Audio note from user', senderId } = req.body;

  const queryUser = req.userId || senderId || 'usr_john_doe';
  let match = null;
  try {
    match = await Match.findOne({ id: matchId, userId: queryUser }).lean();
    if (!match) {
      match = await Match.findOne({ id: matchId }).lean();
    }
  } catch (e) { }
  if (!match) {
    match = db.getMatches(queryUser).find(m => m.id === matchId && (m.userId === queryUser || !m.userId)) || db.getMatches().find(m => m.id === matchId);
  }

  if (!match) {
    return res.status(404).json({ error: 'Match not found' });
  }

  const userId = req.userId || senderId || match.userId || 'usr_john_doe';
  const waveform = [30, 65, 45, 90, 75, 40, 85, 95, 60, 40, 70, 85, 55, 30, 50, 80, 60, 45];

  const voiceMsgData = {
    matchId,
    sender: 'user',
    senderId: userId,
    type: 'voice',
    duration,
    transcript: transcript || 'Sent a 24s voice note',
    waveform,
    text: `🎙️ Voice Note (0:${duration < 10 ? '0' : ''}${duration})`,
    timestamp: new Date().toISOString()
  };

  try {
    await Message.create(voiceMsgData);
  } catch (e) { }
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
    } catch (e) { }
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
    match = await Match.findOne({ id: matchId, userId });
    if (!match) {
      match = await Match.findOne({ id: matchId });
    }
  } catch (e) { }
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

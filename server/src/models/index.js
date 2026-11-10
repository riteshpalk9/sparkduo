import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import config from '../config/index.js';
import { User } from './User.js';
import { Candidate } from './Candidate.js';
import { Match } from './Match.js';
import { Message } from './Message.js';
import { DuoDrop } from './DuoDrop.js';
import { Swipe } from './Swipe.js';
import { Session } from './Session.js';
import { SEED_CANDIDATES } from '../data/seedCandidates.js';

// Disable command buffering so offline/local fallback activates instantly without timeouts
mongoose.set('bufferCommands', false);

export { User, Candidate, Match, Message, DuoDrop, Swipe, Session };

function sanitizeSeedMatches(rawMatches = []) {
  const valid = [];
  for (const item of rawMatches) {
    const raw = item?._doc
      ? { ...item._doc, userId: item.userId || item._doc.userId }
      : item;
    if (!raw || typeof raw.id !== 'string' || !raw.candidate || !raw.expiresAt) {
      continue;
    }
    const { _id, __v, ...cleanMatch } = raw;
    valid.push(cleanMatch);
  }
  return valid;
}

/**
 * Initializes and auto-seeds MongoDB on first connection.
 * In production (with demo login disabled), only public Candidate archetypes are seeded —
 * never demo accounts with known passwords or local dev fixtures.
 */
export async function seedMongoIfEmpty(dbFallbackData = null) {
  try {
    const candidateCount = await Candidate.countDocuments();
    if (candidateCount === 0) {
      console.log('⚡ MongoDB: Seeding initial candidate archetypes...');
      const candidatesToSeed = (!config.isProd && dbFallbackData?.candidates?.length)
        ? dbFallbackData.candidates
        : SEED_CANDIDATES;
      await Candidate.insertMany(candidatesToSeed);
      console.log(`✓ MongoDB: Successfully seeded ${candidatesToSeed.length} candidates.`);
    }

    // Security Guard: Never seed test accounts (Demo@123) or local dev match/message data into production
    if (config.isProd && !config.allowDemoLogin) {
      return;
    }

    const userCount = await User.countDocuments();
    if (userCount === 0 && dbFallbackData?.user) {
      const hashedDemoPassword = await bcrypt.hash('Demo@123', 10);
      const { _id, __v, createdAt, updatedAt, ...cleanDefaultUser } = dbFallbackData.user;
      const initialUsers = [
        {
          ...cleanDefaultUser,
          email: dbFallbackData.user.email || 'john.doe@sparkduo.app',
          password: hashedDemoPassword,
          role: 'USER',
          isEmailVerified: true
        },
        {
          id: 'cand_maya',
          name: 'Maya Lin',
          email: 'maya@sparkduo.app',
          password: hashedDemoPassword,
          role: 'USER',
          isEmailVerified: true,
          age: 26,
          profession: 'Architectural Photographer',
          location: 'Chicago, IL',
          calibrationProgress: 90,
          swipesCount: 10
        },
        {
          id: 'cand_elena',
          name: 'Elena Rostova',
          email: 'elena@sparkduo.app',
          password: hashedDemoPassword,
          role: 'USER',
          isEmailVerified: true,
          age: 27,
          profession: 'Visual Strategist',
          location: 'Chicago, IL',
          calibrationProgress: 85,
          swipesCount: 8
        },
        {
          id: 'cand_marcus',
          name: 'Marcus Chen',
          email: 'marcus@sparkduo.app',
          password: hashedDemoPassword,
          role: 'USER',
          isEmailVerified: true,
          age: 29,
          profession: 'Industrial Designer',
          location: 'Chicago, IL',
          calibrationProgress: 92,
          swipesCount: 11
        }
      ];
      await User.insertMany(initialUsers);
      console.log('✓ MongoDB: User profiles initialized (John Doe, Maya Lin, Elena Rostova, Marcus Chen).');
    }

    const matchCount = await Match.countDocuments();
    if (matchCount === 0 && dbFallbackData?.matches?.length) {
      const validMatches = sanitizeSeedMatches(dbFallbackData.matches);
      if (validMatches.length > 0) {
        await Match.insertMany(validMatches);
        console.log(`✓ MongoDB: Seeded ${validMatches.length} active sparks.`);
      }
    }

    const messageCount = await Message.countDocuments();
    if (messageCount === 0 && dbFallbackData?.messages) {
      const allMsgs = [];
      for (const [matchId, msgs] of Object.entries(dbFallbackData.messages)) {
        for (const m of msgs) {
          if (m && typeof m.id === 'string' && typeof m.text === 'string') {
            allMsgs.push({ ...m, matchId });
          }
        }
      }
      if (allMsgs.length > 0) {
        await Message.insertMany(allMsgs);
        console.log(`✓ MongoDB: Seeded ${allMsgs.length} messages & voice notes.`);
      }
    }
  } catch (err) {
    console.error('MongoDB Auto-Seed Warning:', err.message);
  }
}

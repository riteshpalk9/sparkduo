import mongoose from 'mongoose';
import { User } from './User.js';
import { Candidate } from './Candidate.js';
import { Match } from './Match.js';
import { Message } from './Message.js';
import { DuoDrop } from './DuoDrop.js';
import { Swipe } from './Swipe.js';
import { SEED_CANDIDATES } from '../data/seedCandidates.js';

// Disable command buffering so offline/local fallback activates instantly without 30s connection timeout
mongoose.set('bufferCommands', false);

export { User, Candidate, Match, Message, DuoDrop, Swipe };

/**
 * Initializes and auto-seeds MongoDB on first connection
 * Copies existing pre-seeded data so user state and candidates are instantly ready.
 */
export async function seedMongoIfEmpty(dbFallbackData = null) {
  try {
    const candidateCount = await Candidate.countDocuments();
    if (candidateCount === 0) {
      console.log('⚡ MongoDB: Seeding initial candidate archetypes...');
      const candidatesToSeed = dbFallbackData?.candidates?.length
        ? dbFallbackData.candidates
        : SEED_CANDIDATES;
      await Candidate.insertMany(candidatesToSeed);
      console.log(`✓ MongoDB: Successfully seeded ${candidatesToSeed.length} candidates.`);
    }

    const userCount = await User.countDocuments();
    if (userCount === 0 && dbFallbackData?.user) {
      await User.create({
        ...dbFallbackData.user,
        email: dbFallbackData.user.email || 'john.doe@sparkduo.app',
        password: 'Demo@123'
      });
      console.log('✓ MongoDB: User profile initialized (John Doe • Demo@123).');
    }

    const matchCount = await Match.countDocuments();
    if (matchCount === 0 && dbFallbackData?.matches?.length) {
      await Match.insertMany(dbFallbackData.matches);
      console.log(`✓ MongoDB: Seeded ${dbFallbackData.matches.length} active sparks.`);
    }

    const messageCount = await Message.countDocuments();
    if (messageCount === 0 && dbFallbackData?.messages) {
      const allMsgs = [];
      for (const [matchId, msgs] of Object.entries(dbFallbackData.messages)) {
        for (const m of msgs) {
          allMsgs.push({ ...m, matchId });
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

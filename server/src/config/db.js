/**
 * SparkDuo Database Layer
 * Supports:
 * 1. MongoDB (via Mongoose when MONGODB_URI is provided)
 * 2. PostgreSQL (via pg client when DATABASE_URL is provided)
 * 3. File/Memory Persistent Store (default, runs instantly with zero database setup required)
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import config from './index.js';
import { SEED_CANDIDATES } from '../data/seedCandidates.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_FILE = path.join(__dirname, '../../data-store.json');

class DataStore {
  constructor() {
    this.data = {
      user: {
        id: 'usr_john_doe',
        name: 'John Doe',
        email: 'john.doe@sparkduo.app',
        age: 28,
        profession: 'Architectural Photographer & Visual Strategist',
        location: 'Chicago, IL',
        photo: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=400&q=80',
        preferences: {
          anchor: 'creative_autonomy',
          conflict: 'direct_discussion',
          weekend: 'slow_morning',
          tier4Intent: 'serious_connection',
          swipedArchetypes: {
            'Creative Minimalist': { likes: 3, total: 3 },
            'Curious Analytical': { likes: 2, total: 2 },
            'Earthy Grounded': { likes: 2, total: 2 }
          }
        },
        mode: 'hybrid', // 'hybrid' | 'duo_only'
        calibrationProgress: 88, // 0 to 100
        swipesCount: 7
      },
      candidates: [...SEED_CANDIDATES],
      swipes: [],
      duoDrop: null,
      matches: [],
      messages: {},
      dateRankings: {}
    };
    this.init();
  }

  init() {
    try {
      if (fs.existsSync(DATA_FILE)) {
        const raw = fs.readFileSync(DATA_FILE, 'utf-8');
        const parsed = JSON.parse(raw);
        this.data = { ...this.data, ...parsed };
        // Ensure candidates are populated
        if (!this.data.candidates || this.data.candidates.length === 0) {
          this.data.candidates = [...SEED_CANDIDATES];
        }
      } else {
        this.save();
      }
    } catch (err) {
      console.warn('Notice: Using in-memory fallback store:', err.message);
    }
  }

  save() {
    try {
      fs.writeFileSync(DATA_FILE, JSON.stringify(this.data, null, 2), { encoding: 'utf-8', mode: 0o600 });
    } catch (err) {
      console.warn('Could not write data-store.json to disk:', err.message);
    }
  }

  getUser(userId = 'usr_john_doe') {
    if (!userId || userId === 'usr_john_doe') {
      return this.data.users?.['usr_john_doe'] || this.data.user;
    }
    const existing = this.data.users?.[userId];
    if (existing && existing.name) {
      return existing;
    }

    // Resolve test personas from SEED_CANDIDATES (supports both 'maya' and 'cand_maya')
    const rawId = userId.replace('cand_', '');
    const cand = this.data.candidates?.find(c => c.id === userId || c.id === rawId || c.id === `cand_${rawId}`)
      || SEED_CANDIDATES.find(c => c.id === userId || c.id === rawId || c.id === `cand_${rawId}`);
    if (cand) {
      const personaUser = {
        ...existing,
        id: userId,
        name: cand.name,
        email: `${rawId}@sparkduo.app`,
        age: cand.age || 26,
        profession: cand.profession || 'Creative Professional',
        location: cand.location || 'Chicago, IL',
        photo: cand.photo || cand.image || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=400&q=80',
        preferences: cand.traits || {
          anchor: 'creative_autonomy',
          conflict: 'direct_discussion',
          weekend: 'slow_morning',
          tier4Intent: 'serious_connection',
        },
        mode: 'hybrid',
        calibrationProgress: 90,
        swipesCount: 8
      };
      if (!this.data.users) this.data.users = {};
      this.data.users[userId] = personaUser;
      this.data.users[rawId] = personaUser;
      this.data.users[`cand_${rawId}`] = personaUser;
      this.save();
      return personaUser;
    }

    return existing || null;
  }

  findUserByEmail(email) {
    if (!email) return null;
    const cleanEmail = email.toLowerCase().trim();
    if (this.data.user?.email?.toLowerCase() === cleanEmail) {
      return this.data.user;
    }
    if (this.data.users) {
      for (const uid in this.data.users) {
        if (this.data.users[uid]?.email?.toLowerCase() === cleanEmail) {
          return this.data.users[uid];
        }
      }
    }
    return null;
  }

  updateUser(updates, userId = 'usr_john_doe') {
    if (!this.data.users) {
      this.data.users = { 'usr_john_doe': { ...this.data.user } };
    }
    const current = this.getUser(userId) || { id: userId, ...updates };
    const merged = { ...current, ...updates };
    this.data.users[userId] = merged;
    if (userId === 'usr_john_doe') {
      this.data.user = merged;
    }
    this.save();
    return merged;
  }

  getCandidates() {
    return this.data.candidates;
  }

  addSwipe(candidateId, action, userId = 'usr_john_doe') {
    this.data.swipes.push({ candidateId, action, userId, timestamp: new Date().toISOString() });

    const user = this.getUser(userId) || this.updateUser({ id: userId, swipesCount: 0, calibrationProgress: 0 }, userId);
    user.swipesCount = (user.swipesCount || 0) + 1;
    user.calibrationProgress = Math.min(100, Math.round((user.swipesCount / 8) * 100));

    const candidate = this.data.candidates.find(c => c.id === candidateId);
    if (candidate && action === 'like') {
      const arch = candidate.archetype;
      if (!user.preferences) user.preferences = {};
      if (!user.preferences.swipedArchetypes) {
        user.preferences.swipedArchetypes = {};
      }
      if (!user.preferences.swipedArchetypes[arch]) {
        user.preferences.swipedArchetypes[arch] = { likes: 0, total: 0 };
      }
      user.preferences.swipedArchetypes[arch].likes += 1;
      user.preferences.swipedArchetypes[arch].total += 1;
    }

    this.updateUser(user, userId);
    this.save();
    return {
      swipesCount: user.swipesCount,
      calibrationProgress: user.calibrationProgress
    };
  }

  getDuoDrop(userId = 'usr_john_doe') {
    if (!this.data.duoDrops) {
      this.data.duoDrops = {};
    }
    if (userId === 'usr_john_doe' && !this.data.duoDrops['usr_john_doe'] && this.data.duoDrop) {
      this.data.duoDrops['usr_john_doe'] = this.data.duoDrop;
    }
    return this.data.duoDrops[userId] || (userId === 'usr_john_doe' ? this.data.duoDrop : null);
  }

  setDuoDrop(drop, userId = 'usr_john_doe') {
    if (!this.data.duoDrops) {
      this.data.duoDrops = {};
    }
    const dropWithUser = { ...drop, userId };
    this.data.duoDrops[userId] = dropWithUser;
    if (userId === 'usr_john_doe') {
      this.data.duoDrop = dropWithUser;
    }
    this.save();
    return dropWithUser;
  }

  getMatches(userId = 'usr_john_doe') {
    const list = this.data.matches || [];
    // Only return matches belonging to this user
    return list.filter(m => (m.userId || 'usr_john_doe') === userId);
  }

  getMatch(matchId) {
    const list = this.data.matches || [];
    return list.find(m => m.id === matchId) || null;
  }

  addMatch(match, userId = 'usr_john_doe') {
    const targetUserId = match.userId || userId;
    const matchWithUser = { ...match, userId: targetUserId };
    const existingIndex = this.data.matches.findIndex(m => m.id === match.id);
    if (existingIndex >= 0) {
      this.data.matches[existingIndex] = { ...this.data.matches[existingIndex], ...matchWithUser };
    } else {
      this.data.matches.push(matchWithUser);
    }
    this.save();
    return this.getMatches(targetUserId);
  }

  getMessages(matchId) {
    return this.data.messages[matchId] || [];
  }

  addMessage(matchId, message) {
    if (!this.data.messages[matchId]) {
      this.data.messages[matchId] = [];
    }
    const msgObj = {
      id: 'msg_' + Date.now() + '_' + Math.random().toString(36).substring(2, 6),
      timestamp: new Date().toISOString(),
      reactions: {}, // { '❤️': ['user', 'candidate'], ... }
      ...message
    };
    this.data.messages[matchId].push(msgObj);
    this.save();
    return msgObj;
  }

  toggleReaction(matchId, messageId, emoji, userId = 'user') {
    if (!this.data.messages[matchId]) return null;
    const msg = this.data.messages[matchId].find(m => m.id === messageId);
    if (!msg) return null;

    if (!msg.reactions) msg.reactions = {};
    if (!msg.reactions[emoji]) msg.reactions[emoji] = [];

    const existingIndex = msg.reactions[emoji].indexOf(userId);
    if (existingIndex >= 0) {
      msg.reactions[emoji].splice(existingIndex, 1);
      if (msg.reactions[emoji].length === 0) {
        delete msg.reactions[emoji];
      }
    } else {
      msg.reactions[emoji].push(userId);
    }

    this.save();
    return msg;
  }

  updateMessage(matchId, messageId, updates) {
    if (!this.data.messages[matchId]) return null;
    const msgIndex = this.data.messages[matchId].findIndex(m => m.id === messageId);
    if (msgIndex === -1) return null;

    this.data.messages[matchId][msgIndex] = {
      ...this.data.messages[matchId][msgIndex],
      ...updates
    };
    this.save();
    return this.data.messages[matchId][msgIndex];
  }

  getDateRankings(matchId) {
    return this.data.dateRankings[matchId] || null;
  }

  setDateRankings(matchId, rankings) {
    this.data.dateRankings[matchId] = rankings;
    this.save();
    return rankings;
  }

  getDateInvite(matchId) {
    if (!this.data.dateInvites) this.data.dateInvites = {};
    return this.data.dateInvites[matchId] || null;
  }

  setDateInvite(matchId, invite) {
    if (!this.data.dateInvites) this.data.dateInvites = {};
    this.data.dateInvites[matchId] = invite;
    this.save();
    return invite;
  }
}

export const db = new DataStore();

/**
 * Optional database initializer for external MongoDB or PostgreSQL
 */
export async function initExternalDatabase() {
  const dbType = config.dbType || (config.mongodbUri ? 'mongo' : config.databaseUrl ? 'postgres' : 'memory');

  if (dbType === 'mongo' && config.mongodbUri) {
    try {
      const mongoose = await import('mongoose');
      const { seedMongoIfEmpty } = await import('../models/index.js');
      await mongoose.default.connect(config.mongodbUri);
      console.log(`🍃 [${config.env.toUpperCase()}] Connected to MongoDB via Mongoose:`, config.mongodbUri.replace(/\/\/.*@/, '//***@'));
      await seedMongoIfEmpty(db.data);
    } catch (err) {
      if (config.isProd) {
        console.error('🚨 [PRODUCTION ALERT] Failed to connect to Production MongoDB:', err.message);
      } else {
        console.warn('⚠️ [DEV] MongoDB connection failed, continuing with persistent local store:', err.message);
      }
    }
  } else if (dbType === 'postgres' && config.databaseUrl) {
    try {
      const pg = await import('pg');
      const pool = new pg.default.Pool({ connectionString: config.databaseUrl });
      await pool.query('SELECT NOW()');
      console.log(`🐘 [${config.env.toUpperCase()}] Connected to PostgreSQL database`);
    } catch (err) {
      if (config.isProd) {
        console.error('🚨 [PRODUCTION ALERT] Failed to connect to Production PostgreSQL:', err.message);
      } else {
        console.warn('⚠️ [DEV] PostgreSQL connection failed, continuing with persistent local store:', err.message);
      }
    }
  } else {
    console.log(`📦 [${config.env.toUpperCase()}] SparkDuo Store: Initialized persistent local database (Zero-config mode)`);
  }
}

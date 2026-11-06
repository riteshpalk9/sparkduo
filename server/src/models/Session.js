import mongoose from 'mongoose';
import crypto from 'crypto';
import { db } from '../config/db.js';

const sessionSchema = new mongoose.Schema({
  id: { 
    type: String, 
    required: true, 
    unique: true, 
    index: true 
  },
  userId: { 
    type: String, 
    required: true, 
    index: true 
  },
  familyId: { 
    type: String, 
    required: true, 
    index: true 
  },
  refreshTokenHash: { 
    type: String, 
    required: true, 
    select: false 
  },
  usedTokenHashes: {
    type: [String],
    select: false,
    default: []
  },
  isRevoked: { 
    type: Boolean, 
    default: false, 
    index: true 
  },
  ipAddress: { 
    type: String, 
    default: '127.0.0.1' 
  },
  userAgent: { 
    type: String, 
    default: 'Unknown Client' 
  },
  deviceType: { 
    type: String, 
    enum: ['mobile', 'desktop', 'tablet', 'unknown'], 
    default: 'desktop' 
  },
  lastActiveAt: { 
    type: Date, 
    default: Date.now 
  },
  expiresAt: { 
    type: Date, 
    required: true, 
    index: { expires: '7d' } 
  }
}, {
  timestamps: true
});

export const Session = mongoose.model('Session', sessionSchema);

/**
 * Hash refresh token with SHA-256
 */
export function hashToken(token) {
  return crypto.createHash('sha256').update(String(token)).digest('hex');
}

/**
 * Helper to determine device type from User-Agent
 */
export function parseDeviceType(ua = '') {
  const lower = ua.toLowerCase();
  if (/mobile|android|iphone|ipod/.test(lower)) return 'mobile';
  if (/ipad|tablet/.test(lower)) return 'tablet';
  return 'desktop';
}

/**
 * In-memory / Fallback Session Repository (synchronized with db.js)
 */
class SessionRepository {
  async create({ userId, familyId, rawRefreshToken, ipAddress, userAgent }) {
    const sessionId = 'ses_' + Date.now() + '_' + crypto.randomBytes(6).toString('hex');
    const tokenHash = hashToken(rawRefreshToken);
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
    const deviceType = parseDeviceType(userAgent);

    const doc = {
      id: sessionId,
      userId,
      familyId: familyId || ('fam_' + Date.now() + '_' + crypto.randomBytes(4).toString('hex')),
      refreshTokenHash: tokenHash,
      isRevoked: false,
      ipAddress: ipAddress || '127.0.0.1',
      userAgent: userAgent || 'Unknown Client',
      deviceType,
      lastActiveAt: new Date(),
      expiresAt
    };

    // Try MongoDB first
    try {
      const session = new Session(doc);
      await session.save();
      return session.toJSON();
    } catch (e) {
      // Fallback in-memory
      if (!db.data.sessions) db.data.sessions = {};
      db.data.sessions[sessionId] = { ...doc };
      db.save();
      return { ...doc };
    }
  }

  async findByTokenHash(tokenHash) {
    if (!tokenHash) return null;
    try {
      const session = await Session.findOne({
        $or: [
          { refreshTokenHash: tokenHash },
          { usedTokenHashes: tokenHash }
        ]
      }).select('+refreshTokenHash +usedTokenHashes');
      if (session) {
        const isReused = session.usedTokenHashes?.includes(tokenHash) || false;
        const res = session.toJSON();
        res.isReused = isReused;
        return res;
      }
    } catch (e) {
      // Fall through to memory
    }

    if (db.data.sessions) {
      for (const sid in db.data.sessions) {
        const s = db.data.sessions[sid];
        if (s.refreshTokenHash === tokenHash) {
          return { ...s, isReused: false };
        }
        if (s.usedTokenHashes && s.usedTokenHashes.includes(tokenHash)) {
          return { ...s, isReused: true };
        }
      }
    }
    return null;
  }

  async rotateToken(sessionId, newRawToken) {
    const tokenHash = hashToken(newRawToken);

    if (db.data.sessions && db.data.sessions[sessionId]) {
      const currentHash = db.data.sessions[sessionId].refreshTokenHash;
      if (!db.data.sessions[sessionId].usedTokenHashes) {
        db.data.sessions[sessionId].usedTokenHashes = [];
      }
      if (currentHash) {
        db.data.sessions[sessionId].usedTokenHashes.push(currentHash);
      }
      db.data.sessions[sessionId].refreshTokenHash = tokenHash;
      db.data.sessions[sessionId].lastActiveAt = new Date();
      db.data.sessions[sessionId].expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
      db.save();
    }

    try {
      const current = await Session.findOne({ id: sessionId }).select('+refreshTokenHash');
      if (current && current.refreshTokenHash) {
        await Session.updateOne(
          { id: sessionId },
          {
            $push: { usedTokenHashes: current.refreshTokenHash },
            $set: {
              refreshTokenHash: tokenHash,
              lastActiveAt: new Date(),
              expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
            }
          }
        );
      }
    } catch (e) {
      // Fall through
    }

    return db.data.sessions?.[sessionId] || null;
  }

  async revoke(sessionId) {
    try {
      await Session.updateOne({ id: sessionId }, { $set: { isRevoked: true } });
    } catch (e) {}

    if (db.data.sessions && db.data.sessions[sessionId]) {
      db.data.sessions[sessionId].isRevoked = true;
      db.save();
    }
    return true;
  }

  async revokeFamily(familyId) {
    try {
      await Session.updateMany({ familyId }, { $set: { isRevoked: true } });
    } catch (e) {}

    if (db.data.sessions) {
      for (const sid in db.data.sessions) {
        if (db.data.sessions[sid].familyId === familyId) {
          db.data.sessions[sid].isRevoked = true;
        }
      }
      db.save();
    }
    return true;
  }

  async revokeAllUserSessions(userId) {
    try {
      await Session.updateMany({ userId }, { $set: { isRevoked: true } });
    } catch (e) {}

    if (db.data.sessions) {
      for (const sid in db.data.sessions) {
        if (db.data.sessions[sid].userId === userId) {
          db.data.sessions[sid].isRevoked = true;
        }
      }
      db.save();
    }
    return true;
  }

  async listUserSessions(userId) {
    try {
      const sessions = await Session.find({ userId, isRevoked: false, expiresAt: { $gt: new Date() } });
      if (sessions && sessions.length > 0) {
        return sessions.map(s => s.toJSON());
      }
    } catch (e) {}

    if (db.data.sessions) {
      return Object.values(db.data.sessions)
        .filter(s => s.userId === userId && !s.isRevoked && new Date(s.expiresAt) > new Date())
        .map(s => ({
          id: s.id,
          deviceType: s.deviceType,
          userAgent: s.userAgent,
          ipAddress: s.ipAddress,
          lastActiveAt: s.lastActiveAt,
          expiresAt: s.expiresAt
        }));
    }
    return [];
  }
}

export const sessionRepo = new SessionRepository();

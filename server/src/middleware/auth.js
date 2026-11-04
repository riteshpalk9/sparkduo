import jwt from 'jsonwebtoken';
import { User } from '../models/User.js';
import { db } from '../config/db.js';
import { logSecurityEvent } from '../utils/auditLogger.js';

// Central JWT secret resolver
export function getJwtSecret() {
  if (process.env.JWT_SECRET) {
    return process.env.JWT_SECRET;
  }
  if (process.env.NODE_ENV === 'production') {
    throw new Error('FATAL: JWT_SECRET environment variable must be configured in production.');
  }
  return 'sparkduo_development_fallback_secret_key_2026';
}

const JWT_SECRET = getJwtSecret();

/**
 * Middleware: Requires a valid JWT token
 */
export async function requireAuth(req, res, next) {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'Unauthorized: No token provided' });
    }

    const token = authHeader.split(' ')[1];
    const decoded = jwt.verify(token, JWT_SECRET);

    // Look up in MongoDB if connected, else fallback to db.js
    let user = null;
    try {
      user = await User.findOne({ id: decoded.userId }).select('+password');
    } catch (e) {
      // Mongo not ready or offline
    }

    if (!user) {
      // Fallback check
      user = db.getUser(decoded.userId);
    }

    if (!user) {
      logSecurityEvent('AUTH_USER_NOT_FOUND', { ip: req.ip, userId: decoded.userId });
      return res.status(401).json({ error: 'Unauthorized: User not found or session expired' });
    }

    req.user = user;
    req.userId = user.id || decoded.userId;
    next();
  } catch (err) {
    logSecurityEvent('AUTH_TOKEN_REJECTED', { ip: req.ip, error: err.name });
    if (err.name === 'TokenExpiredError') {
      return res.status(401).json({ error: 'Session expired. Please log in again.' });
    }
    return res.status(401).json({ error: 'Invalid authentication token' });
  }
}

/**
 * Middleware: Optional authentication (attaches user if present, proceeds otherwise)
 */
export async function optionalAuth(req, res, next) {
  try {
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      const token = authHeader.split(' ')[1];
      const decoded = jwt.verify(token, JWT_SECRET);
      let user = null;
      try {
        user = await User.findOne({ id: decoded.userId });
      } catch (e) {}
      if (!user) {
        user = db.getUser(decoded.userId);
      }
      req.user = user;
      req.userId = user?.id || decoded.userId;
    }
  } catch (err) {
    // Suppress error in optional auth
  }
  next();
}

/**
 * Helper: Generate signed JWT token
 */
export function generateToken(user) {
  return jwt.sign(
    { 
      userId: user.id, 
      email: user.email, 
      name: user.name 
    },
    JWT_SECRET,
    { 
      expiresIn: process.env.JWT_EXPIRES_IN || '7d' 
    }
  );
}

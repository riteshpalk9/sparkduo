import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import { User } from '../models/User.js';
import { db } from '../config/db.js';
import config from '../config/index.js';
import { logSecurityEvent } from '../utils/auditLogger.js';

// Central JWT Access Secret resolver
export function getJwtSecret() {
  if (config.jwtAccessSecret) {
    return config.jwtAccessSecret;
  }
  if (config.jwtSecret) {
    return config.jwtSecret;
  }
  if (process.env.JWT_SECRET) {
    return process.env.JWT_SECRET;
  }
  if (config.isProd || process.env.NODE_ENV === 'production') {
    throw new Error('FATAL: JWT_SECRET environment variable must be configured in production.');
  }
  return 'sparkduo_dev_secret_key_2026_local_auth_test_only';
}

// Central JWT Refresh Secret resolver
export function getJwtRefreshSecret() {
  if (config.jwtRefreshSecret) {
    return config.jwtRefreshSecret;
  }
  return getJwtSecret() + '_refresh_secret';
}

/**
 * Generate a cryptographically random refresh token
 */
export function generateRefreshToken() {
  return crypto.randomBytes(40).toString('hex');
}

/**
 * Helper: Generate signed short-lived Access Token (15 minutes default)
 */
export function generateAccessToken(user, sessionId = null) {
  const role = user.role || 'USER';
  const isEmailVerified = user.isEmailVerified !== false;

  return jwt.sign(
    { 
      userId: user.id, 
      email: user.email, 
      name: user.name,
      role,
      isEmailVerified,
      sessionId
    },
    getJwtSecret(),
    { 
      expiresIn: config.jwtExpiresIn || '15m' 
    }
  );
}

// Backwards-compatible alias for existing code
export function generateToken(user, sessionId = null) {
  return generateAccessToken(user, sessionId);
}

/**
 * Cookie Helper: Set rotating refresh token in httpOnly, secure, sameSite cookie
 */
export function setRefreshTokenCookie(res, refreshToken) {
  res.cookie('sparkduo_rt', refreshToken, {
    httpOnly: true,
    secure: config.isProd,
    sameSite: config.isProd ? 'strict' : 'lax',
    path: '/api/auth',
    maxAge: 7 * 24 * 60 * 60 * 1000 // 7 days
  });
}

/**
 * Cookie Helper: Clear refresh token cookie on logout
 */
export function clearRefreshTokenCookie(res) {
  res.clearCookie('sparkduo_rt', {
    httpOnly: true,
    secure: config.isProd,
    sameSite: config.isProd ? 'strict' : 'lax',
    path: '/api/auth'
  });
}

/**
 * Middleware: Requires a valid, unexpired Access Token
 */
export async function requireAuth(req, res, next) {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'Unauthorized: No token provided' });
    }

    const token = authHeader.split(' ')[1];
    const decoded = jwt.verify(token, getJwtSecret());

    // Look up in MongoDB if connected, else fallback to db.js
    let user = null;
    try {
      user = await User.findOne({ id: decoded.userId }).select('+password');
    } catch (e) {
      // Mongo not ready or offline
    }

    if (!user) {
      user = db.getUser(decoded.userId);
    }

    if (!user) {
      logSecurityEvent('AUTH_USER_NOT_FOUND', { ip: req.ip, userId: decoded.userId });
      return res.status(401).json({ error: 'Unauthorized: User not found or session expired' });
    }

    req.user = user;
    req.userId = user.id || decoded.userId;
    req.sessionId = decoded.sessionId || null;
    req.userRole = decoded.role || user.role || 'USER';
    req.isEmailVerified = decoded.isEmailVerified ?? user.isEmailVerified ?? true;

    next();
  } catch (err) {
    logSecurityEvent('AUTH_TOKEN_REJECTED', { ip: req.ip, error: err.name });
    if (err.name === 'TokenExpiredError') {
      return res.status(401).json({ 
        error: 'Session expired. Please refresh token.', 
        code: 'TOKEN_EXPIRED' 
      });
    }
    return res.status(401).json({ error: 'Invalid authentication token' });
  }
}

/**
 * Middleware: Requires the user to have verified their email address
 */
export function requireVerified(req, res, next) {
  if (!req.user) {
    return res.status(401).json({ error: 'Authentication required' });
  }

  const isVerified = req.user.isEmailVerified ?? req.isEmailVerified ?? false;
  if (!isVerified && req.userRole !== 'ADMIN') {
    return res.status(403).json({
      error: 'Please verify your email address to unlock this feature.',
      code: 'EMAIL_NOT_VERIFIED'
    });
  }
  next();
}

/**
 * Middleware: Role-Based Access Control (RBAC)
 */
export function requireRole(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    const role = req.userRole || req.user.role || 'USER';
    if (!allowedRoles.includes(role)) {
      logSecurityEvent('AUTHZ_INSUFFICIENT_ROLE', {
        userId: req.userId,
        role,
        allowedRoles,
        ip: req.ip
      });
      return res.status(403).json({ 
        error: 'Forbidden: Insufficient permissions',
        code: 'INSUFFICIENT_ROLE'
      });
    }
    next();
  };
}

/**
 * Middleware: Optional authentication (attaches user if present, proceeds otherwise)
 */
export async function optionalAuth(req, res, next) {
  try {
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      const token = authHeader.split(' ')[1];
      const decoded = jwt.verify(token, getJwtSecret());
      let user = null;
      try {
        user = await User.findOne({ id: decoded.userId });
      } catch (e) {}
      if (!user) {
        user = db.getUser(decoded.userId);
      }
      if (user) {
        req.user = user;
        req.userId = user?.id || decoded.userId;
        req.sessionId = decoded.sessionId || null;
        req.userRole = decoded.role || user.role || 'USER';
        req.isEmailVerified = decoded.isEmailVerified ?? user.isEmailVerified ?? true;
      }
    }
  } catch (err) {
    // Suppress error in optional auth
  }
  next();
}

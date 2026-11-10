import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import config from '../config/index.js';
import { db } from '../config/db.js';

// Disable command buffering so offline/test fallback activates instantly without timeouts
mongoose.set('bufferCommands', false);

const userSchema = new mongoose.Schema({
  id: { type: String, required: true, unique: true, default: () => 'usr_' + Date.now() },
  email: { 
    type: String, 
    unique: true, 
    sparse: true, 
    lowercase: true, 
    trim: true,
    index: true 
  },
  password: { 
    type: String, 
    select: false 
  },
  role: {
    type: String,
    enum: ['UNVERIFIED_USER', 'USER', 'PREMIUM_USER', 'MODERATOR', 'ADMIN'],
    default: 'UNVERIFIED_USER',
  },
  isEmailVerified: {
    type: Boolean,
    default: false,
  },
  // Email verification OTP fields
  otpHash: {
    type: String,
    select: false,
  },
  otpExpiresAt: {
    type: Date,
    select: false,
  },
  otpAttempts: {
    type: Number,
    default: 0,
    select: false,
  },
  // Account Lockout protection against brute-force attacks
  failedLoginAttempts: {
    type: Number,
    default: 0,
    select: false,
  },
  lockUntil: {
    type: Date,
    select: false,
  },
  // Password Reset fields
  passwordResetOtpHash: {
    type: String,
    select: false,
  },
  passwordResetOtpExpiresAt: {
    type: Date,
    select: false,
  },
  passwordResetAttempts: {
    type: Number,
    default: 0,
    select: false,
  },
  name: { type: String, default: 'John Doe' },
  age: { type: Number, default: 28 },
  profession: { type: String, default: 'Architectural Photographer & Visual Strategist' },
  location: { type: String, default: 'Chicago, IL' },
  photo: { type: String, default: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=400&q=80' },
  bio: { type: String, default: 'Capturing natural morning light across industrial spaces. Devoted to unhurried pour-over rituals, tactile crafts, and deep conversations with zero pretense.' },
  tags: { type: [String], default: ['Specialty Coffee', 'Architectural Design', 'Vinyl Records', 'Slow Living', 'Analog Film'] },
  idealDate: { type: String, default: 'Artisanal Pour-Over & Independent Bookstore Stroll' },
  prompts: {
    type: [{ question: String, answer: String }],
    default: () => [
      {
        question: "My ideal Sunday morning ritual",
        answer: "A single-origin Ethiopian pour-over with a vinyl record playing, then an unhurried walk to the neighborhood bookstore."
      },
      {
        question: "The space in the city that inspires me most",
        answer: "The light court at the Rookery downtown—the way natural daylight pours through the iron skylight."
      },
      {
        question: "What intentional dating means to me",
        answer: "Fewer, deeper connections. Giving one conversation genuine focus for 1 week instead of collecting dozens of ghosted matches."
      }
    ]
  },
  preferences: {
    anchor: { type: String, default: 'creative_autonomy' },
    conflict: { type: String, default: 'direct_discussion' },
    weekend: { type: String, default: 'slow_morning' },
    tier4Intent: { type: String, default: 'serious_connection' },
    swipedArchetypes: {
      type: Map,
      of: new mongoose.Schema({
        likes: { type: Number, default: 0 },
        total: { type: Number, default: 0 }
      }, { _id: false }),
      default: () => ({
        'Creative Minimalist': { likes: 3, total: 3 },
        'Curious Analytical': { likes: 2, total: 2 },
        'Earthy Grounded': { likes: 2, total: 2 }
      })
    }
  },
  mode: { type: String, enum: ['hybrid', 'duo_only'], default: 'hybrid' },
  showLastActive: { type: Boolean, default: true },
  lastActiveAt: { type: Date, default: Date.now },
  calibrationProgress: { type: Number, default: 88 },
  swipesCount: { type: Number, default: 7 }
}, {
  timestamps: true
});

// Pre-save password hashing
userSchema.pre('save', async function (next) {
  if (!this.isModified('password') || !this.password) return next();
  try {
    const salt = await bcrypt.genSalt(10);
    this.password = await bcrypt.hash(this.password, salt);
    next();
  } catch (err) {
    next(err);
  }
});

// Instance method to compare password
userSchema.methods.comparePassword = async function (candidatePassword) {
  if (!this.password) return false;
  return bcrypt.compare(candidatePassword, this.password);
};

// Virtual to determine if account is currently locked
userSchema.virtual('isLocked').get(function () {
  return Boolean(this.lockUntil && this.lockUntil > Date.now());
});

// Safe JSON serialization (excludes password and sensitive security internals)
userSchema.methods.toJSON = function () {
  const obj = this.toObject({ virtuals: true });
  delete obj.password;
  delete obj.otpHash;
  delete obj.otpExpiresAt;
  delete obj.otpAttempts;
  delete obj.passwordResetOtpHash;
  delete obj.passwordResetOtpExpiresAt;
  delete obj.passwordResetAttempts;
  delete obj.failedLoginAttempts;
  delete obj.lockUntil;
  return obj;
};

export const User = mongoose.model('User', userSchema);

/**
 * Universal User Repository that works across both connected MongoDB and local/test memory store
 */
export const userRepo = {
  async findByEmail(email, { selectSensitive = false } = {}) {
    if (!email) return null;
    const cleanEmail = email.toLowerCase().trim();
    if (mongoose.connection.readyState === 1) {
      let q = User.findOne({ email: cleanEmail });
      if (selectSensitive) {
        q = q.select('+password +otpHash +otpExpiresAt +otpAttempts +passwordResetOtpHash +passwordResetOtpExpiresAt +passwordResetAttempts +failedLoginAttempts +lockUntil');
      }
      return await q.exec();
    }
    if (config.isProd) {
      return null;
    }
    const memUser = db.findUserByEmail(cleanEmail);
    if (memUser && typeof memUser.comparePassword !== 'function') {
      memUser.comparePassword = function(cand) {
        if (!cand) return false;
        if (this.password) return bcrypt.compareSync(cand, this.password);
        return bcrypt.compareSync(cand, '$2b$10$EFnaUMaiHxZigSWQI73vxuTDs9x1nkhxhlrjOnrF3rfoEWjJuk/LW');
      };
      memUser.toJSON = function() {
        const copy = { ...this };
        delete copy.password;
        delete copy.otpHash;
        delete copy.otpExpiresAt;
        delete copy.otpAttempts;
        delete copy.passwordResetOtpHash;
        delete copy.passwordResetOtpExpiresAt;
        delete copy.passwordResetAttempts;
        return copy;
      };
      memUser.save = async function() {
        db.updateUser(this, this.id);
        return this;
      };
    }
    return memUser;
  },

  async findById(userId, { selectSensitive = false } = {}) {
    if (!userId) return null;
    if (mongoose.connection.readyState === 1) {
      let q = User.findOne({ id: userId });
      if (selectSensitive) {
        q = q.select('+password +otpHash +otpExpiresAt +otpAttempts +passwordResetOtpHash +passwordResetOtpExpiresAt +passwordResetAttempts +failedLoginAttempts +lockUntil');
      }
      return await q.exec();
    }
    if (config.isProd) {
      return null;
    }
    const memUser = db.getUser(userId);
    if (memUser && typeof memUser.comparePassword !== 'function') {
      memUser.comparePassword = function(cand) {
        if (!cand) return false;
        if (this.password) return bcrypt.compareSync(cand, this.password);
        return bcrypt.compareSync(cand, '$2b$10$EFnaUMaiHxZigSWQI73vxuTDs9x1nkhxhlrjOnrF3rfoEWjJuk/LW');
      };
      memUser.toJSON = function() {
        const copy = { ...this };
        delete copy.password;
        delete copy.otpHash;
        delete copy.otpExpiresAt;
        delete copy.otpAttempts;
        delete copy.passwordResetOtpHash;
        delete copy.passwordResetOtpExpiresAt;
        delete copy.passwordResetAttempts;
        return copy;
      };
      memUser.save = async function() {
        db.updateUser(this, this.id);
        return this;
      };
    }
    return memUser;
  },

  async create(userData) {
    if (mongoose.connection.readyState === 1) {
      try {
        const user = new User(userData);
        await user.save();
        db.updateUser(user.toJSON(), user.id);
        return user;
      } catch (e) {
        if (e.code === 11000) {
          const duplicateError = new Error('An account with this email already exists.');
          duplicateError.status = 409;
          duplicateError.code = 'DUPLICATE_EMAIL';
          throw duplicateError;
        }
        throw e;
      }
    }
    if (config.isProd) {
      throw new Error('Database connection unavailable in production mode.');
    }
    // Fallback: create in memory store (non-production only)
    if (userData.email) {
      const cleanEmail = userData.email.toLowerCase().trim();
      const existing = db.findUserByEmail(cleanEmail);
      if (existing && existing.isEmailVerified) {
        const duplicateError = new Error('An account with this email already exists.');
        duplicateError.status = 409;
        duplicateError.code = 'DUPLICATE_EMAIL';
        throw duplicateError;
      }
    }
    const salt = bcrypt.genSaltSync(10);
    const hashedPassword = bcrypt.hashSync(userData.password, salt);
    const memoryUser = {
      ...userData,
      password: hashedPassword,
      toJSON: function() {
        const copy = { ...this };
        delete copy.password;
        delete copy.otpHash;
        delete copy.otpExpiresAt;
        delete copy.otpAttempts;
        delete copy.passwordResetOtpHash;
        delete copy.passwordResetOtpExpiresAt;
        delete copy.passwordResetAttempts;
        return copy;
      },
      comparePassword: function(cand) {
        return bcrypt.compareSync(cand, this.password);
      },
      save: async function() {
        db.updateUser(this, this.id);
        return this;
      }
    };
    db.updateUser(memoryUser, memoryUser.id);
    return memoryUser;
  }
};

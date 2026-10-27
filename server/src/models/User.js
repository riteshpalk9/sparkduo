import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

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
  name: { type: String, default: 'John Doe' },
  age: { type: Number, default: 28 },
  profession: { type: String, default: 'Architectural Photographer & Visual Strategist' },
  location: { type: String, default: 'Chicago, IL' },
  photo: { type: String, default: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=400&q=80' },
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

// Safe JSON serialization (excludes password)
userSchema.methods.toJSON = function () {
  const obj = this.toObject();
  delete obj.password;
  return obj;
};

export const User = mongoose.model('User', userSchema);

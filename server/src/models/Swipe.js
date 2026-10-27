import mongoose from 'mongoose';

const swipeSchema = new mongoose.Schema({
  userId: { type: String, default: 'usr_john_doe', index: true },
  candidateId: { type: String, required: true, index: true },
  action: { type: String, enum: ['like', 'pass'], required: true },
  timestamp: { type: Date, default: Date.now }
}, {
  timestamps: true
});

export const Swipe = mongoose.model('Swipe', swipeSchema);

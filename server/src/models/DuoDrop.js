import mongoose from 'mongoose';

const duoDropSchema = new mongoose.Schema({
  id: { type: String, required: true, unique: true },
  userId: { type: String, default: 'usr_john_doe', index: true },
  candidates: [{ type: Object, required: true }],
  createdAt: { type: Date, default: Date.now },
  expiresAt: { type: Date, required: true },
  selectedCandidateId: { type: String, default: null },
  status: { type: String, enum: ['active', 'selected', 'expired'], default: 'active' }
}, {
  timestamps: true
});

duoDropSchema.index({ expiresAt: 1 });

export const DuoDrop = mongoose.model('DuoDrop', duoDropSchema);

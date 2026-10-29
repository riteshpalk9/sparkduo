import mongoose from 'mongoose';

const matchSchema = new mongoose.Schema({
  id: { type: String, required: true, index: true },
  userId: { type: String, default: 'usr_john_doe', index: true },
  candidate: { type: Object, required: true },
  candidateId: { type: String, index: true },
  matchedAt: { type: Date, default: Date.now },
  expiresAt: { type: Date, required: true },
  source: { type: String, default: 'Smart Duo Drop (N=2)' },
  status: { type: String, enum: ['active', 'scheduled', 'extended', 'expired'], default: 'active' },
  unreadCount: { type: Number, default: 0 },
  dateRankings: {
    userRankings: [{ type: String }],
    candidateTopPick: { type: String },
    hasConsensus: { type: Boolean, default: false },
    matchedActivity: { type: Object },
    submittedAt: { type: Date }
  },
  dateInvite: { type: Object }
}, {
  timestamps: true
});

matchSchema.index({ id: 1, userId: 1 }, { unique: true });
matchSchema.index({ expiresAt: 1 });

export const Match = mongoose.model('Match', matchSchema);

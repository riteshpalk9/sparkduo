import mongoose from 'mongoose';

const messageSchema = new mongoose.Schema({
  id: { type: String, required: true, unique: true },
  matchId: { type: String, required: true, index: true },
  sender: { type: String, enum: ['user', 'candidate', 'system'], required: true },
  senderId: { type: String, index: true },
  type: { type: String, enum: ['text', 'voice', 'date_invite'], default: 'text' },
  text: { type: String, default: '' },
  timestamp: { type: Date, default: Date.now },
  // Voice Note properties
  duration: { type: Number },
  waveform: [{ type: Number }],
  transcript: { type: String },
  // Date Invite properties (only set when type === 'date_invite')
  invite: {
    type: mongoose.Schema.Types.Mixed,
    default: null
  },
  // Date Activity consensus payload (for system messages)
  activity: {
    type: mongoose.Schema.Types.Mixed,
    default: null
  },
  // Reactions map: { "❤️": ["user", "candidate"] }
  reactions: {
    type: Map,
    of: [{ type: String }],
    default: () => ({})
  }
}, {
  timestamps: true
});

messageSchema.index({ matchId: 1, timestamp: 1 });

export const Message = mongoose.model('Message', messageSchema);

import mongoose from 'mongoose';

const messageSchema = new mongoose.Schema({
  id: { type: String, required: true, unique: true },
  matchId: { type: String, required: true, index: true },
  sender: { type: String, enum: ['user', 'candidate', 'system'], required: true },
  type: { type: String, enum: ['text', 'voice', 'date_invite'], default: 'text' },
  text: { type: String, default: '' },
  timestamp: { type: Date, default: Date.now },
  // Voice Note properties
  duration: { type: Number },
  waveform: [{ type: Number }],
  transcript: { type: String },
  // Date Invite properties
  invite: {
    activityTitle: { type: String },
    venueName: { type: String },
    venueAddress: { type: String },
    dateTime: { type: String },
    note: { type: String },
    status: { type: String, enum: ['pending', 'accepted', 'declined', 'confirmed'], default: 'pending' }
  },
  // Date Activity consensus payload (for system messages)
  activity: {
    id: { type: String },
    title: { type: String },
    tag: { type: String },
    icon: { type: String },
    description: { type: String }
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

import mongoose from 'mongoose';

const dateActivitySchema = new mongoose.Schema({
  id: { type: String, required: true },
  title: { type: String, required: true },
  tag: { type: String },
  icon: { type: String, default: '☕' },
  description: { type: String },
  matchNote: { type: String }
}, { _id: false });

const candidateSchema = new mongoose.Schema({
  id: { type: String, required: true, unique: true },
  name: { type: String, required: true },
  age: { type: Number, required: true },
  profession: { type: String, required: true },
  location: { type: String, required: true },
  verified: { type: Boolean, default: true },
  photo: { type: String, required: true },
  archetype: { type: String, required: true },
  tags: [{ type: String }],
  bio: { type: String },
  traits: {
    weekend: { type: String },
    conflict: { type: String },
    anchor: { type: String },
    energyVibe: { type: String },
    intentTier4: { type: String }
  },
  dateActivities: [dateActivitySchema],
  icebreakers: [{ type: String }],
  simulatedReplies: [{ type: String }]
}, {
  timestamps: true
});

export const Candidate = mongoose.model('Candidate', candidateSchema);

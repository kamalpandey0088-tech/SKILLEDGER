const mongoose = require('mongoose');

const skillSchema = new mongoose.Schema(
  {
    ownerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    title: { type: String, required: true, trim: true },
    category: { type: String, required: true, trim: true },
    description: { type: String, required: true },
    level: {
      type: String,
      enum: ['Beginner', 'Intermediate', 'Advanced'],
      default: 'Intermediate',
    },
    verificationStatus: {
      type: String,
      enum: ['self_declared', 'pending_verification', 'verified', 'rejected'],
      default: 'self_declared',
    },
    evidence: {
      summary: { type: String, default: '' },
      link: { type: String, default: '' },
      submittedAt: { type: Date, default: null },
    },
    verifiedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    coordinatorNote: { type: String, default: '' },
  },
  { timestamps: true }
);

module.exports = mongoose.models.Skill || mongoose.model('Skill', skillSchema);

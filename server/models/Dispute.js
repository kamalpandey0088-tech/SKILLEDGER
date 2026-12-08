const mongoose = require('mongoose');

const disputeSchema = new mongoose.Schema(
  {
    sessionId: { type: mongoose.Schema.Types.ObjectId, ref: 'Session', required: true },
    openedById: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    reason: { type: String, required: true },
    status: { type: String, enum: ['open', 'resolved'], default: 'open' },
    resolutionOutcome: {
      type: String,
      enum: ['award_teacher', 'refund_learner', 'split_credit', null],
      default: null,
    },
    resolutionNotes: { type: String, default: '' },
    resolvedById: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    resolvedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

module.exports = mongoose.models.Dispute || mongoose.model('Dispute', disputeSchema);

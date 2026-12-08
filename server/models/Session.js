const mongoose = require('mongoose');

const sessionSchema = new mongoose.Schema(
  {
    skillId: { type: mongoose.Schema.Types.ObjectId, ref: 'Skill', required: true },
    teacherId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    learnerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    scheduledAt: { type: Date, required: true },
    durationHours: { type: Number, required: true, min: 0.5, max: 4.0 },
    actualMinutes: { type: Number, default: null },
    creditsQuoted: { type: Number, required: true },
    creditsSettled: { type: Number, default: 0 },
    status: {
      type: String,
      enum: [
        'requested',
        'confirmed',
        'completed',
        'cancelled',
        'no_show',
        'disputed',
        'resolved',
      ],
      default: 'requested',
    },
    teacherConfirmed: { type: Boolean, default: false },
    learnerConfirmed: { type: Boolean, default: false },
    settlementId: { type: String, unique: true, sparse: true },
    settledAt: { type: Date, default: null },
    cancellationReason: { type: String, default: '' },
    cancelledBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    noShowReportedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    notes: { type: String, default: '' },
  },
  { timestamps: true }
);

module.exports = mongoose.models.Session || mongoose.model('Session', sessionSchema);

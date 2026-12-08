const mongoose = require('mongoose');

const creditLedgerSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    sessionId: { type: mongoose.Schema.Types.ObjectId, ref: 'Session', default: null },
    settlementKey: { type: String, required: true, unique: true },
    type: {
      type: String,
      enum: [
        'initial_grant',
        'earned',
        'spent',
        'cancellation_fee',
        'cancellation_refund',
        'no_show_compensation',
        'no_show_penalty',
        'dispute_adjustment',
      ],
      required: true,
    },
    amount: { type: Number, required: true },
    balanceAfter: { type: Number, required: true },
    counterpartyName: { type: String, default: 'SkillLedger System' },
    description: { type: String, required: true },
  },
  { timestamps: true }
);

module.exports =
  mongoose.models.CreditLedger || mongoose.model('CreditLedger', creditLedgerSchema);

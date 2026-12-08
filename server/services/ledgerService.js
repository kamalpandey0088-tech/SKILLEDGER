const { db } = require('../config/db');

function roundCredits(value) {
  return Math.round(Number(value) * 100) / 100;
}

/**
 * Records an immutable credit ledger entry and updates the user's balance.
 * Uses a unique settlementKey to guarantee idempotency and prevent duplicate
 * credit settlement for the same exchange.
 */
async function recordTransaction({
  userId,
  sessionId = null,
  settlementKey,
  type,
  amount,
  counterpartyName = 'SkillLedger System',
  description,
}) {
  const existing = await db.ledger.findOne({ settlementKey });
  if (existing) {
    throw new Error(`Duplicate settlement prevented for key: ${settlementKey}`);
  }

  const user = await db.users.findById(userId);
  if (!user) {
    throw new Error('User not found for ledger transaction');
  }

  const delta = roundCredits(amount);
  const nextBalance = roundCredits(Math.max(0, (user.creditBalance || 0) + delta));

  await db.users.updateById(userId, { creditBalance: nextBalance });

  return db.ledger.create({
    userId: String(userId),
    sessionId: sessionId ? String(sessionId) : null,
    settlementKey,
    type,
    amount: delta,
    balanceAfter: nextBalance,
    counterpartyName,
    description,
  });
}

async function getUserLedger(userId) {
  const entries = await db.ledger.find({ userId: String(userId) });
  return entries.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
}

module.exports = { roundCredits, recordTransaction, getUserLedger };

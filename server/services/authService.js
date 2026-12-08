const bcrypt = require('bcryptjs');
const { db } = require('../config/db');
const { signToken } = require('../middleware/authMiddleware');
const { recordTransaction } = require('./ledgerService');

function sanitizeUser(user) {
  if (!user) return null;
  const { passwordHash, ...rest } = user;
  return rest;
}

async function register({ name, email, password, bio = '', role = 'member' }) {
  const normalizedEmail = String(email).trim().toLowerCase();
  const existing = await db.users.findOne({ email: normalizedEmail });
  if (existing) {
    const err = new Error('An account with this email already exists');
    err.status = 409;
    throw err;
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const safeRole = role === 'coordinator' ? 'coordinator' : 'member';

  const user = await db.users.create({
    name: String(name).trim(),
    email: normalizedEmail,
    passwordHash,
    role: safeRole,
    bio: String(bio).trim(),
    creditBalance: 0,
    reservedCredits: 0,
  });

  await recordTransaction({
    userId: user._id,
    settlementKey: `initial_grant:${user._id}`,
    type: 'initial_grant',
    amount: 3.0,
    counterpartyName: 'SkillLedger Onboarding',
    description: 'Welcome starter time credits (3.0 hrs)',
  });

  const updated = await db.users.findById(user._id);
  const token = signToken(updated);
  return { token, user: sanitizeUser(updated) };
}

async function login({ email, password }) {
  const normalizedEmail = String(email).trim().toLowerCase();
  const user = await db.users.findOne({ email: normalizedEmail });
  if (!user) {
    const err = new Error('Invalid email or password');
    err.status = 401;
    throw err;
  }

  const valid = await bcrypt.compare(password, user.passwordHash);
  if (!valid) {
    const err = new Error('Invalid email or password');
    err.status = 401;
    throw err;
  }

  const token = signToken(user);
  return { token, user: sanitizeUser(user) };
}

async function getProfile(userId) {
  const user = await db.users.findById(userId);
  if (!user) {
    const err = new Error('User not found');
    err.status = 404;
    throw err;
  }
  return sanitizeUser(user);
}

async function updateProfile(userId, { name, bio }) {
  const updates = {};
  if (name !== undefined && String(name).trim()) updates.name = String(name).trim();
  if (bio !== undefined) updates.bio = String(bio).trim();
  const updated = await db.users.updateById(userId, updates);
  return sanitizeUser(updated);
}

module.exports = { register, login, getProfile, updateProfile, sanitizeUser };

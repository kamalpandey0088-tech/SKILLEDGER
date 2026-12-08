const crypto = require('crypto');
const { db } = require('../config/db');
const { roundCredits, recordTransaction } = require('./ledgerService');

async function enrichSessions(sessions) {
  const [users, skills, disputes] = await Promise.all([
    db.users.find({}),
    db.skills.find({}),
    db.disputes.find({}),
  ]);
  const userMap = new Map(users.map((u) => [String(u._id), u]));
  const skillMap = new Map(skills.map((s) => [String(s._id), s]));
  const disputeMap = new Map(disputes.map((d) => [String(d.sessionId), d]));

  return sessions
    .map((session) => {
      const skill = skillMap.get(String(session.skillId));
      const teacher = userMap.get(String(session.teacherId));
      const learner = userMap.get(String(session.learnerId));
      const dispute = disputeMap.get(String(session._id)) || null;
      return {
        ...session,
        skillTitle: skill ? skill.title : 'Skill',
        skillCategory: skill ? skill.category : '',
        skillVerificationStatus: skill ? skill.verificationStatus : 'self_declared',
        teacherName: teacher ? teacher.name : 'Unknown Teacher',
        learnerName: learner ? learner.name : 'Unknown Learner',
        dispute,
      };
    })
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
}

async function listMySessions(userId) {
  const sessions = await db.sessions.find({
    $or: [{ teacherId: String(userId) }, { learnerId: String(userId) }],
  });
  return enrichSessions(sessions);
}

async function bookSession(learnerId, { skillId, scheduledAt, durationHours, notes = '' }) {
  const skill = await db.skills.findById(skillId);
  if (!skill) {
    const err = new Error('Skill not found');
    err.status = 404;
    throw err;
  }
  if (String(skill.ownerId) === String(learnerId)) {
    const err = new Error('You cannot book your own skill');
    err.status = 400;
    throw err;
  }

  const duration = Number(durationHours);
  if (!Number.isFinite(duration) || duration < 0.5 || duration > 4.0 || (duration * 2) % 1 !== 0) {
    const err = new Error('Duration must be between 0.5 and 4.0 hours in 0.5-hour increments');
    err.status = 400;
    throw err;
  }

  const creditsQuoted = roundCredits(duration); // 1 completed hour = 1 credit
  const learner = await db.users.findById(learnerId);
  const available = roundCredits((learner.creditBalance || 0) - (learner.reservedCredits || 0));
  if (available < creditsQuoted) {
    const err = new Error(
      `Insufficient available credits. Needed ${creditsQuoted}, available ${available}.`
    );
    err.status = 400;
    throw err;
  }

  await db.users.updateById(learnerId, {
    reservedCredits: roundCredits((learner.reservedCredits || 0) + creditsQuoted),
  });

  const session = await db.sessions.create({
    skillId: String(skill._id),
    teacherId: String(skill.ownerId),
    learnerId: String(learnerId),
    scheduledAt: scheduledAt ? new Date(scheduledAt).toISOString() : new Date(Date.now() + 86400000).toISOString(),
    durationHours: duration,
    actualMinutes: null,
    creditsQuoted,
    creditsSettled: 0,
    status: 'requested',
    teacherConfirmed: false,
    learnerConfirmed: false,
    settlementId: null,
    settledAt: null,
    cancellationReason: '',
    cancelledBy: null,
    noShowReportedBy: null,
    notes: String(notes).trim(),
  });

  const [enriched] = await enrichSessions([session]);
  return enriched;
}

async function confirmBooking(teacherId, sessionId) {
  const session = await db.sessions.findById(sessionId);
  if (!session) {
    const err = new Error('Session not found');
    err.status = 404;
    throw err;
  }
  if (String(session.teacherId) !== String(teacherId)) {
    const err = new Error('Only the skill sharer can confirm this booking');
    err.status = 403;
    throw err;
  }
  if (session.status !== 'requested') {
    const err = new Error(`Cannot confirm session in '${session.status}' state`);
    err.status = 400;
    throw err;
  }

  const updated = await db.sessions.updateById(sessionId, { status: 'confirmed' });
  const [enriched] = await enrichSessions([updated]);
  return enriched;
}

async function releaseReservation(learnerId, amountToRelease) {
  const learner = await db.users.findById(learnerId);
  if (!learner) return;
  const nextReserved = roundCredits(Math.max(0, (learner.reservedCredits || 0) - amountToRelease));
  await db.users.updateById(learnerId, { reservedCredits: nextReserved });
}

async function confirmCompletion(userId, sessionId, { actualMinutes } = {}) {
  const session = await db.sessions.findById(sessionId);
  if (!session) {
    const err = new Error('Session not found');
    err.status = 404;
    throw err;
  }
  if (session.status !== 'confirmed') {
    const err = new Error('Only confirmed sessions can be marked complete');
    err.status = 400;
    throw err;
  }
  if (session.settlementId) {
    const err = new Error('Session credits have already been settled (duplicate settlement prevented)');
    err.status = 409;
    throw err;
  }

  const isTeacher = String(session.teacherId) === String(userId);
  const isLearner = String(session.learnerId) === String(userId);
  if (!isTeacher && !isLearner) {
    const err = new Error('Not authorized for this session');
    err.status = 403;
    throw err;
  }

  const updates = {};
  if (isTeacher) updates.teacherConfirmed = true;
  if (isLearner) updates.learnerConfirmed = true;

  // Allow partial-hour adjustment in 15-min / 30-min increments, capped at quoted duration
  if (actualMinutes !== undefined && actualMinutes !== null && actualMinutes !== '') {
    const mins = Number(actualMinutes);
    if (!Number.isFinite(mins) || mins < 15 || mins > session.durationHours * 60) {
      const err = new Error(
        `Actual minutes must be between 15 and ${session.durationHours * 60} minutes`
      );
      err.status = 400;
      throw err;
    }
    updates.actualMinutes = mins;
  }

  let updated = await db.sessions.updateById(sessionId, updates);

  // Settle only when BOTH parties confirm completion
  if (updated.teacherConfirmed && updated.learnerConfirmed) {
    const effectiveMinutes = updated.actualMinutes || updated.durationHours * 60;
    const creditsToSettle = roundCredits(Math.min(updated.creditsQuoted, effectiveMinutes / 60));
    const settlementId = `STL-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;

    const teacher = await db.users.findById(updated.teacherId);
    const learner = await db.users.findById(updated.learnerId);
    const skill = await db.skills.findById(updated.skillId);
    const skillTitle = skill ? skill.title : 'Skill Session';

    await releaseReservation(updated.learnerId, updated.creditsQuoted);

    await recordTransaction({
      userId: updated.learnerId,
      sessionId: updated._id,
      settlementKey: `settle:${updated._id}:learner`,
      type: 'spent',
      amount: -creditsToSettle,
      counterpartyName: teacher ? teacher.name : 'Skill Sharer',
      description: `Completed learning "${skillTitle}" (${effectiveMinutes} min)`,
    });

    await recordTransaction({
      userId: updated.teacherId,
      sessionId: updated._id,
      settlementKey: `settle:${updated._id}:teacher`,
      type: 'earned',
      amount: creditsToSettle,
      counterpartyName: learner ? learner.name : 'Learner',
      description: `Taught "${skillTitle}" (${effectiveMinutes} min)`,
    });

    updated = await db.sessions.updateById(sessionId, {
      status: 'completed',
      creditsSettled: creditsToSettle,
      settlementId,
      settledAt: new Date().toISOString(),
    });
  }

  const [enriched] = await enrichSessions([updated]);
  return enriched;
}

async function cancelSession(userId, sessionId, { reason = '' } = {}) {
  const session = await db.sessions.findById(sessionId);
  if (!session) {
    const err = new Error('Session not found');
    err.status = 404;
    throw err;
  }
  if (!['requested', 'confirmed'].includes(session.status)) {
    const err = new Error(`Cannot cancel a session in '${session.status}' state`);
    err.status = 400;
    throw err;
  }
  const isTeacher = String(session.teacherId) === String(userId);
  const isLearner = String(session.learnerId) === String(userId);
  if (!isTeacher && !isLearner) {
    const err = new Error('Not authorized to cancel this session');
    err.status = 403;
    throw err;
  }

  await releaseReservation(session.learnerId, session.creditsQuoted);

  const hoursUntilStart = (new Date(session.scheduledAt).getTime() - Date.now()) / 3600000;
  const isLate = session.status === 'confirmed' && hoursUntilStart < 24;

  let settledFee = 0;
  let settlementId = null;

  if (isLate && isLearner) {
    // Late cancellation rule (<24h by learner): 50% fee (min 0.5 credit, max quoted)
    settledFee = roundCredits(Math.min(session.creditsQuoted, Math.max(0.5, session.creditsQuoted * 0.5)));
    settlementId = `CAN-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;

    const teacher = await db.users.findById(session.teacherId);
    const learner = await db.users.findById(session.learnerId);

    await recordTransaction({
      userId: session.learnerId,
      sessionId: session._id,
      settlementKey: `cancel:${session._id}:learner`,
      type: 'cancellation_fee',
      amount: -settledFee,
      counterpartyName: teacher ? teacher.name : 'Skill Sharer',
      description: `Late cancellation fee (<24h notice)`,
    });

    await recordTransaction({
      userId: session.teacherId,
      sessionId: session._id,
      settlementKey: `cancel:${session._id}:teacher`,
      type: 'cancellation_refund',
      amount: settledFee,
      counterpartyName: learner ? learner.name : 'Learner',
      description: `Late cancellation compensation (<24h notice)`,
    });
  }

  const updated = await db.sessions.updateById(sessionId, {
    status: 'cancelled',
    cancellationReason: String(reason).trim() || (isLate ? 'Late cancellation (<24h)' : 'Cancelled in advance'),
    cancelledBy: String(userId),
    creditsSettled: settledFee,
    settlementId,
    settledAt: settlementId ? new Date().toISOString() : null,
  });

  const [enriched] = await enrichSessions([updated]);
  return enriched;
}

async function reportNoShow(userId, sessionId, { reason = '' } = {}) {
  const session = await db.sessions.findById(sessionId);
  if (!session) {
    const err = new Error('Session not found');
    err.status = 404;
    throw err;
  }
  if (session.status !== 'confirmed') {
    const err = new Error('No-show can only be reported on confirmed sessions');
    err.status = 400;
    throw err;
  }
  if (session.settlementId) {
    const err = new Error('Session already settled');
    err.status = 409;
    throw err;
  }

  const isTeacher = String(session.teacherId) === String(userId);
  const isLearner = String(session.learnerId) === String(userId);
  if (!isTeacher && !isLearner) {
    const err = new Error('Not authorized');
    err.status = 403;
    throw err;
  }

  await releaseReservation(session.learnerId, session.creditsQuoted);

  let settled = 0;
  const settlementId = `NSH-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;

  if (isTeacher) {
    // Learner was a no-show: 0.5 credit compensation to teacher
    settled = roundCredits(Math.min(0.5, session.creditsQuoted));
    const teacher = await db.users.findById(session.teacherId);
    const learner = await db.users.findById(session.learnerId);

    await recordTransaction({
      userId: session.learnerId,
      sessionId: session._id,
      settlementKey: `noshow:${session._id}:learner`,
      type: 'no_show_penalty',
      amount: -settled,
      counterpartyName: teacher ? teacher.name : 'Skill Sharer',
      description: 'No-show penalty (reported by skill sharer)',
    });

    await recordTransaction({
      userId: session.teacherId,
      sessionId: session._id,
      settlementKey: `noshow:${session._id}:teacher`,
      type: 'no_show_compensation',
      amount: settled,
      counterpartyName: learner ? learner.name : 'Learner',
      description: 'No-show compensation',
    });
  }

  const updated = await db.sessions.updateById(sessionId, {
    status: 'no_show',
    noShowReportedBy: String(userId),
    notes: reason ? `${session.notes ? session.notes + ' | ' : ''}No-show: ${reason}` : session.notes,
    creditsSettled: settled,
    settlementId,
    settledAt: new Date().toISOString(),
  });

  const [enriched] = await enrichSessions([updated]);
  return enriched;
}

async function openDispute(userId, sessionId, { reason }) {
  const session = await db.sessions.findById(sessionId);
  if (!session) {
    const err = new Error('Session not found');
    err.status = 404;
    throw err;
  }
  const isParticipant =
    String(session.teacherId) === String(userId) ||
    String(session.learnerId) === String(userId);
  if (!isParticipant) {
    const err = new Error('Only session participants can open a dispute');
    err.status = 403;
    throw err;
  }
  if (!reason || !String(reason).trim()) {
    const err = new Error('Dispute reason is required');
    err.status = 400;
    throw err;
  }

  const existing = await db.disputes.findOne({ sessionId: String(sessionId) });
  if (existing) {
    const err = new Error('A dispute already exists for this session');
    err.status = 409;
    throw err;
  }

  await db.disputes.create({
    sessionId: String(sessionId),
    openedById: String(userId),
    reason: String(reason).trim(),
    status: 'open',
    resolutionOutcome: null,
    resolutionNotes: '',
    resolvedById: null,
    resolvedAt: null,
  });

  const updated = await db.sessions.updateById(sessionId, { status: 'disputed' });
  const [enriched] = await enrichSessions([updated]);
  return enriched;
}

module.exports = {
  listMySessions,
  bookSession,
  confirmBooking,
  confirmCompletion,
  cancelSession,
  reportNoShow,
  openDispute,
  releaseReservation,
  enrichSessions,
};

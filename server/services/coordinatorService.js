const crypto = require('crypto');
const { db } = require('../config/db');
const { roundCredits, recordTransaction } = require('./ledgerService');
const { enrichSkills } = require('./skillService');
const { releaseReservation } = require('./sessionService');

async function getPendingVerifications() {
  const skills = await db.skills.find({ verificationStatus: 'pending_verification' });
  return enrichSkills(skills);
}

async function reviewSkillVerification(coordinatorId, skillId, { decision, note = '' }) {
  const skill = await db.skills.findById(skillId);
  if (!skill) {
    const err = new Error('Skill not found');
    err.status = 404;
    throw err;
  }
  if (!['verified', 'rejected'].includes(decision)) {
    const err = new Error("Decision must be 'verified' or 'rejected'");
    err.status = 400;
    throw err;
  }

  const updated = await db.skills.updateById(skillId, {
    verificationStatus: decision,
    verifiedBy: String(coordinatorId),
    coordinatorNote: String(note).trim(),
  });

  const [enriched] = await enrichSkills([updated]);
  return enriched;
}

async function getDisputes() {
  const [disputes, sessions, users, skills] = await Promise.all([
    db.disputes.find({}),
    db.sessions.find({}),
    db.users.find({}),
    db.skills.find({}),
  ]);

  const sessionMap = new Map(sessions.map((s) => [String(s._id), s]));
  const userMap = new Map(users.map((u) => [String(u._id), u]));
  const skillMap = new Map(skills.map((sk) => [String(sk._id), sk]));

  return disputes
    .map((d) => {
      const session = sessionMap.get(String(d.sessionId));
      const skill = session ? skillMap.get(String(session.skillId)) : null;
      const teacher = session ? userMap.get(String(session.teacherId)) : null;
      const learner = session ? userMap.get(String(session.learnerId)) : null;
      const opener = userMap.get(String(d.openedById));
      const resolver = d.resolvedById ? userMap.get(String(d.resolvedById)) : null;
      return {
        ...d,
        session,
        skillTitle: skill ? skill.title : 'Skill Session',
        teacherName: teacher ? teacher.name : 'Teacher',
        learnerName: learner ? learner.name : 'Learner',
        openedByName: opener ? opener.name : 'Member',
        resolvedByName: resolver ? resolver.name : null,
      };
    })
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
}

async function resolveDispute(coordinatorId, disputeId, { outcome, notes = '' }) {
  const dispute = await db.disputes.findById(disputeId);
  if (!dispute) {
    const err = new Error('Dispute not found');
    err.status = 404;
    throw err;
  }
  if (dispute.status === 'resolved') {
    const err = new Error('Dispute has already been resolved');
    err.status = 409;
    throw err;
  }
  if (!['award_teacher', 'refund_learner', 'split_credit'].includes(outcome)) {
    const err = new Error("Outcome must be 'award_teacher', 'refund_learner', or 'split_credit'");
    err.status = 400;
    throw err;
  }

  const session = await db.sessions.findById(dispute.sessionId);
  if (!session) {
    const err = new Error('Associated session not found');
    err.status = 404;
    throw err;
  }

  const teacher = await db.users.findById(session.teacherId);
  const learner = await db.users.findById(session.learnerId);

  // Release any remaining reservation
  await releaseReservation(session.learnerId, session.creditsQuoted);

  // Calculate net adjustment relative to what was already settled
  const alreadySettled = session.creditsSettled || 0;
  let targetTeacherAward = 0;

  if (outcome === 'award_teacher') {
    targetTeacherAward = session.creditsQuoted;
  } else if (outcome === 'split_credit') {
    targetTeacherAward = roundCredits(session.creditsQuoted * 0.5);
  } else {
    targetTeacherAward = 0; // refund_learner
  }

  const delta = roundCredits(targetTeacherAward - alreadySettled);

  if (delta !== 0) {
    await recordTransaction({
      userId: session.teacherId,
      sessionId: session._id,
      settlementKey: `dispute:${session._id}:teacher:${dispute._id}`,
      type: 'dispute_adjustment',
      amount: delta,
      counterpartyName: learner ? learner.name : 'Learner',
      description: `Dispute resolved (${outcome.replace('_', ' ')})`,
    });

    await recordTransaction({
      userId: session.learnerId,
      sessionId: session._id,
      settlementKey: `dispute:${session._id}:learner:${dispute._id}`,
      type: 'dispute_adjustment',
      amount: -delta,
      counterpartyName: teacher ? teacher.name : 'Skill Sharer',
      description: `Dispute resolved (${outcome.replace('_', ' ')})`,
    });
  }

  const settlementId = session.settlementId || `DSP-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;

  await db.sessions.updateById(session._id, {
    status: 'resolved',
    creditsSettled: targetTeacherAward,
    settlementId,
    settledAt: new Date().toISOString(),
  });

  const updatedDispute = await db.disputes.updateById(disputeId, {
    status: 'resolved',
    resolutionOutcome: outcome,
    resolutionNotes: String(notes).trim(),
    resolvedById: String(coordinatorId),
    resolvedAt: new Date().toISOString(),
  });

  return updatedDispute;
}

module.exports = {
  getPendingVerifications,
  reviewSkillVerification,
  getDisputes,
  resolveDispute,
};

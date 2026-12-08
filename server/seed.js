const bcrypt = require('bcryptjs');
const { db } = require('./config/db');
const { recordTransaction } = require('./services/ledgerService');

async function seedIfEmpty() {
  const existingUsers = await db.users.count();
  if (existingUsers > 0) return;

  const passwordHash = await bcrypt.hash('skillledger123', 10);

  const saumy = await db.users.create({
    name: 'Saumy Mishra',
    email: 'saumy@skillledger.dev',
    passwordHash,
    role: 'member',
    bio: 'Backend & API architect. Enjoys teaching Express.js, MongoDB modeling, and JWT authentication.',
    creditBalance: 0,
    reservedCredits: 0,
  });

  const adrika = await db.users.create({
    name: 'Adrika Srivastava',
    email: 'adrika@skillledger.dev',
    passwordHash,
    role: 'member',
    bio: 'Frontend developer specializing in responsive React interfaces and Tailwind CSS design systems.',
    creditBalance: 0,
    reservedCredits: 0,
  });

  const muskan = await db.users.create({
    name: 'Muskan Sarathe',
    email: 'muskan@skillledger.dev',
    passwordHash,
    role: 'coordinator',
    bio: 'Platform Coordinator & QA Lead. Oversees skill verification evidence, credit rules, and dispute resolution.',
    creditBalance: 0,
    reservedCredits: 0,
  });

  // Starter grants
  for (const user of [saumy, adrika, muskan]) {
    await recordTransaction({
      userId: user._id,
      settlementKey: `initial_grant:${user._id}`,
      type: 'initial_grant',
      amount: 3.0,
      counterpartyName: 'SkillLedger Onboarding',
      description: 'Welcome starter time credits (3.0 hrs)',
    });
  }

  // Skills (mix of verified, pending_verification, and self_declared)
  const nodeSkill = await db.skills.create({
    ownerId: String(saumy._id),
    title: 'Node.js & Express MVC Architecture',
    category: 'Backend',
    description:
      'Learn how to structure Express APIs with a clean MVC + Service Layer, Mongoose schemas, and JWT/bcrypt auth.',
    level: 'Advanced',
    verificationStatus: 'verified',
    evidence: {
      summary: 'Production REST API repository & architecture walkthrough',
      link: 'https://github.com/skillledger/express-mvc-reference',
      submittedAt: new Date(Date.now() - 5 * 86400000).toISOString(),
    },
    verifiedBy: String(muskan._id),
    coordinatorNote: 'Verified: clean service-layer separation and auth implementation reviewed.',
  });

  const reactSkill = await db.skills.create({
    ownerId: String(adrika._id),
    title: 'Responsive React + Tailwind UI',
    category: 'Frontend',
    description:
      'Build accessible, responsive React screens using modern CSS, semantic HTML, and Tailwind CSS utilities.',
    level: 'Advanced',
    verificationStatus: 'verified',
    evidence: {
      summary: 'Component library & WCAG accessibility audit report',
      link: 'https://github.com/skillledger/react-ui-kit',
      submittedAt: new Date(Date.now() - 4 * 86400000).toISOString(),
    },
    verifiedBy: String(muskan._id),
    coordinatorNote: 'Verified: responsive breakpoints and keyboard navigation confirmed.',
  });

  await db.skills.create({
    ownerId: String(saumy._id),
    title: 'MongoDB Schema Design & Indexing',
    category: 'Database',
    description:
      'Data modeling patterns, Mongoose validation, and preventing duplicate settlements with unique indexes.',
    level: 'Intermediate',
    verificationStatus: 'pending_verification',
    evidence: {
      summary: 'Schema design spec + unique-index idempotency benchmark',
      link: 'https://gist.github.com/skillledger/mongo-ledger-spec',
      submittedAt: new Date(Date.now() - 86400000).toISOString(),
    },
    verifiedBy: null,
    coordinatorNote: '',
  });

  await db.skills.create({
    ownerId: String(adrika._id),
    title: 'Technical Wireframing & Prototyping',
    category: 'Design',
    description:
      'Rapidly translate project requirements into clean user flows and interactive prototypes.',
    level: 'Intermediate',
    verificationStatus: 'self_declared',
    evidence: { summary: '', link: '', submittedAt: null },
    verifiedBy: null,
    coordinatorNote: '',
  });

  // One completed session (1.5 hrs = 1.5 credits)
  const completedSession = await db.sessions.create({
    skillId: String(nodeSkill._id),
    teacherId: String(saumy._id),
    learnerId: String(adrika._id),
    scheduledAt: new Date(Date.now() - 2 * 86400000).toISOString(),
    durationHours: 1.5,
    actualMinutes: 90,
    creditsQuoted: 1.5,
    creditsSettled: 1.5,
    status: 'completed',
    teacherConfirmed: true,
    learnerConfirmed: true,
    settlementId: 'STL-DEMO01',
    settledAt: new Date(Date.now() - 2 * 86400000).toISOString(),
    cancellationReason: '',
    cancelledBy: null,
    noShowReportedBy: null,
    notes: 'Covered Express routes, controllers, and service-layer separation.',
  });

  await recordTransaction({
    userId: adrika._id,
    sessionId: completedSession._id,
    settlementKey: `settle:${completedSession._id}:learner`,
    type: 'spent',
    amount: -1.5,
    counterpartyName: saumy.name,
    description: 'Completed learning "Node.js & Express MVC Architecture" (90 min)',
  });

  await recordTransaction({
    userId: saumy._id,
    sessionId: completedSession._id,
    settlementKey: `settle:${completedSession._id}:teacher`,
    type: 'earned',
    amount: 1.5,
    counterpartyName: adrika.name,
    description: 'Taught "Node.js & Express MVC Architecture" (90 min)',
  });

  // One confirmed upcoming session (with 1.0 credit reserved for Saumy)
  await db.sessions.create({
    skillId: String(reactSkill._id),
    teacherId: String(adrika._id),
    learnerId: String(saumy._id),
    scheduledAt: new Date(Date.now() + 2 * 86400000).toISOString(),
    durationHours: 1.0,
    actualMinutes: null,
    creditsQuoted: 1.0,
    creditsSettled: 0,
    status: 'confirmed',
    teacherConfirmed: false,
    learnerConfirmed: false,
    settlementId: null,
    settledAt: null,
    cancellationReason: '',
    cancelledBy: null,
    noShowReportedBy: null,
    notes: 'Focus on responsive tables and native <dialog> modals.',
  });

  await db.users.updateById(saumy._id, { reservedCredits: 1.0 });

  console.log('Seeded SkillLedger demo data (Saumy, Adrika, Muskan)');
}

module.exports = { seedIfEmpty };

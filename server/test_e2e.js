const assert = require('assert');
const fs = require('fs');
const path = require('path');
const { connectDB } = require('./config/db');
const { seedIfEmpty } = require('./seed');
const app = require('./app');

const STORE_FILE = path.join(__dirname, 'data', 'store.json');

async function run() {
  // Back up existing store.json if present so tests stay isolated
  const hadStore = fs.existsSync(STORE_FILE);
  const backup = hadStore ? fs.readFileSync(STORE_FILE, 'utf-8') : null;
  if (hadStore) fs.unlinkSync(STORE_FILE);

  await connectDB();
  await seedIfEmpty();

  const server = await new Promise((resolve) => {
    const s = app.listen(0, '127.0.0.1', () => resolve(s));
  });

  const port = server.address().port;
  const api = async (endpoint, method = 'GET', body, token) => {
    const res = await fetch(`http://127.0.0.1:${port}/api${endpoint}`, {
      method,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
    const data = await res.json();
    return { status: res.status, data };
  };

  try {
    // 1. Health check
    const health = await api('/health');
    assert.strictEqual(health.status, 200);

    // 2. Register new user (+3.0 starter credits)
    const reg = await api('/auth/register', 'POST', {
      name: 'Test Learner',
      email: 'testlearner@skillledger.dev',
      password: 'password123',
      bio: 'Eager to learn backend APIs',
    });
    assert.strictEqual(reg.status, 201);
    assert.strictEqual(reg.data.user.creditBalance, 3.0);

    // 3. Login demo accounts
    const adrika = await api('/auth/login', 'POST', {
      email: 'adrika@skillledger.dev',
      password: 'skillledger123',
    });
    const saumy = await api('/auth/login', 'POST', {
      email: 'saumy@skillledger.dev',
      password: 'skillledger123',
    });
    const muskan = await api('/auth/login', 'POST', {
      email: 'muskan@skillledger.dev',
      password: 'skillledger123',
    });
    assert.strictEqual(adrika.status, 200);
    assert.strictEqual(saumy.status, 200);
    assert.strictEqual(muskan.status, 200);

    // 4. Create skill (starts self_declared) -> submit evidence -> coordinator verifies
    const createdSkill = await api(
      '/skills',
      'POST',
      {
        title: 'JWT Security Hardening',
        category: 'Backend',
        level: 'Intermediate',
        description: 'Token expiration, bcrypt salt rounds, and role guards.',
      },
      saumy.data.token
    );
    assert.strictEqual(createdSkill.status, 201);
    assert.strictEqual(createdSkill.data.skill.verificationStatus, 'self_declared');

    const submitted = await api(
      `/skills/${createdSkill.data.skill._id}/verify`,
      'POST',
      { summary: 'OWASP auth checklist + repo', link: 'https://github.com/example/jwt' },
      saumy.data.token
    );
    assert.strictEqual(submitted.status, 200);
    assert.strictEqual(submitted.data.skill.verificationStatus, 'pending_verification');

    const reviewed = await api(
      `/coordinator/verifications/${createdSkill.data.skill._id}/review`,
      'POST',
      { decision: 'verified', note: 'Evidence verified' },
      muskan.data.token
    );
    assert.strictEqual(reviewed.status, 200);
    assert.strictEqual(reviewed.data.skill.verificationStatus, 'verified');

    // 5. Book 1.5h session -> confirm -> dual partial-hour completion (60 min = 1.0 credit)
    const futureDate = new Date(Date.now() + 72 * 3600 * 1000).toISOString();
    const booked = await api(
      '/sessions',
      'POST',
      {
        skillId: createdSkill.data.skill._id,
        durationHours: 1.5,
        scheduledAt: futureDate,
        notes: 'Focus on bcrypt & JWT',
      },
      reg.data.token
    );
    assert.strictEqual(booked.status, 201);
    assert.strictEqual(booked.data.session.creditsQuoted, 1.5);

    const confirmed = await api(
      `/sessions/${booked.data.session._id}/confirm`,
      'POST',
      {},
      saumy.data.token
    );
    assert.strictEqual(confirmed.status, 200);
    assert.strictEqual(confirmed.data.session.status, 'confirmed');

    const teacherDone = await api(
      `/sessions/${booked.data.session._id}/complete`,
      'POST',
      { actualMinutes: 60 },
      saumy.data.token
    );
    assert.strictEqual(teacherDone.status, 200);
    assert.strictEqual(teacherDone.data.session.status, 'confirmed'); // waiting on learner

    const learnerDone = await api(
      `/sessions/${booked.data.session._id}/complete`,
      'POST',
      { actualMinutes: 60 },
      reg.data.token
    );
    assert.strictEqual(learnerDone.status, 200);
    assert.strictEqual(learnerDone.data.session.status, 'completed');
    assert.strictEqual(learnerDone.data.session.creditsSettled, 1.0);
    assert.ok(learnerDone.data.session.settlementId);

    // 6. Duplicate settlement guard
    const dupComplete = await api(
      `/sessions/${booked.data.session._id}/complete`,
      'POST',
      { actualMinutes: 60 },
      reg.data.token
    );
    assert.ok([400, 409].includes(dupComplete.status));

    // 7. Dispute flow: book -> confirm -> open dispute -> coordinator resolves split_credit
    const booked2 = await api(
      '/sessions',
      'POST',
      {
        skillId: createdSkill.data.skill._id,
        durationHours: 1.0,
        scheduledAt: futureDate,
      },
      reg.data.token
    );
    await api(`/sessions/${booked2.data.session._id}/confirm`, 'POST', {}, saumy.data.token);
    const disputed = await api(
      `/sessions/${booked2.data.session._id}/dispute`,
      'POST',
      { reason: 'Session ended early due to connection drop' },
      reg.data.token
    );
    assert.strictEqual(disputed.status, 201);
    assert.strictEqual(disputed.data.session.status, 'disputed');

    const disputesList = await api('/coordinator/disputes', 'GET', undefined, muskan.data.token);
    const targetDispute = disputesList.data.disputes.find(
      (d) => String(d.sessionId) === String(booked2.data.session._id)
    );
    assert.ok(targetDispute);

    const resolved = await api(
      `/coordinator/disputes/${targetDispute._id}/resolve`,
      'POST',
      { outcome: 'split_credit', notes: 'Fair 50/50 split for partial session' },
      muskan.data.token
    );
    assert.strictEqual(resolved.status, 200);
    assert.strictEqual(resolved.data.dispute.status, 'resolved');

    console.log('ALL E2E HTTP TESTS PASSED');
  } finally {
    server.close();
    if (backup !== null) {
      fs.writeFileSync(STORE_FILE, backup);
    } else if (fs.existsSync(STORE_FILE)) {
      fs.unlinkSync(STORE_FILE);
    }
  }
}

run().catch((err) => {
  console.error('E2E TEST FAILED:', err);
  process.exit(1);
});

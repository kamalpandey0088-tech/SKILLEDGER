const { db } = require('../config/db');

async function enrichSkills(skills) {
  const users = await db.users.find({});
  const userMap = new Map(users.map((u) => [String(u._id), u]));
  return skills.map((s) => {
    const owner = userMap.get(String(s.ownerId));
    const verifier = s.verifiedBy ? userMap.get(String(s.verifiedBy)) : null;
    return {
      ...s,
      ownerName: owner ? owner.name : 'Unknown Member',
      ownerBio: owner ? owner.bio : '',
      verifiedByName: verifier ? verifier.name : null,
    };
  });
}

async function listSkills({ category, verificationStatus, search } = {}) {
  let skills = await db.skills.find({});
  if (category && category !== 'all') {
    skills = skills.filter((s) => s.category.toLowerCase() === category.toLowerCase());
  }
  if (verificationStatus && verificationStatus !== 'all') {
    skills = skills.filter((s) => s.verificationStatus === verificationStatus);
  }
  if (search) {
    const q = search.toLowerCase();
    skills = skills.filter(
      (s) =>
        s.title.toLowerCase().includes(q) ||
        s.description.toLowerCase().includes(q) ||
        s.category.toLowerCase().includes(q)
    );
  }
  const enriched = await enrichSkills(skills);
  return enriched.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
}

async function listMySkills(userId) {
  const skills = await db.skills.find({ ownerId: String(userId) });
  return enrichSkills(skills);
}

async function createSkill(userId, { title, category, description, level }) {
  if (!title || !category || !description) {
    const err = new Error('Title, category, and description are required');
    err.status = 400;
    throw err;
  }

  return db.skills.create({
    ownerId: String(userId),
    title: String(title).trim(),
    category: String(category).trim(),
    description: String(description).trim(),
    level: ['Beginner', 'Intermediate', 'Advanced'].includes(level) ? level : 'Intermediate',
    verificationStatus: 'self_declared',
    evidence: { summary: '', link: '', submittedAt: null },
    verifiedBy: null,
    coordinatorNote: '',
  });
}

async function submitVerification(userId, skillId, { summary, link }) {
  const skill = await db.skills.findById(skillId);
  if (!skill) {
    const err = new Error('Skill not found');
    err.status = 404;
    throw err;
  }
  if (String(skill.ownerId) !== String(userId)) {
    const err = new Error('You can only submit evidence for your own skills');
    err.status = 403;
    throw err;
  }
  if (!summary || !String(summary).trim()) {
    const err = new Error('Acceptable verification evidence summary is required');
    err.status = 400;
    throw err;
  }

  return db.skills.updateById(skillId, {
    verificationStatus: 'pending_verification',
    evidence: {
      summary: String(summary).trim(),
      link: link ? String(link).trim() : '',
      submittedAt: new Date().toISOString(),
    },
    coordinatorNote: '',
  });
}

module.exports = { listSkills, listMySkills, createSkill, submitVerification, enrichSkills };

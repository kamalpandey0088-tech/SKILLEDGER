const coordinatorService = require('../services/coordinatorService');

async function pendingVerifications(req, res, next) {
  try {
    const skills = await coordinatorService.getPendingVerifications();
    res.json({ skills });
  } catch (err) {
    next(err);
  }
}

async function reviewSkill(req, res, next) {
  try {
    const skill = await coordinatorService.reviewSkillVerification(
      req.user.id,
      req.params.id,
      req.body
    );
    res.json({ skill });
  } catch (err) {
    next(err);
  }
}

async function listDisputes(req, res, next) {
  try {
    const disputes = await coordinatorService.getDisputes();
    res.json({ disputes });
  } catch (err) {
    next(err);
  }
}

async function resolveDispute(req, res, next) {
  try {
    const dispute = await coordinatorService.resolveDispute(
      req.user.id,
      req.params.id,
      req.body
    );
    res.json({ dispute });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  pendingVerifications,
  reviewSkill,
  listDisputes,
  resolveDispute,
};

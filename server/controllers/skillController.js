const skillService = require('../services/skillService');

async function list(req, res, next) {
  try {
    const skills = await skillService.listSkills(req.query);
    res.json({ skills });
  } catch (err) {
    next(err);
  }
}

async function listMine(req, res, next) {
  try {
    const skills = await skillService.listMySkills(req.user.id);
    res.json({ skills });
  } catch (err) {
    next(err);
  }
}

async function create(req, res, next) {
  try {
    const skill = await skillService.createSkill(req.user.id, req.body);
    res.status(201).json({ skill });
  } catch (err) {
    next(err);
  }
}

async function submitVerification(req, res, next) {
  try {
    const skill = await skillService.submitVerification(req.user.id, req.params.id, req.body);
    res.json({ skill });
  } catch (err) {
    next(err);
  }
}

module.exports = { list, listMine, create, submitVerification };

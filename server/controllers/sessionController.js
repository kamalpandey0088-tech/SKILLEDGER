const sessionService = require('../services/sessionService');

async function listMine(req, res, next) {
  try {
    const sessions = await sessionService.listMySessions(req.user.id);
    res.json({ sessions });
  } catch (err) {
    next(err);
  }
}

async function book(req, res, next) {
  try {
    const session = await sessionService.bookSession(req.user.id, req.body);
    res.status(201).json({ session });
  } catch (err) {
    next(err);
  }
}

async function confirmBooking(req, res, next) {
  try {
    const session = await sessionService.confirmBooking(req.user.id, req.params.id);
    res.json({ session });
  } catch (err) {
    next(err);
  }
}

async function confirmCompletion(req, res, next) {
  try {
    const session = await sessionService.confirmCompletion(req.user.id, req.params.id, req.body);
    res.json({ session });
  } catch (err) {
    next(err);
  }
}

async function cancel(req, res, next) {
  try {
    const session = await sessionService.cancelSession(req.user.id, req.params.id, req.body);
    res.json({ session });
  } catch (err) {
    next(err);
  }
}

async function reportNoShow(req, res, next) {
  try {
    const session = await sessionService.reportNoShow(req.user.id, req.params.id, req.body);
    res.json({ session });
  } catch (err) {
    next(err);
  }
}

async function openDispute(req, res, next) {
  try {
    const session = await sessionService.openDispute(req.user.id, req.params.id, req.body);
    res.status(201).json({ session });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  listMine,
  book,
  confirmBooking,
  confirmCompletion,
  cancel,
  reportNoShow,
  openDispute,
};

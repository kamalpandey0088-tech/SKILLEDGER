const ledgerService = require('../services/ledgerService');

async function getMyLedger(req, res, next) {
  try {
    const entries = await ledgerService.getUserLedger(req.user.id);
    res.json({ entries });
  } catch (err) {
    next(err);
  }
}

module.exports = { getMyLedger };

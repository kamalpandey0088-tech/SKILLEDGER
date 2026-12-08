const express = require('express');
const ledgerController = require('../controllers/ledgerController');
const { authenticate } = require('../middleware/authMiddleware');

const router = express.Router();

router.get('/mine', authenticate, ledgerController.getMyLedger);

module.exports = router;

const express = require('express');
const coordinatorController = require('../controllers/coordinatorController');
const { authenticate, requireCoordinator } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(authenticate, requireCoordinator);
router.get('/verifications', coordinatorController.pendingVerifications);
router.post('/verifications/:id/review', coordinatorController.reviewSkill);
router.get('/disputes', coordinatorController.listDisputes);
router.post('/disputes/:id/resolve', coordinatorController.resolveDispute);

module.exports = router;

const express = require('express');
const sessionController = require('../controllers/sessionController');
const { authenticate } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(authenticate);
router.get('/mine', sessionController.listMine);
router.post('/', sessionController.book);
router.post('/:id/confirm', sessionController.confirmBooking);
router.post('/:id/complete', sessionController.confirmCompletion);
router.post('/:id/cancel', sessionController.cancel);
router.post('/:id/no-show', sessionController.reportNoShow);
router.post('/:id/dispute', sessionController.openDispute);

module.exports = router;

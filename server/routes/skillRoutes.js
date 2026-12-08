const express = require('express');
const skillController = require('../controllers/skillController');
const { authenticate } = require('../middleware/authMiddleware');

const router = express.Router();

router.get('/', skillController.list);
router.get('/mine', authenticate, skillController.listMine);
router.post('/', authenticate, skillController.create);
router.post('/:id/verify', authenticate, skillController.submitVerification);

module.exports = router;

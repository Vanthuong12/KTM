const express = require('express');
const quoteController = require('../controllers/quoteController');
const { requireAuthApi, requireRole } = require('../middleware/auth');

const router = express.Router();

router.use(requireAuthApi);

router.get('/', quoteController.listQuotes);
router.post('/', quoteController.createQuote);
router.get('/:id', quoteController.getQuote);
router.put('/:id', quoteController.updateQuote);
router.delete('/:id', quoteController.deleteQuote);
router.put('/:id/submit', quoteController.submitQuote);
router.put('/:id/review', requireRole('ADMIN'), quoteController.reviewQuote);

module.exports = router;

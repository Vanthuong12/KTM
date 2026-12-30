const express = require('express');
const leadController = require('../controllers/leadController');
const { requireAuthApi } = require('../middleware/auth');
const { uploadCard } = require('../middleware/upload');

const router = express.Router();

router.use(requireAuthApi);

router.get('/export/csv', leadController.exportCsv);
router.get('/', leadController.listLeads);
router.post('/', uploadCard.single('cardImage'), leadController.createLead);
router.get('/:id', leadController.getLead);
router.put('/:id', uploadCard.single('cardImage'), leadController.updateLead);
router.put('/:id/stage', leadController.updateStage);
router.delete('/:id', leadController.deleteLead);

module.exports = router;

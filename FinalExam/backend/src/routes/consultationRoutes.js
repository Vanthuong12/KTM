const express = require('express');
const consultationController = require('../controllers/consultationController');
const { requireAuthApi } = require('../middleware/auth');

const router = express.Router();

router.use(requireAuthApi);

router.get('/', consultationController.listConsultations);
router.post('/', consultationController.createConsultation);
router.get('/:id', consultationController.getConsultation);
router.put('/:id', consultationController.updateConsultation);
router.delete('/:id', consultationController.deleteConsultation);

module.exports = router;

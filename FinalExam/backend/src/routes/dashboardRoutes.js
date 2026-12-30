const express = require('express');
const dashboardController = require('../controllers/dashboardController');
const { requireAuthApi, requireRole } = require('../middleware/auth');

const router = express.Router();

router.use(requireAuthApi);

router.get('/', requireRole('ADMIN'), dashboardController.getAdminDashboard);
router.get('/my-summary', dashboardController.getMySummary);

module.exports = router;

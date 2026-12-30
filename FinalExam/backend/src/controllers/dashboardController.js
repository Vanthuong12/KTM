const dashboardService = require('../services/dashboardService');

async function getAdminDashboard(_req, res, next) {
  try {
    const data = await dashboardService.getAdminDashboard();
    return res.status(200).json({ data });
  } catch (err) {
    return next(err);
  }
}

async function getMySummary(req, res, next) {
  try {
    const data = await dashboardService.getSalesSummary(req.user);
    return res.status(200).json({ data });
  } catch (err) {
    return next(err);
  }
}

module.exports = { getAdminDashboard, getMySummary };

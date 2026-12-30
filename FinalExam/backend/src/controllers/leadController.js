const leadService = require('../services/leadService');

async function listLeads(req, res, next) {
  try {
    const data = await leadService.listLeads(req.user, req.query);
    return res.status(200).json({ data });
  } catch (err) {
    return next(err);
  }
}

async function getLead(req, res, next) {
  try {
    const data = await leadService.getLeadById(req.user, req.params.id);
    return res.status(200).json({ data });
  } catch (err) {
    return next(err);
  }
}

async function createLead(req, res, next) {
  try {
    const cardUrl = req.file ? `/uploads/${req.file.filename}` : null;
    const data = await leadService.createLead(req.user, req.body || {}, cardUrl);
    return res.status(201).json({ data });
  } catch (err) {
    return next(err);
  }
}

async function updateLead(req, res, next) {
  try {
    const cardUrl = req.file ? `/uploads/${req.file.filename}` : null;
    const data = await leadService.updateLead(req.user, req.params.id, req.body || {}, cardUrl);
    return res.status(200).json({ data });
  } catch (err) {
    return next(err);
  }
}

async function updateStage(req, res, next) {
  try {
    const data = await leadService.updateLeadStage(req.user, req.params.id, (req.body || {}).stage);
    return res.status(200).json({ data });
  } catch (err) {
    return next(err);
  }
}

async function deleteLead(req, res, next) {
  try {
    await leadService.deleteLead(req.user, req.params.id);
    return res.status(204).send();
  } catch (err) {
    return next(err);
  }
}

async function exportCsv(req, res, next) {
  try {
    const csv = await leadService.exportLeadsCsv(req.user, req.query);
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="apexcrm-leads.csv"');
    return res.status(200).send(csv);
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  listLeads,
  getLead,
  createLead,
  updateLead,
  updateStage,
  deleteLead,
  exportCsv,
};

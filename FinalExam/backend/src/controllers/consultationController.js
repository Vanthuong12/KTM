const consultationService = require('../services/consultationService');

async function listConsultations(req, res, next) {
  try {
    const data = await consultationService.listConsultations(req.user, req.query);
    return res.status(200).json({ data });
  } catch (err) {
    return next(err);
  }
}

async function getConsultation(req, res, next) {
  try {
    const data = await consultationService.getConsultationById(req.user, req.params.id);
    return res.status(200).json({ data });
  } catch (err) {
    return next(err);
  }
}

async function createConsultation(req, res, next) {
  try {
    const data = await consultationService.createConsultation(req.user, req.body || {});
    return res.status(201).json({ data });
  } catch (err) {
    return next(err);
  }
}

async function updateConsultation(req, res, next) {
  try {
    const data = await consultationService.updateConsultation(
      req.user,
      req.params.id,
      req.body || {}
    );
    return res.status(200).json({ data });
  } catch (err) {
    return next(err);
  }
}

async function deleteConsultation(req, res, next) {
  try {
    await consultationService.deleteConsultation(req.user, req.params.id);
    return res.status(204).send();
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  listConsultations,
  getConsultation,
  createConsultation,
  updateConsultation,
  deleteConsultation,
};

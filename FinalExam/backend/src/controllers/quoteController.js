const quoteService = require('../services/quoteService');

async function listQuotes(req, res, next) {
  try {
    const data = await quoteService.listQuotes(req.user, req.query);
    return res.status(200).json({ data });
  } catch (err) {
    return next(err);
  }
}

async function getQuote(req, res, next) {
  try {
    const data = await quoteService.getQuoteById(req.user, req.params.id);
    return res.status(200).json({ data });
  } catch (err) {
    return next(err);
  }
}

async function createQuote(req, res, next) {
  try {
    const data = await quoteService.createQuote(req.user, req.body || {});
    return res.status(201).json({ data });
  } catch (err) {
    return next(err);
  }
}

async function updateQuote(req, res, next) {
  try {
    const data = await quoteService.updateQuote(req.user, req.params.id, req.body || {});
    return res.status(200).json({ data });
  } catch (err) {
    return next(err);
  }
}

async function deleteQuote(req, res, next) {
  try {
    await quoteService.deleteQuote(req.user, req.params.id);
    return res.status(204).send();
  } catch (err) {
    return next(err);
  }
}

async function submitQuote(req, res, next) {
  try {
    const data = await quoteService.submitQuote(req.user, req.params.id);
    return res.status(200).json({ data });
  } catch (err) {
    return next(err);
  }
}

async function reviewQuote(req, res, next) {
  try {
    const data = await quoteService.reviewQuote(req.user, req.params.id, req.body || {});
    return res.status(200).json({ data });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  listQuotes,
  getQuote,
  createQuote,
  updateQuote,
  deleteQuote,
  submitQuote,
  reviewQuote,
};

const { Lead, LEAD_STAGES, LEAD_SOURCES } = require('../models/Lead');
const { Quote } = require('../models/Quote');
const { Consultation } = require('../models/Consultation');
const User = require('../models/User');
const { escapeRegex } = require('../utils/validators');

async function globalSearch(user, rawQuery) {
  const q = typeof rawQuery === 'string' ? rawQuery.trim() : '';
  if (!q || q.length < 1) {
    return { leads: [], quotes: [], consultations: [], users: [] };
  }

  const rx = new RegExp(escapeRegex(q), 'i');

  // Lead filter respecting RBAC
  const leadFilter = { $or: [{ fullName: rx }, { company: rx }, { email: rx }, { phone: rx }] };
  if (user.role === 'SALES') {
    leadFilter.$and = [{ $or: [{ assignedTo: user._id }, { createdBy: user._id }] }];
  }

  // Quote filter respecting RBAC (Admin never sees DRAFT)
  const quoteFilter = { $or: [{ quoteCode: rx }, { title: rx }] };
  if (user.role === 'SALES') {
    quoteFilter.ownerId = user._id;
  } else {
    quoteFilter.status = { $in: ['SUBMITTED', 'APPROVED', 'REJECTED'] };
  }

  // Consultation filter respecting RBAC
  const consultFilter = { $or: [{ title: rx }, { location: rx }] };
  if (user.role === 'SALES') {
    consultFilter.salesId = user._id;
  }

  const tasks = [
    Lead.find(leadFilter)
      .select('fullName company phone stage estimatedValue')
      .sort({ updatedAt: -1 })
      .limit(5),
    Quote.find(quoteFilter)
      .populate('leadId', 'company')
      .select('quoteCode title status totalAmount leadId')
      .sort({ updatedAt: -1 })
      .limit(5),
    Consultation.find(consultFilter)
      .populate('leadId', 'fullName')
      .select('title scheduledAt status leadId')
      .sort({ scheduledAt: -1 })
      .limit(4),
  ];

  if (user.role === 'ADMIN') {
    tasks.push(
      User.find({ $or: [{ name: rx }, { email: rx }] })
        .select('name email role avatarUrl')
        .limit(4)
    );
  }

  const [leads, quotes, consultations, users = []] = await Promise.all(tasks);
  return { leads, quotes, consultations, users };
}

module.exports = { globalSearch };

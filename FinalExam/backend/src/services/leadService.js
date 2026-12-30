const { Lead, LEAD_SOURCES, LEAD_STAGES } = require('../models/Lead');
const { Quote } = require('../models/Quote');
const { Consultation } = require('../models/Consultation');
const User = require('../models/User');
const { badRequest, forbidden, notFound, conflict } = require('../utils/errors');
const {
  assertObjectId,
  normalizeEmail,
  isValidEmail,
  isValidPhone,
  parsePositiveNumber,
  sanitizeString,
  escapeRegex,
} = require('../utils/validators');

function canAccessLead(user, lead) {
  if (user.role === 'ADMIN') return true;
  const uid = user._id.toString();
  const assignedId = lead.assignedTo ? (lead.assignedTo._id || lead.assignedTo).toString() : null;
  const creatorId = lead.createdBy ? (lead.createdBy._id || lead.createdBy).toString() : null;
  return assignedId === uid || creatorId === uid;
}

async function enrichLeadsWithQuoteMeta(leads) {
  if (!leads.length) return [];
  const leadIds = leads.map((l) => l._id);

  const [approvedQuotes, quoteCounts, consultCounts] = await Promise.all([
    Quote.find({ leadId: { $in: leadIds }, status: 'APPROVED' }).select('leadId totalAmount quoteCode'),
    Quote.aggregate([
      { $match: { leadId: { $in: leadIds } } },
      { $group: { _id: '$leadId', count: { $sum: 1 } } },
    ]),
    Consultation.aggregate([
      { $match: { leadId: { $in: leadIds } } },
      { $group: { _id: '$leadId', count: { $sum: 1 } } },
    ]),
  ]);

  const approvedMap = new Map(approvedQuotes.map((q) => [q.leadId.toString(), q]));
  const quoteCountMap = new Map(quoteCounts.map((r) => [r._id.toString(), r.count]));
  const consultCountMap = new Map(consultCounts.map((r) => [r._id.toString(), r.count]));

  return leads.map((lead) => {
    const obj = typeof lead.toJSON === 'function' ? lead.toJSON() : { ...lead };
    const id = obj._id.toString();
    const approved = approvedMap.get(id);
    return {
      ...obj,
      hasApprovedQuote: Boolean(approved),
      approvedQuoteCode: approved ? approved.quoteCode : null,
      approvedAmount: approved ? approved.totalAmount : null,
      quoteCount: quoteCountMap.get(id) || 0,
      consultationCount: consultCountMap.get(id) || 0,
    };
  });
}

async function listLeads(user, query = {}) {
  const filter = {};

  if (user.role === 'SALES') {
    filter.$or = [{ assignedTo: user._id }, { createdBy: user._id }];
  } else if (query.assignedTo) {
    assertObjectId(query.assignedTo, 'assignedTo');
    filter.assignedTo = query.assignedTo;
  }

  if (query.stage) {
    if (!LEAD_STAGES.includes(query.stage)) {
      throw badRequest('Giai đoạn (stage) không hợp lệ.');
    }
    filter.stage = query.stage;
  }

  if (query.source) {
    if (!LEAD_SOURCES.includes(query.source)) {
      throw badRequest('Nguồn khách hàng (source) không hợp lệ.');
    }
    filter.source = query.source;
  }

  if (query.isActive === 'true') filter.isActive = true;
  if (query.isActive === 'false') filter.isActive = false;

  if (query.q && typeof query.q === 'string' && query.q.trim()) {
    const rx = new RegExp(escapeRegex(query.q.trim()), 'i');
    const searchCond = {
      $or: [{ fullName: rx }, { company: rx }, { email: rx }, { phone: rx }],
    };
    if (filter.$or) {
      filter.$and = [{ $or: filter.$or }, searchCond];
      delete filter.$or;
    } else {
      Object.assign(filter, searchCond);
    }
  }

  const leads = await Lead.find(filter)
    .populate('assignedTo', 'name email role avatarUrl')
    .populate('createdBy', 'name email role')
    .sort({ createdAt: -1 });

  return enrichLeadsWithQuoteMeta(leads);
}

async function getLeadById(user, leadId) {
  assertObjectId(leadId, 'leadId');
  const lead = await Lead.findById(leadId)
    .populate('assignedTo', 'name email role phone avatarUrl')
    .populate('createdBy', 'name email role');

  if (!lead) throw notFound('Không tìm thấy khách hàng tiềm năng.');
  if (!canAccessLead(user, lead)) {
    throw forbidden('Bạn không có quyền xem khách hàng tiềm năng này.');
  }

  const [enriched] = await enrichLeadsWithQuoteMeta([lead]);
  return enriched;
}

async function createLead(user, payload, uploadedCardUrl = null) {
  const fullName = sanitizeString(payload.fullName, 120);
  const company = sanitizeString(payload.company, 150);
  const phone = sanitizeString(payload.phone, 25);
  const email = normalizeEmail(payload.email || '');
  const source = payload.source || 'WEBSITE';
  const stage = payload.stage || 'NEW';
  const notes = sanitizeString(payload.notes || '', 1500);

  if (!fullName || fullName.length < 2) {
    throw badRequest('Tên khách hàng là bắt buộc (tối thiểu 2 ký tự).');
  }
  if (!company) {
    throw badRequest('Tên công ty / tổ chức là bắt buộc.');
  }
  if (!phone || !isValidPhone(phone)) {
    throw badRequest('Số điện thoại không hợp lệ (8–20 ký tự số).');
  }
  if (email && !isValidEmail(email)) {
    throw badRequest('Địa chỉ email không đúng định dạng.');
  }
  if (!LEAD_SOURCES.includes(source)) {
    throw badRequest(`Nguồn khách hàng không hợp lệ. Chấp nhận: ${LEAD_SOURCES.join(', ')}`);
  }
  if (!LEAD_STAGES.includes(stage)) {
    throw badRequest(`Giai đoạn không hợp lệ. Chấp nhận: ${LEAD_STAGES.join(', ')}`);
  }

  const estimatedValue =
    payload.estimatedValue !== undefined && payload.estimatedValue !== ''
      ? parsePositiveNumber(payload.estimatedValue, 'Giá trị dự kiến', { min: 0 })
      : 0;

  let assignedTo = user._id;
  if (user.role === 'ADMIN' && payload.assignedTo) {
    assertObjectId(payload.assignedTo, 'assignedTo');
    const assignee = await User.findById(payload.assignedTo);
    if (!assignee) throw badRequest('Nhân viên được phân công không tồn tại.');
    assignedTo = assignee._id;
  }

  const lead = await Lead.create({
    fullName,
    company,
    email,
    phone,
    source,
    stage,
    estimatedValue,
    assignedTo,
    createdBy: user._id,
    notes,
    cardImageUrl: uploadedCardUrl || null,
    isActive: true,
  });

  return getLeadById(user, lead._id.toString());
}

async function updateLead(user, leadId, payload, uploadedCardUrl = null) {
  assertObjectId(leadId, 'leadId');
  const lead = await Lead.findById(leadId);
  if (!lead) throw notFound('Không tìm thấy khách hàng tiềm năng.');
  if (!canAccessLead(user, lead)) {
    throw forbidden('Bạn không có quyền chỉnh sửa khách hàng này.');
  }

  const updates = {};

  if (payload.fullName !== undefined) {
    const fullName = sanitizeString(payload.fullName, 120);
    if (!fullName || fullName.length < 2) throw badRequest('Tên khách hàng tối thiểu 2 ký tự.');
    updates.fullName = fullName;
  }
  if (payload.company !== undefined) {
    const company = sanitizeString(payload.company, 150);
    if (!company) throw badRequest('Tên công ty không được để trống.');
    updates.company = company;
  }
  if (payload.phone !== undefined) {
    const phone = sanitizeString(payload.phone, 25);
    if (!isValidPhone(phone)) throw badRequest('Số điện thoại không hợp lệ.');
    updates.phone = phone;
  }
  if (payload.email !== undefined) {
    const email = normalizeEmail(payload.email);
    if (email && !isValidEmail(email)) throw badRequest('Email không đúng định dạng.');
    updates.email = email;
  }
  if (payload.source !== undefined) {
    if (!LEAD_SOURCES.includes(payload.source)) throw badRequest('Nguồn khách hàng không hợp lệ.');
    updates.source = payload.source;
  }
  if (payload.stage !== undefined) {
    if (!LEAD_STAGES.includes(payload.stage)) throw badRequest('Giai đoạn không hợp lệ.');
    updates.stage = payload.stage;
  }
  if (payload.estimatedValue !== undefined && payload.estimatedValue !== '') {
    updates.estimatedValue = parsePositiveNumber(payload.estimatedValue, 'Giá trị dự kiến', { min: 0 });
  }
  if (payload.notes !== undefined) {
    updates.notes = sanitizeString(payload.notes, 1500);
  }
  if (uploadedCardUrl) {
    updates.cardImageUrl = uploadedCardUrl;
  }

  if (user.role === 'ADMIN') {
    if (payload.assignedTo !== undefined) {
      if (payload.assignedTo === '' || payload.assignedTo === null) {
        updates.assignedTo = null;
      } else {
        assertObjectId(payload.assignedTo, 'assignedTo');
        const assignee = await User.findById(payload.assignedTo);
        if (!assignee) throw badRequest('Nhân viên được phân công không tồn tại.');
        updates.assignedTo = assignee._id;
      }
    }
    if (payload.isActive !== undefined) {
      const nextActive = payload.isActive === true || payload.isActive === 'true';
      if (!nextActive) {
        const linkedQuotes = await Quote.countDocuments({ leadId: lead._id });
        if (linkedQuotes > 0) {
          throw conflict('Không thể ẩn khách hàng đã có báo giá liên kết.');
        }
      }
      updates.isActive = nextActive;
    }
  }

  await Lead.findByIdAndUpdate(leadId, updates, { new: true, runValidators: true });
  return getLeadById(user, leadId);
}

async function updateLeadStage(user, leadId, stage) {
  assertObjectId(leadId, 'leadId');
  if (!LEAD_STAGES.includes(stage)) {
    throw badRequest(`Giai đoạn không hợp lệ. Chấp nhận: ${LEAD_STAGES.join(', ')}`);
  }
  const lead = await Lead.findById(leadId);
  if (!lead) throw notFound('Không tìm thấy khách hàng tiềm năng.');
  if (!canAccessLead(user, lead)) {
    throw forbidden('Bạn không có quyền cập nhật giai đoạn của khách hàng này.');
  }

  lead.stage = stage;
  await lead.save();
  return getLeadById(user, leadId);
}

async function deleteLead(user, leadId) {
  assertObjectId(leadId, 'leadId');
  const lead = await Lead.findById(leadId);
  if (!lead) throw notFound('Không tìm thấy khách hàng tiềm năng.');
  if (user.role !== 'ADMIN' && lead.createdBy.toString() !== user._id.toString()) {
    throw forbidden('Chỉ Quản lý hoặc người tạo mới có quyền xóa khách hàng.');
  }

  const [quoteCount, consultCount] = await Promise.all([
    Quote.countDocuments({ leadId: lead._id }),
    Consultation.countDocuments({ leadId: lead._id }),
  ]);

  if (quoteCount > 0 || consultCount > 0) {
    throw conflict(
      `Không thể xóa khách hàng vì đang có ${quoteCount} báo giá và ${consultCount} lịch tư vấn liên kết.`
    );
  }

  await Lead.findByIdAndDelete(leadId);
}

async function exportLeadsCsv(user, query = {}) {
  const leads = await listLeads(user, query);
  const escapeCsv = (val) => {
    const str = String(val ?? '').replace(/\r?\n/g, ' ');
    return `"${str.replace(/"/g, '""')}"`;
  };
  const header = [
    'Họ tên',
    'Công ty',
    'Điện thoại',
    'Email',
    'Nguồn',
    'Giai đoạn',
    'Giá trị dự kiến (VND)',
    'Phụ trách',
    'Báo giá duyệt',
  ];
  const rows = leads.map((l) => [
    l.fullName,
    l.company,
    l.phone,
    l.email || '',
    l.source,
    l.stage,
    l.estimatedValue || 0,
    l.assignedTo ? l.assignedTo.name : '',
    l.approvedQuoteCode || '',
  ]);

  // UTF-8 BOM for proper Vietnamese rendering in Microsoft Excel
  return '\uFEFF' + [header, ...rows].map((row) => row.map(escapeCsv).join(',')).join('\r\n');
}

module.exports = {
  canAccessLead,
  listLeads,
  getLeadById,
  createLead,
  updateLead,
  updateLeadStage,
  deleteLead,
  exportLeadsCsv,
};

const { Quote, QUOTE_STATUSES } = require('../models/Quote');
const { Lead } = require('../models/Lead');
const { canAccessLead } = require('./leadService');
const { badRequest, forbidden, notFound, conflict } = require('../utils/errors');
const { assertObjectId, parsePositiveNumber, sanitizeString, parseDate } = require('../utils/validators');

function computeTotals(items, discountPercent = 0) {
  if (!Array.isArray(items) || items.length === 0) {
    throw badRequest('Báo giá cần ít nhất 1 hạng mục sản phẩm / dịch vụ.');
  }

  const normalizedItems = items.map((item, idx) => {
    const name = sanitizeString(item.name, 200);
    if (!name) throw badRequest(`Hạng mục #${idx + 1}: tên không được để trống.`);
    const quantity = parsePositiveNumber(item.quantity, `Số lượng hạng mục #${idx + 1}`, {
      min: 1,
      max: 100000,
    });
    const unitPrice = parsePositiveNumber(item.unitPrice, `Đơn giá hạng mục #${idx + 1}`, {
      min: 0,
      max: 1e12,
    });
    return { name, quantity: Math.round(quantity), unitPrice: Math.round(unitPrice) };
  });

  const discount = parsePositiveNumber(discountPercent ?? 0, 'Chiết khấu (%)', {
    min: 0,
    max: 50,
  });

  const subtotalAmount = normalizedItems.reduce(
    (sum, item) => sum + item.quantity * item.unitPrice,
    0
  );
  const totalAmount = Math.round(subtotalAmount * (1 - discount / 100));

  return {
    items: normalizedItems,
    discountPercent: discount,
    subtotalAmount,
    totalAmount,
  };
}

async function generateQuoteCode() {
  const year = new Date().getFullYear();
  const prefix = `BG-${year}-`;
  const last = await Quote.findOne({ quoteCode: new RegExp(`^${prefix}`) })
    .sort({ quoteCode: -1 })
    .select('quoteCode');

  let seq = 1;
  if (last && last.quoteCode) {
    const parts = last.quoteCode.split('-');
    const lastNum = Number(parts[2]);
    if (!Number.isNaN(lastNum)) seq = lastNum + 1;
  }
  return `${prefix}${String(seq).padStart(4, '0')}`;
}

async function listQuotes(user, query = {}) {
  const filter = {};

  if (user.role === 'SALES') {
    // Sales only sees their own quotes (including DRAFT)
    filter.ownerId = user._id;
  } else {
    // Admin NEVER sees SALES drafts (matches strict confidentiality rule from spec!)
    filter.status = { $in: ['SUBMITTED', 'APPROVED', 'REJECTED'] };
  }

  if (query.status) {
    if (!QUOTE_STATUSES.includes(query.status)) {
      throw badRequest('Trạng thái báo giá không hợp lệ.');
    }
    if (user.role === 'ADMIN' && query.status === 'DRAFT') {
      return [];
    }
    filter.status = query.status;
  }

  if (query.leadId) {
    assertObjectId(query.leadId, 'leadId');
    filter.leadId = query.leadId;
  }

  return Quote.find(filter)
    .populate('leadId', 'fullName company phone email stage estimatedValue')
    .populate('ownerId', 'name email role avatarUrl')
    .populate('reviewedBy', 'name email role')
    .sort({ updatedAt: -1 });
}

async function getQuoteById(user, quoteId) {
  assertObjectId(quoteId, 'quoteId');
  const quote = await Quote.findById(quoteId)
    .populate('leadId', 'fullName company phone email stage estimatedValue isActive')
    .populate('ownerId', 'name email role phone avatarUrl')
    .populate('reviewedBy', 'name email role');

  if (!quote) throw notFound('Không tìm thấy báo giá.');

  const isOwner = quote.ownerId._id.toString() === user._id.toString();
  if (user.role === 'SALES' && !isOwner) {
    throw forbidden('Bạn không có quyền truy cập báo giá của nhân viên khác.');
  }
  if (user.role === 'ADMIN' && quote.status === 'DRAFT') {
    throw forbidden('Quản trị viên không xem nội dung báo giá nháp (DRAFT) của nhân viên.');
  }

  return quote;
}

async function createQuote(user, payload) {
  assertObjectId(payload.leadId, 'leadId');
  const lead = await Lead.findById(payload.leadId);
  if (!lead) throw notFound('Khách hàng tiềm năng không tồn tại.');
  if (!lead.isActive) {
    throw conflict('Khách hàng này đang ở trạng thái ngừng theo dõi.');
  }
  if (!canAccessLead(user, lead)) {
    throw forbidden('Bạn không phụ trách khách hàng này nên không thể tạo báo giá.');
  }

  const existingApproved = await Quote.findOne({ leadId: lead._id, status: 'APPROVED' });
  if (existingApproved) {
    throw conflict(
      `Khách hàng này đã có báo giá được duyệt (${existingApproved.quoteCode}). Không thể tạo thêm.`
    );
  }

  const title = sanitizeString(payload.title, 180);
  if (!title || title.length < 3) {
    throw badRequest('Tiêu đề báo giá phải có ít nhất 3 ký tự.');
  }

  const validUntil = parseDate(payload.validUntil, 'Hạn hiệu lực báo giá');
  const { items, discountPercent, subtotalAmount, totalAmount } = computeTotals(
    payload.items,
    payload.discountPercent
  );

  const quoteCode = await generateQuoteCode();
  const quote = await Quote.create({
    quoteCode,
    leadId: lead._id,
    ownerId: user._id, // ALWAYS from authenticated token
    title,
    items,
    discountPercent,
    subtotalAmount,
    totalAmount,
    validUntil,
    notes: sanitizeString(payload.notes || '', 1500),
    status: 'DRAFT', // ALWAYS starts as DRAFT
  });

  return getQuoteById(user, quote._id.toString());
}

async function updateQuote(user, quoteId, payload) {
  assertObjectId(quoteId, 'quoteId');
  const quote = await Quote.findById(quoteId);
  if (!quote) throw notFound('Không tìm thấy báo giá.');

  if (quote.ownerId.toString() !== user._id.toString()) {
    throw forbidden('Chỉ chủ sở hữu mới có quyền chỉnh sửa báo giá này.');
  }
  if (quote.status !== 'DRAFT') {
    throw conflict('Chỉ có thể chỉnh sửa báo giá ở trạng thái bản nháp (DRAFT).');
  }

  if (payload.title !== undefined) {
    const title = sanitizeString(payload.title, 180);
    if (!title || title.length < 3) throw badRequest('Tiêu đề báo giá tối thiểu 3 ký tự.');
    quote.title = title;
  }

  if (payload.validUntil !== undefined) {
    quote.validUntil = parseDate(payload.validUntil, 'Hạn hiệu lực báo giá');
  }

  if (payload.notes !== undefined) {
    quote.notes = sanitizeString(payload.notes, 1500);
  }

  if (payload.items !== undefined || payload.discountPercent !== undefined) {
    const nextItems = payload.items !== undefined ? payload.items : quote.items;
    const nextDiscount =
      payload.discountPercent !== undefined ? payload.discountPercent : quote.discountPercent;
    const totals = computeTotals(nextItems, nextDiscount);
    quote.items = totals.items;
    quote.discountPercent = totals.discountPercent;
    quote.subtotalAmount = totals.subtotalAmount;
    quote.totalAmount = totals.totalAmount;
  }

  await quote.save();
  return getQuoteById(user, quote._id.toString());
}

async function deleteQuote(user, quoteId) {
  assertObjectId(quoteId, 'quoteId');
  const quote = await Quote.findById(quoteId);
  if (!quote) throw notFound('Không tìm thấy báo giá.');

  if (quote.ownerId.toString() !== user._id.toString()) {
    throw forbidden('Chỉ chủ sở hữu mới có quyền xóa báo giá này.');
  }
  if (quote.status !== 'DRAFT') {
    throw conflict('Chỉ có thể xóa báo giá ở trạng thái bản nháp (DRAFT).');
  }

  await Quote.findByIdAndDelete(quoteId);
}

async function submitQuote(user, quoteId) {
  assertObjectId(quoteId, 'quoteId');
  const quote = await Quote.findById(quoteId);
  if (!quote) throw notFound('Không tìm thấy báo giá.');

  if (quote.ownerId.toString() !== user._id.toString()) {
    throw forbidden('Chỉ chủ sở hữu mới có quyền gửi duyệt báo giá này.');
  }
  if (quote.status !== 'DRAFT') {
    throw conflict('Chỉ báo giá nháp (DRAFT) mới có thể gửi duyệt.');
  }
  if (!quote.items || quote.items.length === 0) {
    throw badRequest('Báo giá chưa có hạng mục nào, không thể gửi duyệt.');
  }

  const lead = await Lead.findById(quote.leadId);
  if (!lead || !lead.isActive) {
    throw conflict('Khách hàng liên quan không còn hoạt động.');
  }

  const approved = await Quote.findOne({ leadId: lead._id, status: 'APPROVED' });
  if (approved) {
    throw conflict(`Khách hàng đã có báo giá được duyệt (${approved.quoteCode}).`);
  }

  quote.status = 'SUBMITTED';
  await quote.save();

  // Advance lead stage to PROPOSAL if it is earlier in the funnel
  if (['NEW', 'CONTACTED', 'QUALIFIED'].includes(lead.stage)) {
    lead.stage = 'PROPOSAL';
    await lead.save();
  }

  return getQuoteById(user, quote._id.toString());
}

async function reviewQuote(user, quoteId, payload) {
  if (user.role !== 'ADMIN') {
    throw forbidden('Chỉ Quản lý (ADMIN) mới có quyền duyệt hoặc từ chối báo giá.');
  }
  assertObjectId(quoteId, 'quoteId');

  const { decision, reviewNote } = payload;
  if (!['APPROVED', 'REJECTED'].includes(decision)) {
    throw badRequest('Quyết định (decision) phải là APPROVED hoặc REJECTED.');
  }

  const cleanNote = sanitizeString(reviewNote || '', 1000);
  if (decision === 'REJECTED' && !cleanNote) {
    throw badRequest('Vui lòng nhập lý do từ chối báo giá (reviewNote).');
  }

  const quote = await Quote.findById(quoteId);
  if (!quote) throw notFound('Không tìm thấy báo giá.');
  if (quote.status !== 'SUBMITTED') {
    throw conflict('Chỉ có thể xét duyệt báo giá đang ở trạng thái chờ duyệt (SUBMITTED).');
  }

  if (decision === 'APPROVED') {
    const existingApproved = await Quote.findOne({
      leadId: quote.leadId,
      status: 'APPROVED',
      _id: { $ne: quote._id },
    });
    if (existingApproved) {
      throw conflict(
        `Khách hàng này đã có báo giá ${existingApproved.quoteCode} được duyệt. Không thể duyệt thêm.`
      );
    }
  }

  quote.status = decision;
  quote.reviewNote = cleanNote || (decision === 'APPROVED' ? 'Báo giá hợp lệ, đồng ý phê duyệt.' : '');
  quote.reviewedBy = user._id;
  quote.reviewedAt = new Date();
  await quote.save();

  if (decision === 'APPROVED') {
    await Lead.findByIdAndUpdate(quote.leadId, {
      stage: 'WON',
      estimatedValue: quote.totalAmount,
    });
  }

  return getQuoteById(user, quote._id.toString());
}

module.exports = {
  computeTotals,
  listQuotes,
  getQuoteById,
  createQuote,
  updateQuote,
  deleteQuote,
  submitQuote,
  reviewQuote,
};

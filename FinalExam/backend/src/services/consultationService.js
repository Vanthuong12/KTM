const { Consultation, CONSULTATION_STATUSES, MEETING_TYPES } = require('../models/Consultation');
const { Lead } = require('../models/Lead');
const { canAccessLead } = require('./leadService');
const { badRequest, forbidden, notFound, conflict } = require('../utils/errors');
const { assertObjectId, sanitizeString, parseDate } = require('../utils/validators');

async function listConsultations(user, query = {}) {
  const filter = {};
  if (user.role === 'SALES') {
    filter.salesId = user._id;
  } else if (query.salesId) {
    assertObjectId(query.salesId, 'salesId');
    filter.salesId = query.salesId;
  }

  if (query.status) {
    if (!CONSULTATION_STATUSES.includes(query.status)) {
      throw badRequest('Trạng thái lịch tư vấn không hợp lệ.');
    }
    filter.status = query.status;
  }
  if (query.meetingType) {
    if (!MEETING_TYPES.includes(query.meetingType)) {
      throw badRequest('Hình thức gặp gỡ không hợp lệ.');
    }
    filter.meetingType = query.meetingType;
  }
  if (query.leadId) {
    assertObjectId(query.leadId, 'leadId');
    filter.leadId = query.leadId;
  }

  return Consultation.find(filter)
    .populate('leadId', 'fullName company phone email stage')
    .populate('salesId', 'name email role avatarUrl')
    .sort({ scheduledAt: 1 });
}

async function getConsultationById(user, id) {
  assertObjectId(id, 'consultationId');
  const item = await Consultation.findById(id)
    .populate('leadId', 'fullName company phone email stage')
    .populate('salesId', 'name email role phone avatarUrl');

  if (!item) throw notFound('Không tìm thấy lịch tư vấn.');
  if (user.role === 'SALES' && item.salesId._id.toString() !== user._id.toString()) {
    throw forbidden('Bạn không có quyền truy cập lịch tư vấn của nhân viên khác.');
  }
  return item;
}

async function createConsultation(user, payload) {
  assertObjectId(payload.leadId, 'leadId');
  const lead = await Lead.findById(payload.leadId);
  if (!lead) throw notFound('Khách hàng tiềm năng không tồn tại.');
  if (!canAccessLead(user, lead)) {
    throw forbidden('Bạn không phụ trách khách hàng này.');
  }

  const title = sanitizeString(payload.title, 180);
  if (!title || title.length < 3) {
    throw badRequest('Tiêu đề lịch tư vấn tối thiểu 3 ký tự.');
  }

  const scheduledAt = parseDate(payload.scheduledAt, 'Thời gian hẹn');
  const nowMinus5Min = new Date(Date.now() - 5 * 60 * 1000);
  if (scheduledAt < nowMinus5Min) {
    throw badRequest('Không thể tạo lịch tư vấn ở thời điểm trong quá khứ.');
  }

  const meetingType = payload.meetingType || 'IN_PERSON';
  if (!MEETING_TYPES.includes(meetingType)) {
    throw badRequest('Hình thức gặp gỡ không hợp lệ.');
  }

  const salesId =
    user.role === 'ADMIN' && lead.assignedTo ? lead.assignedTo : user._id;

  const created = await Consultation.create({
    leadId: lead._id,
    salesId,
    title,
    scheduledAt,
    location: sanitizeString(payload.location || 'Văn phòng khách hàng', 250),
    meetingType,
    agenda: sanitizeString(payload.agenda || '', 1200),
    status: 'PLANNED',
  });

  if (lead.stage === 'NEW') {
    lead.stage = 'CONTACTED';
    await lead.save();
  }

  return getConsultationById(user, created._id.toString());
}

async function updateConsultation(user, id, payload) {
  assertObjectId(id, 'consultationId');
  const item = await Consultation.findById(id);
  if (!item) throw notFound('Không tìm thấy lịch tư vấn.');

  if (user.role === 'SALES' && item.salesId.toString() !== user._id.toString()) {
    throw forbidden('Bạn không có quyền cập nhật lịch tư vấn của nhân viên khác.');
  }

  // If already DONE, only allow updating outcome note (prevent changing time or reopening)
  if (item.status === 'DONE') {
    if (
      payload.scheduledAt !== undefined ||
      (payload.status !== undefined && payload.status !== 'DONE')
    ) {
      throw conflict('Lịch tư vấn đã hoàn thành (DONE), chỉ được phép cập nhật ghi chú kết quả.');
    }
    if (payload.outcome !== undefined) {
      item.outcome = sanitizeString(payload.outcome, 1500);
    }
    await item.save();
    return getConsultationById(user, item._id.toString());
  }

  if (payload.title !== undefined) {
    const title = sanitizeString(payload.title, 180);
    if (!title || title.length < 3) throw badRequest('Tiêu đề tối thiểu 3 ký tự.');
    item.title = title;
  }
  if (payload.scheduledAt !== undefined) {
    item.scheduledAt = parseDate(payload.scheduledAt, 'Thời gian hẹn');
  }
  if (payload.location !== undefined) {
    item.location = sanitizeString(payload.location, 250);
  }
  if (payload.meetingType !== undefined) {
    if (!MEETING_TYPES.includes(payload.meetingType)) {
      throw badRequest('Hình thức gặp gỡ không hợp lệ.');
    }
    item.meetingType = payload.meetingType;
  }
  if (payload.agenda !== undefined) {
    item.agenda = sanitizeString(payload.agenda, 1200);
  }
  if (payload.outcome !== undefined) {
    item.outcome = sanitizeString(payload.outcome, 1500);
  }
  if (payload.status !== undefined) {
    if (!CONSULTATION_STATUSES.includes(payload.status)) {
      throw badRequest('Trạng thái lịch tư vấn không hợp lệ.');
    }
    if (payload.status === 'DONE' && !item.outcome && !sanitizeString(payload.outcome || '', 1500)) {
      item.outcome = 'Đã hoàn thành buổi tư vấn theo kế hoạch.';
    }
    item.status = payload.status;
  }

  await item.save();
  return getConsultationById(user, item._id.toString());
}

async function deleteConsultation(user, id) {
  assertObjectId(id, 'consultationId');
  const item = await Consultation.findById(id);
  if (!item) throw notFound('Không tìm thấy lịch tư vấn.');

  if (user.role === 'SALES' && item.salesId.toString() !== user._id.toString()) {
    throw forbidden('Bạn không có quyền xóa lịch tư vấn của nhân viên khác.');
  }
  if (item.status === 'DONE') {
    throw conflict('Không thể xóa lịch tư vấn đã hoàn thành (DONE).');
  }

  await Consultation.findByIdAndDelete(id);
}

module.exports = {
  listConsultations,
  getConsultationById,
  createConsultation,
  updateConsultation,
  deleteConsultation,
};

const STAGE_LABELS = {
  NEW: 'Mới tiếp nhận',
  CONTACTED: 'Đã liên hệ',
  QUALIFIED: 'Tiềm năng cao',
  PROPOSAL: 'Đang báo giá',
  WON: 'Chốt thành công',
  LOST: 'Thất bại',
};

const SOURCE_LABELS = {
  WEBSITE: 'Website',
  REFERRAL: 'Giới thiệu',
  SOCIAL: 'Mạng xã hội',
  EVENT: 'Sự kiện / Hội thảo',
  COLD_CALL: 'Gọi trực tiếp',
};

const QUOTE_STATUS_LABELS = {
  DRAFT: 'Bản nháp',
  SUBMITTED: 'Chờ duyệt',
  APPROVED: 'Đã duyệt',
  REJECTED: 'Từ chối',
};

const CONSULTATION_STATUS_LABELS = {
  PLANNED: 'Sắp diễn ra',
  DONE: 'Đã hoàn thành',
  CANCELLED: 'Đã hủy',
};

const MEETING_TYPE_LABELS = {
  IN_PERSON: 'Gặp trực tiếp',
  ONLINE: 'Họp trực tuyến',
  PHONE: 'Gọi điện thoại',
};

function formatCurrencyVND(amount) {
  const num = Number(amount) || 0;
  return new Intl.NumberFormat('vi-VN', {
    style: 'currency',
    currency: 'VND',
    maximumFractionDigits: 0,
  }).format(num);
}

function formatDateVN(dateValue) {
  if (!dateValue) return '—';
  const d = new Date(dateValue);
  if (Number.isNaN(d.getTime())) return '—';
  return new Intl.DateTimeFormat('vi-VN', {
    timeZone: 'Asia/Ho_Chi_Minh',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(d);
}

function formatDateTimeVN(dateValue) {
  if (!dateValue) return '—';
  const d = new Date(dateValue);
  if (Number.isNaN(d.getTime())) return '—';
  return new Intl.DateTimeFormat('vi-VN', {
    timeZone: 'Asia/Ho_Chi_Minh',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(d);
}

module.exports = {
  STAGE_LABELS,
  SOURCE_LABELS,
  QUOTE_STATUS_LABELS,
  CONSULTATION_STATUS_LABELS,
  MEETING_TYPE_LABELS,
  formatCurrencyVND,
  formatDateVN,
  formatDateTimeVN,
};

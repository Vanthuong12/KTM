const bcrypt = require('bcryptjs');
const User = require('../models/User');
const { signToken } = require('../middleware/auth');
const { badRequest, unauthorized, notFound, conflict } = require('../utils/errors');
const { normalizeEmail, isValidEmail, isValidPhone, sanitizeString } = require('../utils/validators');

function toSafeUser(user) {
  return {
    id: user._id.toString(),
    _id: user._id.toString(),
    name: user.name,
    email: user.email,
    role: user.role,
    phone: user.phone || '',
    department: user.department || '',
    avatarUrl: user.avatarUrl || '/images/avatar-sales-1.jpg',
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
}

async function register(payload = {}) {
  const name = sanitizeString(payload.name, 100);
  const email = normalizeEmail(payload.email);
  const password = typeof payload.password === 'string' ? payload.password : '';
  const phone = sanitizeString(payload.phone || '', 25);
  const department = sanitizeString(payload.department || 'Phòng Kinh doanh B2B', 100);

  if (!name || name.length < 2) {
    throw badRequest('Họ và tên phải có ít nhất 2 ký tự.');
  }
  if (!email || !isValidEmail(email)) {
    throw badRequest('Vui lòng nhập địa chỉ email hợp lệ.');
  }
  if (password.length < 6) {
    throw badRequest('Mật khẩu phải có ít nhất 6 ký tự.');
  }
  if (phone && !isValidPhone(phone)) {
    throw badRequest('Số điện thoại không hợp lệ (8–20 ký tự số).');
  }

  const existing = await User.findOne({ email });
  if (existing) {
    throw conflict('Email này đã được đăng ký. Vui lòng dùng email khác hoặc đăng nhập.');
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const user = await User.create({
    name,
    email,
    passwordHash,
    // SECURITY: Always force lowest-privilege role on self-registration (ignore client role)
    role: 'SALES',
    phone,
    department: department || 'Phòng Kinh doanh B2B',
    avatarUrl: '/images/avatar-sales-2.jpg',
  });

  const token = signToken(user);
  return {
    token,
    user: toSafeUser(user),
  };
}

async function login({ email, password }) {
  const normalized = normalizeEmail(email);
  if (!normalized || !isValidEmail(normalized)) {
    throw badRequest('Vui lòng nhập email hợp lệ.');
  }
  if (!password || typeof password !== 'string') {
    throw badRequest('Vui lòng nhập mật khẩu.');
  }

  const user = await User.findOne({ email: normalized }).select('+passwordHash');
  if (!user) {
    throw unauthorized('Email hoặc mật khẩu không chính xác.');
  }

  const isMatch = await bcrypt.compare(password, user.passwordHash);
  if (!isMatch) {
    throw unauthorized('Email hoặc mật khẩu không chính xác.');
  }

  const token = signToken(user);
  return {
    token,
    user: toSafeUser(user),
  };
}

async function getProfile(userId) {
  const user = await User.findById(userId);
  if (!user) throw notFound('Không tìm thấy tài khoản.');
  return toSafeUser(user);
}

async function updateProfile(userId, payload, uploadedAvatarUrl = null) {
  const updates = {};
  if (payload.name !== undefined) {
    const name = sanitizeString(payload.name, 100);
    if (!name || name.length < 2) {
      throw badRequest('Họ và tên phải có ít nhất 2 ký tự.');
    }
    updates.name = name;
  }
  if (payload.phone !== undefined) {
    const phone = sanitizeString(payload.phone, 25);
    if (phone && !isValidPhone(phone)) {
      throw badRequest('Số điện thoại không hợp lệ.');
    }
    updates.phone = phone;
  }
  if (payload.department !== undefined) {
    updates.department = sanitizeString(payload.department, 100);
  }
  if (uploadedAvatarUrl) {
    updates.avatarUrl = uploadedAvatarUrl;
  }
  if (Object.keys(updates).length === 0) {
    throw badRequest('Không có thông tin hợp lệ để cập nhật.');
  }

  const user = await User.findByIdAndUpdate(userId, updates, {
    new: true,
    runValidators: true,
  });
  if (!user) throw notFound('Không tìm thấy tài khoản.');
  return toSafeUser(user);
}

async function changePassword(userId, { currentPassword, newPassword } = {}) {
  if (!currentPassword || typeof currentPassword !== 'string') {
    throw badRequest('Vui lòng nhập mật khẩu hiện tại.');
  }
  if (!newPassword || typeof newPassword !== 'string' || newPassword.length < 6) {
    throw badRequest('Mật khẩu mới phải có ít nhất 6 ký tự.');
  }
  const user = await User.findById(userId).select('+passwordHash');
  if (!user) throw notFound('Không tìm thấy tài khoản.');

  const isMatch = await bcrypt.compare(currentPassword, user.passwordHash);
  if (!isMatch) {
    throw badRequest('Mật khẩu hiện tại không chính xác.');
  }

  user.passwordHash = await bcrypt.hash(newPassword, 10);
  await user.save();
  return { ok: true };
}

async function createUserByAdmin(payload = {}) {
  const name = sanitizeString(payload.name, 100);
  const email = normalizeEmail(payload.email);
  const password = typeof payload.password === 'string' ? payload.password : '';
  const phone = sanitizeString(payload.phone || '', 25);
  const department = sanitizeString(payload.department || 'Phòng Kinh doanh B2B', 100);
  const role = payload.role === 'ADMIN' ? 'ADMIN' : 'SALES';

  if (!name || name.length < 2) throw badRequest('Họ và tên tối thiểu 2 ký tự.');
  if (!email || !isValidEmail(email)) throw badRequest('Email không hợp lệ.');
  if (password.length < 6) throw badRequest('Mật khẩu tối thiểu 6 ký tự.');
  if (phone && !isValidPhone(phone)) throw badRequest('Số điện thoại không hợp lệ.');

  const exists = await User.findOne({ email });
  if (exists) throw conflict('Email này đã tồn tại trong hệ thống.');

  const passwordHash = await bcrypt.hash(password, 10);
  const user = await User.create({
    name,
    email,
    passwordHash,
    role,
    phone,
    department,
    avatarUrl: role === 'ADMIN' ? '/images/avatar-admin.jpg' : '/images/avatar-sales-2.jpg',
  });
  return toSafeUser(user);
}

async function resetPasswordByAdmin(userId, newPassword) {
  const { assertObjectId } = require('../utils/validators');
  assertObjectId(userId, 'userId');
  if (!newPassword || typeof newPassword !== 'string' || newPassword.length < 6) {
    throw badRequest('Mật khẩu mới tối thiểu 6 ký tự.');
  }
  const user = await User.findById(userId).select('+passwordHash');
  if (!user) throw notFound('Không tìm thấy tài khoản.');
  user.passwordHash = await bcrypt.hash(newPassword, 10);
  await user.save();
  return { ok: true, email: user.email };
}

async function deleteUserByAdmin(currentAdminId, targetUserId) {
  const { assertObjectId } = require('../utils/validators');
  assertObjectId(targetUserId, 'userId');
  if (currentAdminId.toString() === targetUserId.toString()) {
    throw conflict('Bạn không thể tự xóa tài khoản quản trị đang đăng nhập.');
  }
  const user = await User.findById(targetUserId);
  if (!user) throw notFound('Không tìm thấy tài khoản.');

  const { Lead } = require('../models/Lead');
  const { Quote } = require('../models/Quote');
  const { Consultation } = require('../models/Consultation');
  const [leadCount, quoteCount, consultCount] = await Promise.all([
    Lead.countDocuments({ $or: [{ assignedTo: targetUserId }, { createdBy: targetUserId }] }),
    Quote.countDocuments({ ownerId: targetUserId }),
    Consultation.countDocuments({ salesId: targetUserId }),
  ]);
  if (leadCount > 0 || quoteCount > 0 || consultCount > 0) {
    throw conflict(
      `Không thể xóa tài khoản vì đang liên kết với ${leadCount} Lead, ${quoteCount} báo giá và ${consultCount} lịch tư vấn.`
    );
  }
  await User.findByIdAndDelete(targetUserId);
}

async function requestPasswordResetDemo(email) {
  const normalized = normalizeEmail(email);
  if (!normalized || !isValidEmail(normalized)) {
    throw badRequest('Vui lòng nhập địa chỉ email hợp lệ.');
  }
  return {
    message:
      'Yêu cầu đặt lại mật khẩu đã được ghi nhận. Trong môi trường demo nội bộ (không gửi email thật), vui lòng liên hệ Quản trị viên (VanThuong) tại mục Quản lý tài khoản để cấp lại mật khẩu mới.',
  };
}

async function listUsers() {
  const users = await User.find().sort({ role: 1, createdAt: 1 });
  return users.map(toSafeUser);
}

module.exports = {
  toSafeUser,
  register,
  login,
  getProfile,
  updateProfile,
  changePassword,
  createUserByAdmin,
  resetPasswordByAdmin,
  deleteUserByAdmin,
  requestPasswordResetDemo,
  listUsers,
};

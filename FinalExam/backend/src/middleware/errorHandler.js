const env = require('../config/env');
const { AppError } = require('../utils/errors');

function errorHandler(err, req, res, _next) {
  let statusCode = err.statusCode || 500;
  let code = err.code || 'INTERNAL_SERVER_ERROR';
  let message = err.message || 'Đã xảy ra lỗi máy chủ. Vui lòng thử lại sau.';

  // Mongoose duplicate key error (e.g., email unique or partial unique index on APPROVED quote)
  if (err.code === 11000) {
    statusCode = 409;
    code = 'CONFLICT';
    if (err.keyPattern && err.keyPattern.email) {
      message = 'Email đã tồn tại trong hệ thống.';
    } else if (err.message && err.message.includes('unique_approved_quote_per_lead')) {
      message = 'Khách hàng này đã có một báo giá được duyệt (APPROVED). Không thể duyệt thêm.';
    } else {
      message = 'Dữ liệu bị trùng lặp với bản ghi đã tồn tại.';
    }
  }

  // Mongoose validation error
  if (err.name === 'ValidationError') {
    statusCode = 400;
    code = 'VALIDATION_ERROR';
    const messages = Object.values(err.errors).map((e) => e.message);
    message = messages.join(' ');
  }

  // Mongoose invalid ObjectId cast error
  if (err.name === 'CastError') {
    statusCode = 400;
    code = 'BAD_REQUEST';
    message = `Giá trị '${err.value}' không hợp lệ cho trường ${err.path}.`;
  }

  // JWT errors
  if (err.name === 'JsonWebTokenError' || err.name === 'TokenExpiredError') {
    statusCode = 401;
    code = 'UNAUTHORIZED';
    message = 'Phiên đăng nhập không hợp lệ hoặc đã hết hạn.';
  }

  // Multer upload errors
  if (err.name === 'MulterError') {
    statusCode = 400;
    code = 'UPLOAD_ERROR';
    message = err.code === 'LIMIT_FILE_SIZE'
      ? 'Kích thước tệp vượt quá giới hạn 5MB.'
      : `Lỗi tải tệp lên: ${err.message}`;
  }

  if (statusCode >= 500 && !(err instanceof AppError)) {
    console.error('[ERROR]', req.method, req.originalUrl, err);
    if (env.IS_PROD) {
      message = 'Đã xảy ra lỗi máy chủ ngoài dự kiến.';
    }
  }

  if (req.originalUrl.startsWith('/api')) {
    const payload = { error: { code, message } };
    if (err.details) payload.error.details = err.details;
    return res.status(statusCode).json(payload);
  }

  return res.status(statusCode).render('pages/error', {
    title: `Lỗi ${statusCode}`,
    statusCode,
    message,
  });
}

function notFoundHandler(req, res) {
  if (req.originalUrl.startsWith('/api')) {
    return res.status(404).json({
      error: {
        code: 'NOT_FOUND',
        message: `Không tìm thấy endpoint: ${req.method} ${req.originalUrl}`,
      },
    });
  }
  return res.status(404).render('pages/error', {
    title: '404 - Không tìm thấy trang',
    statusCode: 404,
    message: 'Trang bạn tìm kiếm không tồn tại hoặc đã được di chuyển.',
  });
}

module.exports = { errorHandler, notFoundHandler };

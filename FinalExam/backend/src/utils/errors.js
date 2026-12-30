class AppError extends Error {
  constructor(statusCode, code, message, details = null) {
    super(message);
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
    this.isOperational = true;
  }
}

const badRequest = (message, details = null) =>
  new AppError(400, 'BAD_REQUEST', message, details);

const unauthorized = (message = 'Chưa đăng nhập hoặc phiên đã hết hạn.') =>
  new AppError(401, 'UNAUTHORIZED', message);

const forbidden = (message = 'Bạn không có quyền thực hiện thao tác này.') =>
  new AppError(403, 'FORBIDDEN', message);

const notFound = (message = 'Không tìm thấy dữ liệu yêu cầu.') =>
  new AppError(404, 'NOT_FOUND', message);

const conflict = (message = 'Thao tác xung đột với trạng thái dữ liệu hiện tại.') =>
  new AppError(409, 'CONFLICT', message);

module.exports = {
  AppError,
  badRequest,
  unauthorized,
  forbidden,
  notFound,
  conflict,
};

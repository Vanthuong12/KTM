const jwt = require('jsonwebtoken');
const env = require('../config/env');
const User = require('../models/User');
const { unauthorized, forbidden } = require('../utils/errors');

function signToken(user) {
  return jwt.sign(
    {
      sub: user._id.toString(),
      role: user.role,
    },
    env.JWT_SECRET,
    { expiresIn: env.JWT_EXPIRES_IN }
  );
}

function extractToken(req) {
  const header = req.headers.authorization;
  if (header && header.startsWith('Bearer ')) {
    const token = header.slice(7).trim();
    if (token) return token;
  }
  if (req.cookies && req.cookies.apexcrm_token) {
    return req.cookies.apexcrm_token;
  }
  return null;
}

async function resolveUserFromToken(token) {
  if (!token) return null;
  try {
    const decoded = jwt.verify(token, env.JWT_SECRET);
    const user = await User.findById(decoded.sub);
    return user || null;
  } catch {
    return null;
  }
}

async function requireAuthApi(req, _res, next) {
  try {
    const token = extractToken(req);
    if (!token) {
      return next(unauthorized('Thiếu mã xác thực (Bearer token).'));
    }
    const user = await resolveUserFromToken(token);
    if (!user) {
      return next(unauthorized('Mã xác thực không hợp lệ hoặc đã hết hạn.'));
    }
    req.user = user;
    return next();
  } catch (err) {
    return next(err);
  }
}

async function requireAuthWeb(req, res, next) {
  try {
    const token = extractToken(req);
    const user = await resolveUserFromToken(token);
    if (!user) {
      if (token) {
        res.clearCookie('apexcrm_token', { httpOnly: true, sameSite: 'lax' });
      }
      return res.redirect('/login');
    }
    req.user = user;
    res.locals.currentUser = user;
    return next();
  } catch {
    res.clearCookie('apexcrm_token', { httpOnly: true, sameSite: 'lax' });
    return res.redirect('/login');
  }
}

function requireRole(...allowedRoles) {
  return (req, _res, next) => {
    if (!req.user) {
      return next(unauthorized());
    }
    if (!allowedRoles.includes(req.user.role)) {
      return next(forbidden('Vai trò của bạn không có quyền thực hiện thao tác này.'));
    }
    return next();
  };
}

function requireRoleWeb(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.redirect('/login');
    }
    if (!allowedRoles.includes(req.user.role)) {
      return res.redirect(req.user.role === 'SALES' ? '/my-quotes' : '/dashboard');
    }
    return next();
  };
}

module.exports = {
  signToken,
  extractToken,
  resolveUserFromToken,
  requireAuthApi,
  requireAuthWeb,
  requireRole,
  requireRoleWeb,
};

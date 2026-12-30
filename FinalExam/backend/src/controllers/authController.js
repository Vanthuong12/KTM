const authService = require('../services/authService');
const env = require('../config/env');

async function register(req, res, next) {
  try {
    const result = await authService.register(req.body || {});
    res.cookie('apexcrm_token', result.token, {
      httpOnly: true,
      secure: env.IS_PROD,
      sameSite: 'lax',
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });
    return res.status(201).json({ data: result });
  } catch (err) {
    return next(err);
  }
}

async function login(req, res, next) {
  try {
    const { rememberMe } = req.body || {};
    const result = await authService.login(req.body || {});
    const maxAge = rememberMe === true || rememberMe === 'true'
      ? 30 * 24 * 60 * 60 * 1000
      : 7 * 24 * 60 * 60 * 1000;
    res.cookie('apexcrm_token', result.token, {
      httpOnly: true,
      secure: env.IS_PROD,
      sameSite: 'lax',
      maxAge,
    });
    return res.status(200).json({ data: result });
  } catch (err) {
    return next(err);
  }
}

async function logout(_req, res) {
  res.clearCookie('apexcrm_token', { httpOnly: true, sameSite: 'lax' });
  return res.status(200).json({ data: { ok: true } });
}

async function forgotPassword(req, res, next) {
  try {
    const result = await authService.requestPasswordResetDemo((req.body || {}).email);
    return res.status(200).json({ data: result });
  } catch (err) {
    return next(err);
  }
}

async function getProfile(req, res, next) {
  try {
    const profile = await authService.getProfile(req.user._id);
    return res.status(200).json({ data: profile });
  } catch (err) {
    return next(err);
  }
}

async function updateProfile(req, res, next) {
  try {
    const avatarUrl = req.file ? `/uploads/${req.file.filename}` : null;
    const profile = await authService.updateProfile(req.user._id, req.body || {}, avatarUrl);
    return res.status(200).json({ data: profile });
  } catch (err) {
    return next(err);
  }
}

async function changePassword(req, res, next) {
  try {
    const result = await authService.changePassword(req.user._id, req.body || {});
    return res.status(200).json({ data: result });
  } catch (err) {
    return next(err);
  }
}

async function listUsers(_req, res, next) {
  try {
    const users = await authService.listUsers();
    return res.status(200).json({ data: users });
  } catch (err) {
    return next(err);
  }
}

async function createUser(req, res, next) {
  try {
    const user = await authService.createUserByAdmin(req.body || {});
    return res.status(201).json({ data: user });
  } catch (err) {
    return next(err);
  }
}

async function resetUserPassword(req, res, next) {
  try {
    const result = await authService.resetPasswordByAdmin(req.params.id, (req.body || {}).newPassword);
    return res.status(200).json({ data: result });
  } catch (err) {
    return next(err);
  }
}

async function deleteUser(req, res, next) {
  try {
    await authService.deleteUserByAdmin(req.user._id, req.params.id);
    return res.status(204).send();
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  register,
  login,
  logout,
  forgotPassword,
  getProfile,
  updateProfile,
  changePassword,
  listUsers,
  createUser,
  resetUserPassword,
  deleteUser,
};

const express = require('express');
const rateLimit = require('express-rate-limit');
const authController = require('../controllers/authController');
const { globalSearch } = require('../services/searchService');
const { getNotifications } = require('../services/dashboardService');
const { requireAuthApi, requireRole } = require('../middleware/auth');
const { uploadCard } = require('../middleware/upload');

const router = express.Router();

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 50,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    error: {
      code: 'TOO_MANY_REQUESTS',
      message: 'Quá nhiều yêu cầu đăng nhập. Vui lòng thử lại sau ít phút.',
    },
  },
});

router.post('/auth/register', loginLimiter, authController.register);
router.post('/auth/login', loginLimiter, authController.login);
router.post('/auth/logout', authController.logout);
router.post('/auth/forgot-password', loginLimiter, authController.forgotPassword);

router.get('/profile', requireAuthApi, authController.getProfile);
router.put('/profile', requireAuthApi, uploadCard.single('avatar'), authController.updateProfile);
router.put('/profile/password', requireAuthApi, authController.changePassword);

router.get('/users', requireAuthApi, requireRole('ADMIN'), authController.listUsers);
router.post('/users', requireAuthApi, requireRole('ADMIN'), authController.createUser);
router.put('/users/:id/password', requireAuthApi, requireRole('ADMIN'), authController.resetUserPassword);
router.delete('/users/:id', requireAuthApi, requireRole('ADMIN'), authController.deleteUser);

router.get('/search', requireAuthApi, async (req, res, next) => {
  try {
    const data = await globalSearch(req.user, req.query.q || '');
    return res.status(200).json({ data });
  } catch (err) {
    return next(err);
  }
});

router.get('/notifications', requireAuthApi, async (req, res, next) => {
  try {
    const data = await getNotifications(req.user);
    return res.status(200).json({ data });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;

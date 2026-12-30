const express = require('express');
const webController = require('../controllers/webController');
const { extractToken, resolveUserFromToken, requireAuthWeb, requireRoleWeb } = require('../middleware/auth');

const router = express.Router();

router.get('/', async (req, res) => {
  const token = extractToken(req);
  if (token) {
    const user = await resolveUserFromToken(token);
    if (user) {
      return res.redirect(user.role === 'ADMIN' ? '/dashboard' : '/my-quotes');
    }
    res.clearCookie('apexcrm_token', { httpOnly: true, sameSite: 'lax' });
  }
  return res.redirect('/login');
});

// Public auth & PWA pages
router.get('/login', webController.renderLogin);
router.get('/register', webController.renderRegister);
router.get('/forgot-password', webController.renderForgotPassword);
router.get('/logout', webController.handleLogout);
router.get('/offline', webController.renderOffline);

// Authenticated routes (with live sidebar badge counts)
const authStack = [requireAuthWeb, webController.injectNavBadges];
const adminStack = [...authStack, requireRoleWeb('ADMIN')];

router.get('/dashboard', ...adminStack, webController.renderDashboard);
router.get('/leads', ...authStack, webController.renderLeads);
router.get('/leads/new', ...authStack, webController.renderLeadNew);
router.get('/leads/:id/edit', ...authStack, webController.renderLeadEdit);
router.get('/leads/:id', ...authStack, webController.renderLeadDetail);
router.get('/customers', ...authStack, webController.renderCustomers);
router.get('/pipeline', ...authStack, webController.renderPipeline);
router.get('/sales-team', ...adminStack, webController.renderSalesTeam);
router.get('/quotes', ...adminStack, webController.renderQuotes);
router.get('/quotes/:id', ...authStack, webController.renderQuoteDetail);
router.get('/consultations', ...authStack, webController.renderConsultations);
router.get('/my-quotes', ...authStack, webController.renderMyQuotes);
router.get('/reports', ...adminStack, webController.renderReports);
router.get('/notifications', ...authStack, webController.renderNotifications);
router.get('/accounts', ...adminStack, webController.renderAccounts);
router.get('/profile', ...authStack, webController.renderProfile);
router.get('/settings', ...adminStack, webController.renderSettings);

module.exports = router;

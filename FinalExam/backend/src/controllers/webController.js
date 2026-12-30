const leadService = require('../services/leadService');
const quoteService = require('../services/quoteService');
const consultationService = require('../services/consultationService');
const dashboardService = require('../services/dashboardService');
const authService = require('../services/authService');
const { extractToken, resolveUserFromToken } = require('../middleware/auth');
const { LEAD_STAGES, LEAD_SOURCES } = require('../models/Lead');
const { QUOTE_STATUSES } = require('../models/Quote');
const { CONSULTATION_STATUSES, MEETING_TYPES } = require('../models/Consultation');

function paginate(items, rawPage, rawLimit = 8) {
  const total = items.length;
  const limit = Math.max(1, Math.min(50, Number(rawLimit) || 8));
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const page = Math.max(1, Math.min(totalPages, Number(rawPage) || 1));
  const start = (page - 1) * limit;
  return {
    rows: items.slice(start, start + limit),
    pagination: {
      page,
      limit,
      total,
      totalPages,
      hasPrev: page > 1,
      hasNext: page < totalPages,
      from: total === 0 ? 0 : start + 1,
      to: Math.min(total, start + limit),
    },
  };
}

async function injectNavBadges(req, res, next) {
  try {
    res.locals.navBadges = await dashboardService.getNavBadgeCounts(req.user);
  } catch {
    res.locals.navBadges = { pendingQuotes: 0, upcomingConsults: 0, alertsTotal: 0 };
  }
  return next();
}

async function renderLogin(req, res) {
  const token = extractToken(req);
  if (token) {
    const user = await resolveUserFromToken(token);
    if (user) {
      return res.redirect(user.role === 'ADMIN' ? '/dashboard' : '/my-quotes');
    }
    res.clearCookie('apexcrm_token', { httpOnly: true, sameSite: 'lax' });
  }
  return res.render('pages/login', { title: 'Đăng nhập | ApexCRM' });
}

async function renderRegister(req, res) {
  const token = extractToken(req);
  if (token) {
    const user = await resolveUserFromToken(token);
    if (user) {
      return res.redirect(user.role === 'ADMIN' ? '/dashboard' : '/my-quotes');
    }
    res.clearCookie('apexcrm_token', { httpOnly: true, sameSite: 'lax' });
  }
  return res.render('pages/register', { title: 'Đăng ký tài khoản | ApexCRM' });
}

function renderForgotPassword(_req, res) {
  return res.render('pages/forgot-password', { title: 'Quên mật khẩu | ApexCRM' });
}

function handleLogout(_req, res) {
  res.clearCookie('apexcrm_token', { httpOnly: true, sameSite: 'lax' });
  return res.redirect('/login');
}

async function renderDashboard(req, res, next) {
  try {
    const data = await dashboardService.getAdminDashboard();
    return res.render('pages/dashboard', {
      title: 'Tổng quan kinh doanh | ApexCRM',
      activeNav: 'dashboard',
      dashboard: data,
    });
  } catch (err) {
    return next(err);
  }
}

async function renderLeads(req, res, next) {
  try {
    const [allLeads, users] = await Promise.all([
      leadService.listLeads(req.user, req.query),
      req.user.role === 'ADMIN' ? authService.listUsers() : Promise.resolve([]),
    ]);
    const { rows, pagination } = paginate(allLeads, req.query.page, req.query.limit || 8);
    return res.render('pages/leads', {
      title: 'Khách hàng tiềm năng | ApexCRM',
      activeNav: 'leads',
      leads: rows,
      allLeads,
      pagination,
      salesUsers: users.filter((u) => u.role === 'SALES'),
      filters: req.query,
      stages: LEAD_STAGES,
      sources: LEAD_SOURCES,
    });
  } catch (err) {
    return next(err);
  }
}

async function renderCustomers(req, res, next) {
  try {
    const query = { ...req.query, stage: 'WON' };
    const allCustomers = await leadService.listLeads(req.user, query);
    const { rows, pagination } = paginate(allCustomers, req.query.page, req.query.limit || 8);
    const totalRevenue = allCustomers.reduce(
      (sum, c) => sum + (c.approvedAmount || c.estimatedValue || 0),
      0
    );
    return res.render('pages/customers', {
      title: 'Quản lý khách hàng | ApexCRM',
      activeNav: 'customers',
      customers: rows,
      totalRevenue,
      pagination,
      filters: req.query,
      sources: LEAD_SOURCES,
    });
  } catch (err) {
    return next(err);
  }
}

async function renderPipeline(req, res, next) {
  try {
    const [leads, users] = await Promise.all([
      leadService.listLeads(req.user, req.query),
      req.user.role === 'ADMIN' ? authService.listUsers() : Promise.resolve([]),
    ]);
    const totalPipeline = leads
      .filter((l) => l.stage !== 'LOST')
      .reduce((sum, l) => sum + (Number(l.estimatedValue) || 0), 0);
    return res.render('pages/pipeline', {
      title: 'Phễu cơ hội bán hàng | ApexCRM',
      activeNav: 'pipeline',
      leads,
      totalPipeline,
      salesUsers: users.filter((u) => u.role === 'SALES'),
      filters: req.query,
      stages: LEAD_STAGES,
      sources: LEAD_SOURCES,
    });
  } catch (err) {
    return next(err);
  }
}

async function renderSalesTeam(req, res, next) {
  try {
    const data = await dashboardService.getAdminDashboard();
    return res.render('pages/sales-team', {
      title: 'Nhân viên kinh doanh | ApexCRM',
      activeNav: 'sales-team',
      reps: data.leaderboard,
      kpis: data.kpis,
    });
  } catch (err) {
    return next(err);
  }
}

async function renderLeadNew(req, res, next) {
  try {
    const users = req.user.role === 'ADMIN' ? await authService.listUsers() : [];
    return res.render('pages/lead-form', {
      title: 'Thêm khách hàng tiềm năng | ApexCRM',
      activeNav: 'leads',
      lead: null,
      salesUsers: users.filter((u) => u.role === 'SALES'),
      stages: LEAD_STAGES,
      sources: LEAD_SOURCES,
    });
  } catch (err) {
    return next(err);
  }
}

async function renderLeadEdit(req, res, next) {
  try {
    const [lead, users] = await Promise.all([
      leadService.getLeadById(req.user, req.params.id),
      req.user.role === 'ADMIN' ? authService.listUsers() : Promise.resolve([]),
    ]);
    return res.render('pages/lead-form', {
      title: `Chỉnh sửa: ${lead.fullName} | ApexCRM`,
      activeNav: 'leads',
      lead,
      salesUsers: users.filter((u) => u.role === 'SALES'),
      stages: LEAD_STAGES,
      sources: LEAD_SOURCES,
    });
  } catch (err) {
    return next(err);
  }
}

async function renderLeadDetail(req, res, next) {
  try {
    const lead = await leadService.getLeadById(req.user, req.params.id);
    const [quotes, consultations] = await Promise.all([
      quoteService.listQuotes(req.user, { leadId: req.params.id }),
      consultationService.listConsultations(req.user, { leadId: req.params.id }),
    ]);
    return res.render('pages/lead-detail', {
      title: `${lead.fullName} - ${lead.company} | ApexCRM`,
      activeNav: lead.stage === 'WON' ? 'customers' : 'leads',
      lead,
      quotes,
      consultations,
      stages: LEAD_STAGES,
      meetingTypes: MEETING_TYPES,
    });
  } catch (err) {
    return next(err);
  }
}

async function renderQuotes(req, res, next) {
  try {
    const allQuotes = await quoteService.listQuotes(req.user, req.query);
    const { rows, pagination } = paginate(allQuotes, req.query.page, req.query.limit || 8);
    return res.render('pages/quotes', {
      title: 'Quản lý báo giá | ApexCRM',
      activeNav: 'quotes',
      quotes: rows,
      pagination,
      filters: req.query,
      statuses: QUOTE_STATUSES.filter((s) => s !== 'DRAFT'),
    });
  } catch (err) {
    return next(err);
  }
}

async function renderQuoteDetail(req, res, next) {
  try {
    const quote = await quoteService.getQuoteById(req.user, req.params.id);
    return res.render('pages/quote-detail', {
      title: `Báo giá ${quote.quoteCode} | ApexCRM`,
      activeNav: req.user.role === 'ADMIN' ? 'quotes' : 'my-quotes',
      quote,
    });
  } catch (err) {
    return next(err);
  }
}

async function renderConsultations(req, res, next) {
  try {
    const [allConsultations, leads] = await Promise.all([
      consultationService.listConsultations(req.user, req.query),
      leadService.listLeads(req.user, {}),
    ]);
    const { rows, pagination } = paginate(allConsultations, req.query.page, req.query.limit || 8);
    return res.render('pages/consultations', {
      title: 'Lịch tư vấn & Gặp gỡ | ApexCRM',
      activeNav: 'consultations',
      consultations: rows,
      pagination,
      leads,
      filters: req.query,
      statuses: CONSULTATION_STATUSES,
      meetingTypes: MEETING_TYPES,
    });
  } catch (err) {
    return next(err);
  }
}

async function renderMyQuotes(req, res, next) {
  try {
    const [allQuotes, leads, summary] = await Promise.all([
      quoteService.listQuotes(req.user, req.query),
      leadService.listLeads(req.user, {}),
      dashboardService.getSalesSummary(req.user),
    ]);
    const { rows, pagination } = paginate(allQuotes, req.query.page, req.query.limit || 8);
    return res.render('pages/my-quotes', {
      title: 'Không gian Sales của tôi | ApexCRM',
      activeNav: 'my-quotes',
      quotes: rows,
      pagination,
      leads,
      summary,
      filters: req.query,
      statuses: QUOTE_STATUSES,
    });
  } catch (err) {
    return next(err);
  }
}

async function renderReports(req, res, next) {
  try {
    const data = await dashboardService.getAdminDashboard();
    return res.render('pages/reports', {
      title: 'Báo cáo & Thống kê | ApexCRM',
      activeNav: 'reports',
      report: data,
    });
  } catch (err) {
    return next(err);
  }
}

async function renderNotifications(req, res, next) {
  try {
    const notifications = await dashboardService.getNotifications(req.user);
    return res.render('pages/notifications', {
      title: 'Thông báo hệ thống | ApexCRM',
      activeNav: 'notifications',
      notifications,
    });
  } catch (err) {
    return next(err);
  }
}

async function renderAccounts(req, res, next) {
  try {
    const allUsers = await authService.listUsers();
    const q = (req.query.q || '').trim().toLowerCase();
    const roleFilter = req.query.role || '';
    const filtered = allUsers.filter((u) => {
      if (roleFilter && u.role !== roleFilter) return false;
      if (q && !u.name.toLowerCase().includes(q) && !u.email.toLowerCase().includes(q)) return false;
      return true;
    });
    const { rows, pagination } = paginate(filtered, req.query.page, req.query.limit || 8);
    return res.render('pages/accounts', {
      title: 'Quản lý tài khoản | ApexCRM',
      activeNav: 'accounts',
      users: rows,
      totalUsers: allUsers.length,
      pagination,
      filters: req.query,
    });
  } catch (err) {
    return next(err);
  }
}

async function renderProfile(req, res, next) {
  try {
    const profile = await authService.getProfile(req.user._id);
    return res.render('pages/profile', {
      title: 'Hồ sơ cá nhân | ApexCRM',
      activeNav: 'profile',
      profile,
    });
  } catch (err) {
    return next(err);
  }
}

async function renderSettings(req, res, next) {
  try {
    const stats = await dashboardService.getSystemStats();
    return res.render('pages/settings', {
      title: 'Cài đặt hệ thống | ApexCRM',
      activeNav: 'settings',
      stats,
    });
  } catch (err) {
    return next(err);
  }
}

function renderOffline(_req, res) {
  return res.render('pages/offline', {
    title: 'Đang ngoại tuyến | ApexCRM',
  });
}

module.exports = {
  injectNavBadges,
  renderLogin,
  renderRegister,
  renderForgotPassword,
  handleLogout,
  renderDashboard,
  renderLeads,
  renderCustomers,
  renderPipeline,
  renderSalesTeam,
  renderLeadNew,
  renderLeadEdit,
  renderLeadDetail,
  renderQuotes,
  renderQuoteDetail,
  renderConsultations,
  renderMyQuotes,
  renderReports,
  renderNotifications,
  renderAccounts,
  renderProfile,
  renderSettings,
  renderOffline,
};

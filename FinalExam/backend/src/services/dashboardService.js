const mongoose = require('mongoose');
const { Lead, LEAD_STAGES, LEAD_SOURCES } = require('../models/Lead');
const { Quote } = require('../models/Quote');
const { Consultation } = require('../models/Consultation');
const User = require('../models/User');

function buildLast6MonthsBuckets() {
  const buckets = [];
  const now = new Date();
  for (let i = 5; i >= 0; i -= 1) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    const label = `T${d.getMonth() + 1}/${d.getFullYear()}`;
    buckets.push({ key, label, revenue: 0, deals: 0 });
  }
  return buckets;
}

async function getAdminDashboard() {
  const now = new Date();
  const sixMonthsAgo = new Date(now.getFullYear(), now.getMonth() - 5, 1);

  const [
    totalLeads,
    stageAgg,
    sourceAgg,
    quoteStatusAgg,
    pipelineValueAgg,
    wonRevenueAgg,
    totalUpcomingCount,
    upcomingConsultations,
    pendingQuotes,
    salesReps,
    approvedBySales,
    leadsBySales,
    quotesBySales,
    consultsBySales,
    monthlyApprovedAgg,
    monthlyLeadsAgg,
    totalCustomersWon,
  ] = await Promise.all([
    Lead.countDocuments({ isActive: true }),
    Lead.aggregate([{ $group: { _id: '$stage', count: { $sum: 1 }, value: { $sum: '$estimatedValue' } } }]),
    Lead.aggregate([{ $group: { _id: '$source', count: { $sum: 1 }, value: { $sum: '$estimatedValue' } } }]),
    Quote.aggregate([
      { $match: { status: { $in: ['SUBMITTED', 'APPROVED', 'REJECTED'] } } },
      { $group: { _id: '$status', count: { $sum: 1 }, total: { $sum: '$totalAmount' } } },
    ]),
    Lead.aggregate([
      { $match: { stage: { $nin: ['LOST'] }, isActive: true } },
      { $group: { _id: null, total: { $sum: '$estimatedValue' } } },
    ]),
    Quote.aggregate([
      { $match: { status: 'APPROVED' } },
      { $group: { _id: null, total: { $sum: '$totalAmount' } } },
    ]),
    Consultation.countDocuments({ status: 'PLANNED', scheduledAt: { $gte: new Date(Date.now() - 3600 * 1000) } }),
    Consultation.find({ status: 'PLANNED', scheduledAt: { $gte: new Date(Date.now() - 3600 * 1000) } })
      .populate('leadId', 'fullName company phone')
      .populate('salesId', 'name avatarUrl')
      .sort({ scheduledAt: 1 })
      .limit(6),
    Quote.find({ status: 'SUBMITTED' })
      .populate('leadId', 'fullName company')
      .populate('ownerId', 'name avatarUrl')
      .sort({ updatedAt: -1 })
      .limit(6),
    User.find({ role: 'SALES' }).select('name email phone avatarUrl department createdAt'),
    Quote.aggregate([
      { $match: { status: 'APPROVED' } },
      { $group: { _id: '$ownerId', wonCount: { $sum: 1 }, revenue: { $sum: '$totalAmount' } } },
    ]),
    Lead.aggregate([
      { $match: { assignedTo: { $ne: null } } },
      {
        $group: {
          _id: '$assignedTo',
          leadsCount: { $sum: 1 },
          pipelineValue: { $sum: { $cond: [{ $ne: ['$stage', 'LOST'] }, '$estimatedValue', 0] } },
          wonLeads: { $sum: { $cond: [{ $eq: ['$stage', 'WON'] }, 1, 0] } },
        },
      },
    ]),
    Quote.aggregate([
      { $match: { status: { $in: ['SUBMITTED', 'APPROVED', 'REJECTED'] } } },
      { $group: { _id: '$ownerId', quotesSubmitted: { $sum: 1 } } },
    ]),
    Consultation.aggregate([
      {
        $group: {
          _id: '$salesId',
          totalConsults: { $sum: 1 },
          doneConsults: { $sum: { $cond: [{ $eq: ['$status', 'DONE'] }, 1, 0] } },
          plannedConsults: { $sum: { $cond: [{ $eq: ['$status', 'PLANNED'] }, 1, 0] } },
        },
      },
    ]),
    Quote.aggregate([
      {
        $match: {
          status: 'APPROVED',
          $or: [{ reviewedAt: { $gte: sixMonthsAgo } }, { updatedAt: { $gte: sixMonthsAgo } }],
        },
      },
      {
        $addFields: {
          effectiveDate: { $ifNull: ['$reviewedAt', '$updatedAt'] },
        },
      },
      {
        $group: {
          _id: {
            year: { $year: { date: '$effectiveDate', timezone: 'Asia/Ho_Chi_Minh' } },
            month: { $month: { date: '$effectiveDate', timezone: 'Asia/Ho_Chi_Minh' } },
          },
          revenue: { $sum: '$totalAmount' },
          deals: { $sum: 1 },
        },
      },
    ]),
    Lead.aggregate([
      { $match: { createdAt: { $gte: sixMonthsAgo } } },
      {
        $group: {
          _id: {
            year: { $year: { date: '$createdAt', timezone: 'Asia/Ho_Chi_Minh' } },
            month: { $month: { date: '$createdAt', timezone: 'Asia/Ho_Chi_Minh' } },
          },
          count: { $sum: 1 },
        },
      },
    ]),
    Lead.countDocuments({ stage: 'WON' }),
  ]);

  const leadsByStage = {};
  const valueByStage = {};
  for (const s of LEAD_STAGES) {
    leadsByStage[s] = 0;
    valueByStage[s] = 0;
  }
  for (const row of stageAgg) {
    leadsByStage[row._id] = row.count;
    valueByStage[row._id] = row.value;
  }

  const leadsBySource = {};
  const valueBySource = {};
  for (const src of LEAD_SOURCES) {
    leadsBySource[src] = 0;
    valueBySource[src] = 0;
  }
  for (const row of sourceAgg) {
    leadsBySource[row._id] = row.count;
    valueBySource[row._id] = row.value;
  }

  const quotesByStatus = { SUBMITTED: 0, APPROVED: 0, REJECTED: 0 };
  for (const row of quoteStatusAgg) quotesByStatus[row._id] = row.count;

  const monthlyRevenue = buildLast6MonthsBuckets();
  const bucketMap = new Map(monthlyRevenue.map((b) => [b.key, b]));
  for (const row of monthlyApprovedAgg) {
    const key = `${row._id.year}-${String(row._id.month).padStart(2, '0')}`;
    const b = bucketMap.get(key);
    if (b) {
      b.revenue = row.revenue;
      b.deals = row.deals;
    }
  }
  const monthlyLeads = buildLast6MonthsBuckets().map((b) => ({ ...b, count: 0 }));
  const leadBucketMap = new Map(monthlyLeads.map((b) => [b.key, b]));
  for (const row of monthlyLeadsAgg) {
    const key = `${row._id.year}-${String(row._id.month).padStart(2, '0')}`;
    const b = leadBucketMap.get(key);
    if (b) b.count = row.count;
  }

  const salesPerfMap = new Map(approvedBySales.map((r) => [r._id.toString(), r]));
  const salesLeadMap = new Map(leadsBySales.map((r) => [r._id.toString(), r]));
  const salesQuoteMap = new Map(quotesBySales.map((r) => [r._id.toString(), r]));
  const salesConsultMap = new Map(consultsBySales.map((r) => [r._id.toString(), r]));

  const leaderboard = salesReps
    .map((rep) => {
      const id = rep._id.toString();
      const perf = salesPerfMap.get(id);
      const lstat = salesLeadMap.get(id);
      const qstat = salesQuoteMap.get(id);
      const cstat = salesConsultMap.get(id);
      const leadsCount = lstat ? lstat.leadsCount : 0;
      const wonLeads = lstat ? lstat.wonLeads : 0;
      return {
        id,
        name: rep.name,
        email: rep.email,
        phone: rep.phone || '',
        department: rep.department || 'Phòng Kinh doanh B2B',
        avatarUrl: rep.avatarUrl,
        createdAt: rep.createdAt,
        wonCount: perf ? perf.wonCount : 0,
        revenue: perf ? perf.revenue : 0,
        leadsCount,
        pipelineValue: lstat ? lstat.pipelineValue : 0,
        quotesSubmitted: qstat ? qstat.quotesSubmitted : 0,
        doneConsults: cstat ? cstat.doneConsults : 0,
        plannedConsults: cstat ? cstat.plannedConsults : 0,
        totalConsults: cstat ? cstat.totalConsults : 0,
        conversionRate: leadsCount > 0 ? Math.round((wonLeads / leadsCount) * 1000) / 10 : 0,
      };
    })
    .sort((a, b) => b.revenue - a.revenue || b.leadsCount - a.leadsCount);

  const conversionRate =
    totalLeads > 0 ? Math.round(((leadsByStage.WON || 0) / totalLeads) * 1000) / 10 : 0;

  // Conversion rates across each funnel stage relative to total leads
  const conversionByStage = LEAD_STAGES.filter((s) => s !== 'LOST').map((stage) => {
    const count = leadsByStage[stage] || 0;
    const rate = totalLeads > 0 ? Math.round((count / totalLeads) * 1000) / 10 : 0;
    return { stage, count, rate, value: valueByStage[stage] || 0 };
  });

  return {
    kpis: {
      totalLeads,
      totalCustomersWon,
      pipelineValue: pipelineValueAgg[0]?.total || 0,
      wonRevenue: wonRevenueAgg[0]?.total || 0,
      pendingQuotesCount: quotesByStatus.SUBMITTED || 0,
      upcomingConsultationsCount: totalUpcomingCount,
      conversionRate,
      salesRepsCount: salesReps.length,
    },
    leadsByStage,
    valueByStage,
    leadsBySource,
    valueBySource,
    quotesByStatus,
    monthlyRevenue,
    monthlyLeads,
    conversionByStage,
    upcomingConsultations,
    pendingQuotes,
    leaderboard,
  };
}

async function getSalesSummary(user) {
  const uid = user._id;
  const [myLeadsCount, myQuotesAgg, upcomingConsultations] = await Promise.all([
    Lead.countDocuments({ $or: [{ assignedTo: uid }, { createdBy: uid }] }),
    Quote.aggregate([
      { $match: { ownerId: uid } },
      { $group: { _id: '$status', count: { $sum: 1 }, total: { $sum: '$totalAmount' } } },
    ]),
    Consultation.countDocuments({
      salesId: uid,
      status: 'PLANNED',
      scheduledAt: { $gte: new Date(Date.now() - 3600 * 1000) },
    }),
  ]);

  const quotesByStatus = { DRAFT: 0, SUBMITTED: 0, APPROVED: 0, REJECTED: 0 };
  let approvedRevenue = 0;
  for (const row of myQuotesAgg) {
    quotesByStatus[row._id] = row.count;
    if (row._id === 'APPROVED') approvedRevenue = row.total;
  }

  return {
    myLeadsCount,
    quotesByStatus,
    approvedRevenue,
    upcomingConsultations,
  };
}

async function getNotifications(user) {
  const items = [];
  const now = new Date();
  const next72h = new Date(now.getTime() + 72 * 3600 * 1000);
  const last7d = new Date(now.getTime() - 7 * 24 * 3600 * 1000);

  if (user.role === 'ADMIN') {
    const [pendingQuotes, soonConsults, recentLeads] = await Promise.all([
      Quote.find({ status: 'SUBMITTED' })
        .populate('leadId', 'company')
        .populate('ownerId', 'name')
        .sort({ updatedAt: -1 })
        .limit(10),
      Consultation.find({ status: 'PLANNED', scheduledAt: { $gte: now, $lte: next72h } })
        .populate('leadId', 'fullName company')
        .sort({ scheduledAt: 1 })
        .limit(10),
      Lead.find({ createdAt: { $gte: last7d } }).sort({ createdAt: -1 }).limit(8),
    ]);

    for (const q of pendingQuotes) {
      items.push({
        type: 'QUOTE_PENDING',
        severity: 'warning',
        title: `Báo giá ${q.quoteCode} đang chờ duyệt`,
        detail: `${q.ownerId ? q.ownerId.name : 'Sales'} gửi cho ${q.leadId ? q.leadId.company : 'Khách hàng'}`,
        href: `/quotes/${q._id}`,
        time: q.updatedAt,
      });
    }
    for (const c of soonConsults) {
      items.push({
        type: 'CONSULT_SOON',
        severity: 'info',
        title: `Lịch tư vấn sắp tới: ${c.title}`,
        detail: `${c.leadId ? c.leadId.fullName : '—'} · ${c.location}`,
        href: '/consultations',
        time: c.scheduledAt,
      });
    }
    for (const l of recentLeads) {
      items.push({
        type: 'LEAD_NEW',
        severity: 'success',
        title: `Khách hàng tiềm năng mới: ${l.fullName}`,
        detail: l.company,
        href: `/leads/${l._id}`,
        time: l.createdAt,
      });
    }
  } else {
    const [reviewedQuotes, soonConsults] = await Promise.all([
      Quote.find({ ownerId: user._id, status: { $in: ['APPROVED', 'REJECTED'] } })
        .populate('leadId', 'company')
        .sort({ reviewedAt: -1, updatedAt: -1 })
        .limit(10),
      Consultation.find({ salesId: user._id, status: 'PLANNED', scheduledAt: { $gte: now, $lte: next72h } })
        .populate('leadId', 'fullName')
        .sort({ scheduledAt: 1 })
        .limit(10),
    ]);

    for (const q of reviewedQuotes) {
      items.push({
        type: q.status === 'APPROVED' ? 'QUOTE_APPROVED' : 'QUOTE_REJECTED',
        severity: q.status === 'APPROVED' ? 'success' : 'danger',
        title:
          q.status === 'APPROVED'
            ? `Báo giá ${q.quoteCode} đã được duyệt`
            : `Báo giá ${q.quoteCode} bị từ chối`,
        detail: q.reviewNote || (q.leadId ? q.leadId.company : ''),
        href: `/quotes/${q._id}`,
        time: q.reviewedAt || q.updatedAt,
      });
    }
    for (const c of soonConsults) {
      items.push({
        type: 'CONSULT_SOON',
        severity: 'info',
        title: `Lịch hẹn sắp diễn ra: ${c.title}`,
        detail: c.leadId ? c.leadId.fullName : '',
        href: '/consultations',
        time: c.scheduledAt,
      });
    }
  }

  return items.sort((a, b) => new Date(b.time) - new Date(a.time));
}

async function getNavBadgeCounts(user) {
  if (!user) return { pendingQuotes: 0, upcomingConsults: 0, alertsTotal: 0 };
  const now = new Date();
  const next72h = new Date(now.getTime() + 72 * 3600 * 1000);
  if (user.role === 'ADMIN') {
    const [pendingQuotes, upcomingConsults] = await Promise.all([
      Quote.countDocuments({ status: 'SUBMITTED' }),
      Consultation.countDocuments({ status: 'PLANNED', scheduledAt: { $gte: now, $lte: next72h } }),
    ]);
    return { pendingQuotes, upcomingConsults, alertsTotal: pendingQuotes + upcomingConsults };
  }
  const upcomingConsults = await Consultation.countDocuments({
    salesId: user._id,
    status: 'PLANNED',
    scheduledAt: { $gte: now, $lte: next72h },
  });
  return { pendingQuotes: 0, upcomingConsults, alertsTotal: upcomingConsults };
}

async function getSystemStats() {
  const [users, leads, quotes, consultations] = await Promise.all([
    User.countDocuments(),
    Lead.countDocuments(),
    Quote.countDocuments(),
    Consultation.countDocuments(),
  ]);
  return {
    dbName: mongoose.connection.name,
    dbState: mongoose.connection.readyState === 1 ? 'Đang kết nối (Healthy)' : 'Gián đoạn',
    nodeVersion: process.version,
    uptimeSeconds: Math.floor(process.uptime()),
    collections: { users, leads, quotes, consultations },
  };
}

module.exports = {
  getAdminDashboard,
  getSalesSummary,
  getNotifications,
  getNavBadgeCounts,
  getSystemStats,
};

const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');
const connectDatabase = require('./config/db');
const env = require('./config/env');
const User = require('./models/User');
const { Lead } = require('./models/Lead');
const { Quote } = require('./models/Quote');
const { Consultation } = require('./models/Consultation');

function daysFromNow(days, hour = 9, minute = 0) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  d.setHours(hour, minute, 0, 0);
  return d;
}

async function runSeed({ clearExisting = true } = {}) {
  if (clearExisting) {
    console.log('[SEED] Clearing existing collections...');
    await Promise.all([
      Consultation.deleteMany({}),
      Quote.deleteMany({}),
      Lead.deleteMany({}),
      User.deleteMany({}),
    ]);
  }

  // Ensure indexes (including partial unique index on APPROVED quote per lead)
  await Promise.all([User.syncIndexes(), Lead.syncIndexes(), Quote.syncIndexes(), Consultation.syncIndexes()]);

  console.log('[SEED] Creating demo users...');
  const [adminHash, salesHash] = await Promise.all([
    bcrypt.hash(env.SEED_ADMIN_PASSWORD, 10),
    bcrypt.hash(env.SEED_SALES_PASSWORD, 10),
  ]);

  const [admin, salesA, salesB] = await User.create([
    {
      name: env.SEED_ADMIN_NAME,
      email: env.SEED_ADMIN_EMAIL,
      passwordHash: adminHash,
      role: 'ADMIN',
      phone: '0901 234 567',
      department: 'Giám đốc Kinh doanh',
      avatarUrl: '/images/avatar-admin.jpg',
    },
    {
      name: 'Trần Thảo Vy',
      email: 'vy.tran@apexcrm.vn',
      passwordHash: salesHash,
      role: 'SALES',
      phone: '0912 345 678',
      department: 'Khối Khách hàng Doanh nghiệp',
      avatarUrl: '/images/avatar-sales-1.jpg',
    },
    {
      name: 'Lê Hoàng Nam',
      email: 'nam.le@apexcrm.vn',
      passwordHash: salesHash,
      role: 'SALES',
      phone: '0987 654 321',
      department: 'Khối SMB & Tăng trưởng',
      avatarUrl: '/images/avatar-sales-2.jpg',
    },
  ]);

  console.log('[SEED] Creating realistic B2B leads...');
  const leads = await Lead.create([
    {
      fullName: 'Phạm Quốc Huy',
      company: 'Công ty Cổ phần Logistics Đông Nam',
      email: 'huy.pham@dongnamlogistics.example.vn',
      phone: '0903 111 222',
      source: 'REFERRAL',
      stage: 'WON',
      estimatedValue: 285000000,
      assignedTo: salesA._id,
      createdBy: admin._id,
      notes: 'Cần triển khai hệ thống CRM quản lý 40 nhân viên kinh doanh vận tải biển & nội địa.',
    },
    {
      fullName: 'Nguyễn Lan Anh',
      company: 'Tập đoàn Bán lẻ Sao Mai',
      email: 'lananh@saomairetail.example.vn',
      phone: '0908 222 333',
      source: 'EVENT',
      stage: 'PROPOSAL',
      estimatedValue: 190000000,
      assignedTo: salesA._id,
      createdBy: admin._id,
      notes: 'Gặp tại hội thảo Chuyển đổi số 2026. Quan tâm tích hợp Zalo OA & báo giá tự động.',
    },
    {
      fullName: 'Võ Thành Đạt',
      company: 'Công ty TNHH Thiết bị Y tế An Khang',
      email: 'dat.vo@ankhangmed.example.vn',
      phone: '0918 333 444',
      source: 'WEBSITE',
      stage: 'PROPOSAL',
      estimatedValue: 145000000,
      assignedTo: salesB._id,
      createdBy: admin._id,
      notes: 'Đăng ký demo qua landing page. Đang so sánh gói Standard và Enterprise.',
    },
    {
      fullName: 'Đỗ Hải Yến',
      company: 'Hệ thống Giáo dục BrightFuture',
      email: 'yen.do@brightfuture.example.vn',
      phone: '0932 444 555',
      source: 'SOCIAL',
      stage: 'QUALIFIED',
      estimatedValue: 95000000,
      assignedTo: salesA._id,
      createdBy: salesA._id,
      notes: 'Chuỗi 6 trung tâm ngoại ngữ, cần quản lý phễu tuyển sinh học viên mới.',
    },
    {
      fullName: 'Bùi Đức Anh',
      company: 'Công ty Xây dựng & Nội thất Hoàng Gia',
      email: 'anh.bui@hoanggiaconst.example.vn',
      phone: '0945 555 666',
      source: 'COLD_CALL',
      stage: 'CONTACTED',
      estimatedValue: 120000000,
      assignedTo: salesB._id,
      createdBy: salesB._id,
      notes: 'Đã trao đổi qua điện thoại, hẹn gửi tài liệu năng lực và gặp trực tiếp tuần tới.',
    },
    {
      fullName: 'Hoàng Thu Trang',
      company: 'Công ty Du lịch & Lữ hành Việt Xanh',
      email: 'trang.hoang@vietxanhtour.example.vn',
      phone: '0977 666 777',
      source: 'WEBSITE',
      stage: 'NEW',
      estimatedValue: 68000000,
      assignedTo: salesA._id,
      createdBy: admin._id,
      notes: 'Khách vừa để lại form tư vấn gói quản lý đoàn tour doanh nghiệp.',
    },
    {
      fullName: 'Trương Gia Bảo',
      company: 'Nhà máy Cơ khí Chính xác Tân Tiến',
      email: 'bao.truong@tantienmech.example.vn',
      phone: '0909 777 888',
      source: 'REFERRAL',
      stage: 'WON',
      estimatedValue: 162000000,
      assignedTo: salesB._id,
      createdBy: admin._id,
      notes: 'Đã ký hợp đồng triển khai gói CRM Sản xuất & Theo dõi đơn hàng B2B.',
    },
    {
      fullName: 'Lý Ngọc Mai',
      company: 'Chuỗi Spa & Thẩm mỹ Aura',
      email: 'mai.ly@auraspa.example.vn',
      phone: '0916 888 999',
      source: 'SOCIAL',
      stage: 'LOST',
      estimatedValue: 55000000,
      assignedTo: salesB._id,
      createdBy: salesB._id,
      notes: 'Khách tạm hoãn ngân sách CNTT sang quý 3 năm sau.',
    },
    {
      fullName: 'Đặng Minh Triết',
      company: 'Công ty Giải pháp Năng lượng Mặt Trời SolarVN',
      email: 'triet.dang@solarvn.example.vn',
      phone: '0938 102 304',
      source: 'EVENT',
      stage: 'QUALIFIED',
      estimatedValue: 220000000,
      assignedTo: salesA._id,
      createdBy: salesA._id,
      notes: 'Dự án trọng điểm Q1, yêu cầu quy trình duyệt báo giá 2 cấp và ứng dụng di động.',
    },
    {
      fullName: 'Phan Thanh Tú',
      company: 'Công ty Thực phẩm Sạch GreenFarm',
      email: 'tu.phan@greenfarm.example.vn',
      phone: '0966 204 508',
      source: 'WEBSITE',
      stage: 'NEW',
      estimatedValue: 78000000,
      assignedTo: salesB._id,
      createdBy: admin._id,
      notes: 'Cần phần mềm theo dõi đại lý phân phối tại miền Nam.',
    },
  ]);

  console.log('[SEED] Creating quotes...');
  const year = new Date().getFullYear();
  const buildQuote = (data) => {
    const subtotalAmount = data.items.reduce((s, i) => s + i.quantity * i.unitPrice, 0);
    const totalAmount = Math.round(subtotalAmount * (1 - (data.discountPercent || 0) / 100));
    return { ...data, subtotalAmount, totalAmount };
  };

  await Quote.create([
    buildQuote({
      quoteCode: `BG-${year}-0001`,
      leadId: leads[0]._id,
      ownerId: salesA._id,
      title: 'Gói ApexCRM Enterprise cho 40 tài khoản Logistics',
      items: [
        { name: 'Bản quyền ApexCRM Enterprise (40 user / 12 tháng)', quantity: 40, unitPrice: 5500000 },
        { name: 'Triển khai, chuyển đổi dữ liệu & đào tạo nội bộ', quantity: 1, unitPrice: 45000000 },
        { name: 'Tích hợp API ERP kho vận', quantity: 1, unitPrice: 35000000 },
      ],
      discountPercent: 5,
      validUntil: daysFromNow(30),
      notes: 'Thanh toán 50% khi ký hợp đồng, 50% sau nghiệm thu.',
      status: 'APPROVED',
      reviewNote: 'Biên lợi nhuận tốt, đồng ý chiết khấu 5% cho khách hàng chiến lược.',
      reviewedBy: admin._id,
      reviewedAt: daysFromNow(-2, 15, 30),
    }),
    buildQuote({
      quoteCode: `BG-${year}-0002`,
      leadId: leads[6]._id,
      ownerId: salesB._id,
      title: 'Giải pháp CRM Quản lý B2B Tân Tiến',
      items: [
        { name: 'Bản quyền ApexCRM Pro (25 user / 12 tháng)', quantity: 25, unitPrice: 4800000 },
        { name: 'Đào tạo đội ngũ bán hàng & hỗ trợ 24/7', quantity: 1, unitPrice: 42000000 },
      ],
      discountPercent: 0,
      validUntil: daysFromNow(25),
      notes: 'Bao gồm bảo trì miễn phí năm đầu.',
      status: 'APPROVED',
      reviewNote: 'Hợp đồng rõ ràng, đã xác nhận ngân sách khách hàng.',
      reviewedBy: admin._id,
      reviewedAt: daysFromNow(-4, 10, 15),
    }),
    buildQuote({
      quoteCode: `BG-${year}-0003`,
      leadId: leads[1]._id,
      ownerId: salesA._id,
      title: 'Đề xuất hệ thống Sales CRM Tập đoàn Sao Mai',
      items: [
        { name: 'Bản quyền ApexCRM Pro (30 user / 12 tháng)', quantity: 30, unitPrice: 5000000 },
        { name: 'Module tự động hóa báo giá & Zalo OA', quantity: 1, unitPrice: 50000000 },
      ],
      discountPercent: 5,
      validUntil: daysFromNow(14),
      notes: 'Đang chờ Giám đốc Kinh doanh phê duyệt để gửi bản PDF chính thức.',
      status: 'SUBMITTED',
    }),
    buildQuote({
      quoteCode: `BG-${year}-0004`,
      leadId: leads[2]._id,
      ownerId: salesB._id,
      title: 'Báo giá ApexCRM gói Standard - An Khang Med',
      items: [
        { name: 'Bản quyền ApexCRM Standard (20 user / 12 tháng)', quantity: 20, unitPrice: 4500000 },
        { name: 'Thiết lập quy trình & nhập dữ liệu bệnh viện', quantity: 1, unitPrice: 55000000 },
      ],
      discountPercent: 0,
      validUntil: daysFromNow(20),
      notes: 'Khách yêu cầu phản hồi trước thứ 6 tuần này.',
      status: 'SUBMITTED',
    }),
    buildQuote({
      quoteCode: `BG-${year}-0005`,
      leadId: leads[8]._id,
      ownerId: salesA._id,
      title: 'Báo giá nháp triển khai SolarVN (2 cấp duyệt)',
      items: [
        { name: 'Bản quyền ApexCRM Enterprise (35 user)', quantity: 35, unitPrice: 5200000 },
        { name: 'Tùy biến luồng phê duyệt báo giá điện mặt trời', quantity: 1, unitPrice: 38000000 },
      ],
      discountPercent: 0,
      validUntil: daysFromNow(30),
      notes: 'Cần xác nhận lại số lượng user khối kỹ thuật trước khi gửi duyệt.',
      status: 'DRAFT',
    }),
    buildQuote({
      quoteCode: `BG-${year}-0006`,
      leadId: leads[7]._id,
      ownerId: salesB._id,
      title: 'Báo giá gói Starter cho chuỗi Spa Aura',
      items: [
        { name: 'Bản quyền ApexCRM Starter (10 user)', quantity: 10, unitPrice: 3800000 },
        { name: 'Cấu hình hệ thống ban đầu', quantity: 1, unitPrice: 17000000 },
      ],
      discountPercent: 10,
      validUntil: daysFromNow(7),
      notes: 'Khách thương lượng giảm giá.',
      status: 'REJECTED',
      reviewNote: 'Chiết khấu 10% vượt mức quy định cho gói Starter. Vui lòng giữ tối đa 5%.',
      reviewedBy: admin._id,
      reviewedAt: daysFromNow(-6, 16, 0),
    }),
  ]);

  console.log('[SEED] Creating consultations...');
  await Consultation.create([
    {
      leadId: leads[1]._id,
      salesId: salesA._id,
      title: 'Trình bày phương án báo giá & ký MoU Sao Mai',
      scheduledAt: daysFromNow(1, 10, 0),
      location: 'Tòa nhà Bitexco, Q.1, TP.HCM',
      meetingType: 'IN_PERSON',
      agenda: 'Demo tính năng phê duyệt báo giá trên mobile và giải đáp câu hỏi bảo mật.',
      status: 'PLANNED',
    },
    {
      leadId: leads[2]._id,
      salesId: salesB._id,
      title: 'Họp Google Meet rà soát gói Standard - An Khang',
      scheduledAt: daysFromNow(2, 14, 30),
      location: 'Google Meet (meet.google.com/abc-xyz)',
      meetingType: 'ONLINE',
      agenda: 'Thống nhất lộ trình triển khai 4 tuần và dữ liệu đầu vào.',
      status: 'PLANNED',
    },
    {
      leadId: leads[8]._id,
      salesId: salesA._id,
      title: 'Khảo sát yêu cầu thực địa dự án SolarVN',
      scheduledAt: daysFromNow(3, 9, 0),
      location: 'KCN VSIP 1, Bình Dương',
      meetingType: 'IN_PERSON',
      agenda: 'Phỏng vấn trưởng nhóm kinh doanh về quy trình đi thị trường.',
      status: 'PLANNED',
    },
    {
      leadId: leads[4]._id,
      salesId: salesB._id,
      title: 'Gọi xác nhận lịch demo Hoàng Gia',
      scheduledAt: daysFromNow(4, 15, 0),
      location: 'Qua điện thoại',
      meetingType: 'PHONE',
      agenda: 'Xác nhận người tham dự buổi họp trực tiếp.',
      status: 'PLANNED',
    },
    {
      leadId: leads[0]._id,
      salesId: salesA._id,
      title: 'Kick-off triển khai dự án Logistics Đông Nam',
      scheduledAt: daysFromNow(-3, 9, 30),
      location: 'Văn phòng Đông Nam, Q.4, TP.HCM',
      meetingType: 'IN_PERSON',
      agenda: 'Bàn giao kế hoạch triển khai và tài khoản sandbox.',
      outcome: 'Khách hàng rất hài lòng, thống nhất go-live sau 30 ngày.',
      status: 'DONE',
    },
    {
      leadId: leads[3]._id,
      salesId: salesA._id,
      title: 'Demo tính năng tuyển sinh cho BrightFuture',
      scheduledAt: daysFromNow(-1, 14, 0),
      location: 'Zoom Meeting',
      meetingType: 'ONLINE',
      agenda: 'Trình bày phễu học viên và lịch nhắc gọi lại.',
      outcome: 'Khách yêu cầu gửi báo giá dự kiến cho 6 chi nhánh trước tuần sau.',
      status: 'DONE',
    },
  ]);

  console.log('\n✅ SEED COMPLETED SUCCESSFULLY!');
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log(`Admin account : ${env.SEED_ADMIN_EMAIL} / ${env.SEED_ADMIN_PASSWORD}`);
  console.log(`Sales A       : vy.tran@apexcrm.vn / ${env.SEED_SALES_PASSWORD}`);
  console.log(`Sales B       : nam.le@apexcrm.vn  / ${env.SEED_SALES_PASSWORD}`);
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');
}

async function ensureSeeded() {
  const userCount = await User.countDocuments();
  if (userCount > 0) {
    console.log(`[SEED] Database already has ${userCount} user(s). Skipping auto-seed.`);
    return false;
  }
  console.log('[SEED] Empty database detected. Running one-time initial seed...');
  await runSeed({ clearExisting: false });
  return true;
}

if (require.main === module) {
  (async () => {
    await connectDatabase();
    await runSeed({ clearExisting: true });
    await mongoose.disconnect();
  })().catch((err) => {
    console.error('[SEED] Failed:', err);
    process.exit(1);
  });
}

module.exports = { runSeed, ensureSeeded };

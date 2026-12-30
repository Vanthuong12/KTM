# DOC.md – Tài liệu Dự án & Phân tích Thiết kế Hệ thống

> **Ghi chú:** Theo yêu cầu của dự án, `DOC.md` này thay thế `README.md` và tổng hợp đầy đủ cả **hướng dẫn cài đặt/chạy hệ thống**, **tài khoản demo**, **9 nội dung phân tích & thiết kế bắt buộc**, **API Contract chi tiết**, **cấu hình Progressive Web App (PWA)** và **kết quả kiểm thử thực tế**.

---

## Thông tin chung

| Hạng mục | Nội dung |
| :--- | :--- |
| **Tên đề tài** | **01. Sales CRM – Khách hàng tiềm năng** |
| **Tên sản phẩm** | **ApexCRM** (Website Quản trị + PWA + Ứng dụng Android React Native/Expo) |
| **Sinh viên thực hiện** | *(Điền Họ tên của bạn)* |
| **Lớp / MSSV** | *(Điền Lớp / MSSV của bạn)* |
| **Công nghệ** | Node.js, Express.js (MVC + Service Layer), MongoDB (Mongoose), Pug/HTML5/CSS3/JS, Progressive Web App (PWA), React Native (Expo) |
| **Link Deploy (HTTPS)** | [https://ktm-rctd.onrender.com/login](https://ktm-rctd.onrender.com/login) |
| **Link API Health Check** | [https://ktm-rctd.onrender.com/api/health](https://ktm-rctd.onrender.com/api/health) |
| **Link APK Android** | *(Cập nhật sau khi build qua EAS Build)* |
| **Link Video Demo** | *(Cập nhật link video)* |
| **Postman Collection** | [`postman/ApexCRM.postman_collection.json`](./postman/ApexCRM.postman_collection.json) & [`postman/ApexCRM.postman_environment.json`](./postman/ApexCRM.postman_environment.json) |

### Tài khoản trình diễn (dữ liệu giả lập)

| Vai trò | Email | Mật khẩu mặc định | Phạm vi sử dụng |
| :--- | :--- | :--- | :--- |
| **ADMIN** (VanThuong · SUPER ADMIN) | `vanthuong@apexcrm.vn` | `vanthuong` | Website Quản trị / PWA |
| **SALES A** (Trần Thảo Vy) | `vy.tran@apexcrm.vn` | `Sales@123456` | Android App & Web `/my-quotes` |
| **SALES B** (Lê Hoàng Nam) | `nam.le@apexcrm.vn` | `Sales@123456` | Android App & Web `/my-quotes` |

---

## Hướng dẫn cài đặt & chạy nhanh

### 1. Backend & Website / PWA (`backend/`)

```bash
cd backend
npm install
# Sao chép file biến môi trường mẫu
cp .env.example .env    # Trên Windows PowerShell: Copy-Item .env.example .env
# Đảm bảo MongoDB đang chạy (mặc định: mongodb://127.0.0.1:27017/sales_crm_db)
npm run seed            # Khởi tạo dữ liệu mẫu & tạo chỉ mục MongoDB (kể cả partial unique index)
npm start               # Chạy tại http://localhost:3000 (hoặc npm run dev)
```

Truy cập:
- **Website Quản trị & PWA:** `http://localhost:3000/login`
- **Health Check API:** `http://localhost:3000/api/health`
- **Cài đặt PWA trên điện thoại:** Mở website bằng Chrome (Android) hoặc Safari (iOS) qua HTTPS (hoặc `localhost` trên PC) → nhấn nút **"Cài đặt App (PWA)"** hoặc menu trình duyệt → **Thêm vào màn hình chính**.

### 2. Ứng dụng Android React Native / Expo (`mobile/`)

```bash
cd mobile
npm install
cp .env.example .env    # Chỉnh EXPO_PUBLIC_API_URL thành IP LAN máy tính hoặc URL HTTPS
npx expo start
```

Cấu hình `EXPO_PUBLIC_API_URL` gợi ý:
- **Android Emulator:** `http://10.0.2.2:3000/api`
- **Điện thoại thật cùng Wi-Fi:** `http://<IP_LAN_CUA_MAY_TINH>:3000/api`
- **Production (APK):** `https://<host-cua-ban>/api`

**Build APK Android (EAS Build):**
```bash
npm install -g eas-cli
eas login
eas build -p android --profile preview
```
Cấu hình sẵn trong [`mobile/eas.json`](./mobile/eas.json) với `"buildType": "apk"`.

---

## 1. Mô tả bài toán thực tế

Trong hoạt động kinh doanh B2B, đội ngũ bán hàng thường ghi nhận khách hàng tiềm năng qua sổ tay, tin nhắn rời rạc hoặc file Excel riêng lẻ. Điều này dẫn đến:
- Bỏ sót khách hàng tiềm năng, trùng lặp đầu mối chăm sóc giữa các nhân viên.
- Không kiểm soát được tiến độ từng cơ hội bán hàng trong phễu (Sales Pipeline).
- Quy trình lập và duyệt báo giá chậm, dễ phát sinh **2 báo giá cùng được duyệt cho 1 khách hàng** hoặc báo giá chưa được duyệt chiết khấu đã gửi đi.
- Khó theo dõi lịch hẹn tư vấn và kết quả sau mỗi buổi gặp mặt ngoài thị trường.

**ApexCRM** giải quyết bài toán này bằng **một hệ thống dùng chung hai nền tảng**:
- **Website Quản trị (kèm PWA):** dành cho Quản lý (`ADMIN`) điều hành tổng thể Lead, phân công nhân viên, theo dõi phễu doanh thu bằng biểu đồ, quản lý lịch tư vấn và phê duyệt/từ chối báo giá.
- **Ứng dụng Android (React Native / Expo):** dành cho Nhân viên Kinh doanh (`SALES`) tác nghiệp ngoài thị trường: ghi nhận khách hàng mới (có chụp danh thiếp), theo dõi lịch hẹn, cập nhật kết quả gặp mặt và lập/sửa/xóa/gửi báo giá dự thảo.

---

## 2. Xác định vai trò người dùng & phân quyền (RBAC)

| Vai trò | Quyền và trách nhiệm | Giới hạn bảo mật |
| :--- | :--- | :--- |
| **ADMIN** (Quản lý kinh doanh) | CRUD đầy đủ `leads`; phân công `assignedTo`; xem Dashboard & bảng xếp hạng; xem & CRUD lịch tư vấn; xét duyệt (`APPROVED`/`REJECTED`) báo giá đã gửi; xuất CSV. | **Không xem** báo giá ở trạng thái `DRAFT` của nhân viên. Phải nhập lý do khi từ chối (`REJECTED`). Không được tự ý sửa nội dung báo giá của nhân viên. |
| **SALES** (Nhân viên kinh doanh) | Xem & cập nhật `leads` được phân công hoặc do mình tạo; ghi nhận Lead mới (kèm ảnh danh thiếp); CRUD báo giá `DRAFT` của chính mình và gửi duyệt (`SUBMITTED`); tạo/cập nhật kết quả lịch tư vấn của mình; lưu khách hàng ưu tiên cục bộ trên thiết bị (`AsyncStorage`). | **Không xem/sửa/xóa** báo giá hay khách hàng của nhân viên khác (`403`). **Không sửa/xóa** báo giá sau khi đã gửi (`409`). Không thể tự gán quyền `ADMIN`. |

*Lưu ý khi đăng nhập bằng tài khoản `ADMIN` trên Android:* App hiển thị thông báo vai trò quản trị chỉ thao tác trên Web Quản trị và cung cấp nút Đăng xuất an toàn.

---

## 3. Luồng hoạt động & Quy tắc chuyển trạng thái

### Luồng nghiệp vụ chính (End-to-End)

```mermaid
flowchart LR
  A["1. Admin phân công Lead (Web)"] --> B["2. Sales xem & gặp khách (Android)"]
  B --> C["3. Cập nhật kết quả tư vấn (DONE)"]
  B --> D["4. Lập báo giá DRAFT (Android/Web)"]
  D --> E["5. Gửi duyệt SUBMITTED"]
  E --> F["6. Admin duyệt / từ chối (Web)"]
  F -->|"APPROVED"| G["7. Lead → WON, khóa duyệt trùng"]
  F -->|"REJECTED"| H["8. Sales xem lý do từ chối"]
```

### Quy tắc chuyển trạng thái Báo giá (`quotes.status`)

| Từ trạng thái | Sang trạng thái | Ai thực hiện / Điều kiện |
| :--- | :--- | :--- |
| *(mới)* | `DRAFT` | `SALES` (hoặc chủ sở hữu), Lead đang hoạt động và chưa có báo giá `APPROVED`. |
| `DRAFT` | `SUBMITTED` | Chính chủ báo giá; có ≥ 1 hạng mục hợp lệ; tự động nâng Lead lên `PROPOSAL` nếu đang ở giai đoạn sớm. |
| `DRAFT` | *(Xóa thật)* | Chính chủ báo giá khi còn ở trạng thái `DRAFT`. |
| `SUBMITTED` | `APPROVED` | `ADMIN`; **tối đa 1 báo giá `APPROVED` cho 1 `leadId`** (bảo vệ bằng MongoDB partial unique index → trả `409` nếu trùng). Tự động chuyển Lead sang `WON`. |
| `SUBMITTED` | `REJECTED` | `ADMIN`; bắt buộc nhập lý do (`reviewNote`). |
| `APPROVED` / `REJECTED` | *(Không đổi)* | Bản cơ bản không mở lại báo giá đã chốt quyết định. |

### Quy tắc ràng buộc dữ liệu (`leads` & `consultations`)
- Không xóa `lead` đã có `quotes` hoặc `consultations` liên kết (`409`).
- Không ẩn (`isActive=false`) `lead` đã có báo giá liên kết (`409`).
- Không tạo `consultation` mới ở thời điểm trong quá khứ (`400`).
- Không xóa hoặc đổi ngày `consultation` đã hoàn thành `DONE` (`409`); chỉ được phép cập nhật ghi chú `outcome`.

---

## 4. Danh sách chức năng Website / PWA và Android

### Website / PWA v2.0 Pro (17 trang chức năng — vượt chuẩn ≥ 5 trang)

- **Giao diện doanh nghiệp cao cấp:** Tông màu Navy / Cobalt / White, hỗ trợ **Dark Mode & Light Mode** (tự động đổi màu cả biểu đồ Chart.js), **Sidebar thu gọn/mở rộng**, **Tìm kiếm toàn hệ thống (`GET /api/search`)**, **Phân trang dữ liệu**, **Toast notifications**, **Custom Confirm Modal** và **ẩn/hiện mật khẩu + ghi nhớ đăng nhập**.
- **Quản trị viên hệ thống:** `VanThuong` (**SUPER ADMIN · Quản trị viên hệ thống**), avatar ở thanh Sidebar, trang hồ sơ cá nhân `/profile` có chỉnh sửa thông tin, tải ảnh đại diện và đổi mật khẩu.

| Đường dẫn | Vai trò | Chức năng |
| :--- | :--- | :--- |
| `/login`, `/register`, `/forgot-password` | Public | Đăng nhập (hiện/ẩn MK, ghi nhớ đăng nhập, demo chips), đăng ký `SALES`, quên mật khẩu. |
| `/dashboard` | Admin | 5 KPI cards, biểu đồ doanh thu theo tháng, nguồn khách, tỷ lệ chuyển đổi (Chart.js), hoạt động nhân viên kinh doanh, báo giá chờ duyệt & lịch hẹn (100% dữ liệu thật từ MongoDB). |
| `/leads`, `/leads/new`, `/leads/:id`, `/leads/:id/edit` | Admin / Sales | Quản lý khách hàng tiềm năng, tìm kiếm, lọc, phân trang, Bảng ↔ Kanban, upload danh thiếp, xuất CSV UTF-8 BOM. |
| `/customers` | Admin / Sales | Quản lý khách hàng đã chốt (`WON`), KPI doanh thu & giá trị TB/khách hàng, phân trang. |
| `/pipeline` | Admin / Sales | Phễu cơ hội bán hàng Kanban tương tác đầy đủ 6 giai đoạn, chuyển stage trực tiếp. |
| `/sales-team` | Admin | Thẻ hiệu suất từng nhân viên kinh doanh (Lead, báo giá gửi, lịch xong, tỷ lệ chốt, doanh thu). |
| `/quotes`, `/quotes/:id` | Admin / Sales | Danh sách báo giá phân trang, mẫu in chuẩn, duyệt/từ chối hoặc gửi/xóa nháp. |
| `/consultations` | Admin / Sales | Quản lý lịch tư vấn phân trang, đánh dấu `DONE` và cập nhật kết quả. |
| `/reports` | Admin | Báo cáo & thống kê: doanh thu tháng, Lead mới tháng, hiệu quả kênh (Source ROI), bảng hiệu suất nhân viên, in báo cáo. |
| `/notifications` | Admin / Sales | Trung tâm thông báo thời gian thực từ MongoDB (báo giá chờ duyệt, lịch trong 72h, Lead mới). |
| `/accounts` | Admin | Quản lý tài khoản (tìm kiếm, lọc vai trò, phân trang, thêm tài khoản, đặt lại mật khẩu, xóa an toàn). |
| `/profile` | Admin / Sales | Thông tin cá nhân, cập nhật avatar & đổi mật khẩu. |
| `/settings` | Admin | Cài đặt giao diện Sáng/Tối, PWA, trạng thái MongoDB & Node.js runtime. |
| `/my-quotes` | Sales | Không gian Sales trên Web đối chiếu dữ liệu hai chiều với Android. |
| `/offline` | Public (PWA) | Trang fallback khi mất kết nối mạng từ Service Worker (`sw.js` v2). |

### Tính năng Progressive Web App (PWA)
- `manifest.webmanifest` đầy đủ: `name`, `short_name`, `display: "standalone"`, `theme_color: "#0F2A4A"`, icon PNG thực tế (`192×192`, `512×512`, `maskable`, `apple-touch-icon` `180×180`), shortcuts.
- Service Worker `sw.js`: Cache-first cho tài nguyên tĩnh (CSS, JS, ảnh, icon), Network-first + fallback `/offline` cho trang HTML. **Không cache dữ liệu `/api/*` có xác thực** để tránh lộ dữ liệu giữa các tài khoản.
- Bắt sự kiện `beforeinstallprompt` hiển thị banner & nút **"Cài đặt App (PWA)"**, kèm modal hướng dẫn riêng cho iOS Safari.
- Thanh cảnh báo ngoại tuyến / trực tuyến (`online`/`offline`) theo thời gian thực.

### Ứng dụng Android React Native / Expo (10 màn hình — vượt chuẩn ≥ 5 màn hình)

| Màn hình | Chức năng chính |
| :--- | :--- |
| `LoginScreen` | Đăng nhập an toàn (JWT lưu bằng `Expo SecureStore`), nút demo nhanh, link sang `Register`. |
| `RegisterScreen` | Đăng ký tài khoản nhân viên `SALES` mới (tự động lưu token & vào ứng dụng). |
| `AdminNoticeScreen` | Thông báo vai trò khi tài khoản `ADMIN` đăng nhập trên Android. |
| `LeadsScreen` (Tab) | Danh sách khách hàng, tìm kiếm, lọc giai đoạn, kéo tải lại, đánh dấu lưu cục bộ, FAB thêm mới. |
| `LeadDetailScreen` | Chi tiết khách hàng, gọi/email nhanh (`Linking`), chuyển stage, lưu yêu thích, nút lập báo giá nháp. |
| `LeadFormScreen` | Tạo/sửa khách hàng, **chụp ảnh / chọn ảnh danh thiếp (`expo-image-picker`)**. |
| `QuotesScreen` (Tab) | Danh sách báo giá cá nhân, lọc trạng thái, xóa nhanh bản nháp (có confirm dialog). |
| `QuoteFormScreen` | Tạo/sửa báo giá nháp với nhiều hạng mục, tự tính tổng & chiết khấu, nút Lưu nháp / Lưu & Gửi duyệt. |
| `QuoteDetailScreen` | Xem chi tiết, lý do từ chối nếu bị `REJECTED`, Gửi duyệt / Sửa / Xóa nếu còn `DRAFT`. |
| `ConsultationsScreen` (Tab) | Xem lịch hẹn, mở modal cập nhật kết quả buổi gặp (`DONE`). |
| `FavoritesScreen` (Tab) | Danh sách Lead lưu cục bộ bằng **`AsyncStorage`** theo từng `userId`; tự đồng bộ chi tiết mới từ API và loại ID không còn hợp lệ. |
| `ProfileScreen` (Tab) | Xem & cập nhật hồ sơ cá nhân (`PUT /api/profile`), hiển thị `API_BASE_URL`, đăng xuất. |

---

## 5. Thiết kế dữ liệu MongoDB (4 collection nghiệp vụ + `users`)

```mermaid
erDiagram
  USERS ||--o{ LEADS : "assignedTo / createdBy"
  USERS ||--o{ QUOTES : "ownerId / reviewedBy"
  USERS ||--o{ CONSULTATIONS : "salesId"
  LEADS ||--o{ QUOTES : "leadId (max 1 APPROVED)"
  LEADS ||--o{ CONSULTATIONS : "leadId"
```

| Collection | Trường chính & kiểu dữ liệu | Ràng buộc & Chỉ mục (Indexes) |
| :--- | :--- | :--- |
| **`users`** | `_id`, `name: String`, `email: String`, `passwordHash: String (select:false)`, `role: Enum(ADMIN, SALES)`, `phone`, `department`, `avatarUrl`, `createdAt`, `updatedAt` | `email` unique (lowercase); băm mật khẩu bằng `bcryptjs`; không bao giờ trả `passwordHash`. |
| **`leads`** | `_id`, `fullName`, `company`, `email`, `phone`, `source: Enum(WEBSITE, REFERRAL, SOCIAL, EVENT, COLD_CALL)`, `stage: Enum(NEW, CONTACTED, QUALIFIED, PROPOSAL, WON, LOST)`, `estimatedValue: Number`, `assignedTo: ObjectId`, `createdBy: ObjectId`, `notes`, `cardImageUrl`, `isActive: Boolean` | `fullName`, `company`, `phone` bắt buộc; `estimatedValue ≥ 0`; text index trên `fullName/company/email/phone`; index `{ stage, assignedTo }`. Computed field `hasApprovedQuote` được tính ở service layer. |
| **`quotes`** | `_id`, `quoteCode` (unique `BG-YYYY-XXXX`), `leadId: ObjectId`, `ownerId: ObjectId`, `title`, `items: [{name, quantity, unitPrice}]`, `discountPercent: Number`, `subtotalAmount`, `totalAmount`, `validUntil: Date`, `notes`, `status: Enum(DRAFT, SUBMITTED, APPROVED, REJECTED)`, `reviewNote`, `reviewedBy`, `reviewedAt` | `ownerId` luôn lấy từ token; `subtotalAmount` & `totalAmount` luôn do server tính; **Partial Unique Index `unique_approved_quote_per_lead`** trên `{ leadId: 1 }` khi `status = 'APPROVED'`. |
| **`consultations`** | `_id`, `leadId: ObjectId`, `salesId: ObjectId`, `title`, `scheduledAt: Date`, `location`, `meetingType: Enum(IN_PERSON, ONLINE, PHONE)`, `agenda`, `outcome`, `status: Enum(PLANNED, DONE, CANCELLED)` | Lịch mới không được ở quá khứ; index `{ leadId, scheduledAt }`, `{ salesId, status, scheduledAt }`. |

---

## 6. API Contract chi tiết (28 endpoints — vượt chuẩn ≥ 15 API)

- **Base URL:** `http://localhost:3000/api` (hoặc `https://<host-cua-ban>/api`)
- **Định dạng thành công:** `{ "data": ... }` (riêng `DELETE` trả `204 No Content`)
- **Định dạng lỗi:** `{ "error": { "code": "...", "message": "..." } }`
- **Mã lỗi chuẩn:** `400` (dữ liệu/ID sai), `401` (thiếu/sai token), `403` (sai quyền), `404` (không tồn tại), `409` (xung đột trạng thái/trùng duyệt), `500` (lỗi máy chủ).
- **Xác thực:** `Authorization: Bearer <token>` (Android/Postman) hoặc cookie `HttpOnly` `apexcrm_token` (Website).

| # | Method & Endpoint | Đầu vào (query/body) | Đầu ra / Quyền |
| :-: | :--- | :--- | :--- |
| 01 | `GET /health` | — | `200` trạng thái server (Public) |
| 02 | `POST /auth/register` | `{ name, email, password, phone?, department? }` | `201` `{ token, user }` (server ép `role: 'SALES'`); `409` email trùng (Public) |
| 03 | `POST /auth/login` | `{ email, password }` | `200` `{ token, user }`; `401` sai thông tin (Public) |
| 03 | `POST /auth/logout` | — | `200` xóa cookie phiên |
| 04 | `GET /profile` | — | `200` user hiện tại (A/S) |
| 05 | `PUT /profile` | `{ name, phone?, department? }` | `200` user cập nhật (A/S) |
| 06 | `GET /users` | — | `200` danh sách users an toàn (A) |
| 07 | `GET /leads` | `?q=&stage=&source=&assignedTo=&isActive=` | `200` mảng Lead kèm `hasApprovedQuote` (A: tất cả, S: của mình) |
| 08 | `POST /leads` | JSON hoặc `multipart/form-data` (`cardImage`) | `201` Lead mới (A/S) |
| 09 | `GET /leads/:id` | path `id` | `200` chi tiết Lead; `403` nếu S không phụ trách |
| 10 | `PUT /leads/:id` | trường cho phép sửa | `200` Lead cập nhật; `409` nếu ẩn Lead có báo giá |
| 11 | `PUT /leads/:id/stage` | `{ stage }` | `200` Lead sau khi chuyển giai đoạn (A/S) |
| 12 | `DELETE /leads/:id` | path `id` | `204`; `409` nếu có `quotes`/`consultations` liên kết |
| 13 | `GET /leads/export/csv` | giống `GET /leads` | `200` file `apexcrm-leads.csv` (UTF-8 BOM) |
| 14 | `GET /quotes` | `?status=&leadId=` | `200` mảng (A không thấy `DRAFT`; S chỉ thấy của mình) |
| 15 | `POST /quotes` | `{ leadId, title, items[], discountPercent, validUntil, notes }` | `201` báo giá `DRAFT`; `409` nếu Lead đã có `APPROVED` |
| 16 | `GET /quotes/:id` | path `id` | `200`; `403` nếu S khác hoặc A xem `DRAFT` |
| 17 | `PUT /quotes/:id` | `{ title?, items?, discountPercent?, validUntil?, notes? }` | `200`; `409` nếu không phải `DRAFT` |
| 18 | `DELETE /quotes/:id` | path `id` | `204`; `409` nếu không phải `DRAFT` |
| 19 | `PUT /quotes/:id/submit` | `{}` | `200` chuyển `DRAFT → SUBMITTED` (Chủ sở hữu) |
| 20 | `PUT /quotes/:id/review` | `{ decision: APPROVED/REJECTED, reviewNote }` | `200` (A); `400` thiếu lý do từ chối; `409` trùng `APPROVED` |
| 21 | `GET /consultations` | `?status=&meetingType=&leadId=` | `200` mảng (A tất cả, S của mình) |
| 22 | `POST /consultations` | `{ leadId, title, scheduledAt, location, meetingType, agenda }` | `201` `PLANNED`; `400` ngày quá khứ |
| 23 | `GET /consultations/:id` | path `id` | `200` (A / S chủ lịch) |
| 24 | `PUT /consultations/:id` | `{ scheduledAt?, status?, outcome?, ... }` | `200`; `409` đổi ngày/mở lại lịch `DONE` |
| 25 | `DELETE /consultations/:id` | path `id` | `204`; `409` nếu đã `DONE` |
| 26 | `GET /dashboard` | — | `200` KPI, chart data, pendingQuotes, leaderboard (A) |
| 27 | `GET /dashboard/my-summary` | — | `200` thống kê cá nhân (A/S) |

### Ví dụ Request / Response

**Tạo báo giá nháp (`POST /api/quotes`)**
```json
{
  "leadId": "677100000000000000000001",
  "title": "Báo giá gói ApexCRM Pro 15 user",
  "discountPercent": 5,
  "validUntil": "2027-02-01T00:00:00.000Z",
  "items": [
    { "name": "Bản quyền ApexCRM Pro (15 user)", "quantity": 15, "unitPrice": 4800000 }
  ],
  "notes": "Thanh toán 2 đợt."
}
```
Response `HTTP 201`:
```json
{
  "data": {
    "quoteCode": "BG-2026-0007",
    "subtotalAmount": 72000000,
    "discountPercent": 5,
    "totalAmount": 68400000,
    "status": "DRAFT",
    "reviewNote": null,
    "reviewedBy": null,
    "reviewedAt": null
  }
}
```

**Truy cập trái phép (`HTTP 403`)**
```json
{
  "error": {
    "code": "FORBIDDEN",
    "message": "Bạn không có quyền truy cập báo giá của nhân viên khác."
  }
}
```

---

## 7. Thiết kế giao diện & Điều hướng

- **Phong cách hình ảnh:** Giao diện B2B SaaS hiện đại với bảng màu Deep Navy (`#0F2A4A`), Cobalt Blue (`#2563EB`), Emerald (`#059669`), font *Plus Jakarta Sans*, kèm ảnh chụp văn phòng/chân dung thực tế tại `backend/src/public/images/`.
- **Điều hướng Website:** Sidebar cố định (Desktop) → Drawer trượt (Mobile) gồm *Tổng quan*, *Khách hàng tiềm năng*, *Phê duyệt báo giá*, *Lịch tư vấn*, *Thêm Lead mới* (Admin) hoặc *Báo giá của tôi*, *Khách hàng phụ trách*, *Lịch tư vấn* (Sales).
- **Điều hướng Mobile (Expo):** `Login` → `Bottom Tabs (Khách hàng | Báo giá | Lịch hẹn | Đã lưu | Cá nhân)` → `Stack Details/Forms (LeadDetail, LeadForm, QuoteDetail, QuoteForm)` chỉ truyền `leadId` / `quoteId`.

---

## 8. Kiến trúc hệ thống

```mermaid
flowchart LR
  WEB["Website Pug + JS\n+ Progressive Web App"] --> API["Express REST API\n(Node.js MVC + Services)"]
  MOB["Android App\n(React Native / Expo)"] --> API
  API --> DB[("MongoDB\nusers, leads, quotes, consultations")]
```

### Cấu trúc thư mục `FinalExam/`

```text
FinalExam/
├── backend/
│   ├── src/
│   │   ├── config/          # env.js, db.js
│   │   ├── models/          # User, Lead, Quote, Consultation
│   │   ├── routes/          # auth, lead, quote, consultation, dashboard, web
│   │   ├── controllers/     # Điều phối HTTP & render Pug
│   │   ├── services/        # Toàn bộ quy tắc nghiệp vụ dùng chung Web & API
│   │   ├── middleware/      # JWT/Cookie auth, RBAC, upload Multer, errorHandler
│   │   ├── utils/           # errors, validators, formatters
│   │   ├── views/           # Pug layouts & 10 pages
│   │   ├── public/          # css/, js/, images/, icons/, manifest.webmanifest, sw.js
│   │   ├── seed.js          # Khởi tạo dữ liệu mẫu & syncIndexes
│   │   └── app.js           # Entrypoint Express
│   ├── .env.example
│   └── package.json
├── mobile/
│   ├── assets/              # icon.png, adaptive-icon.png, splash.png, favicon.png
│   ├── src/
│   │   ├── components/      # LeadCard, StatusBadge, LoadingView, EmptyState, ErrorView
│   │   ├── hooks/           # useAuth, useFavorites
│   │   ├── navigation/      # RootNavigator (Stack + Bottom Tabs)
│   │   ├── screens/         # 9 màn hình chức năng + AdminNotice
│   │   ├── services/        # apiClient, auth/lead/quote/consultation services
│   │   ├── storage/         # tokenStorage (SecureStore), favoritesStorage (AsyncStorage)
│   │   ├── theme/           # colors.js & nhãn tiếng Việt
│   │   └── utils/           # format.js
│   ├── App.js
│   ├── app.json
│   ├── eas.json
│   └── .env.example
├── postman/
│   ├── ApexCRM.postman_collection.json
│   └── ApexCRM.postman_environment.json
├── .gitignore
└── DOC.md
```

---

## 9. Kế hoạch thực hiện & Kết quả kiểm thử

### Tiến độ 4 giai đoạn
1. **Phân tích & Thiết kế:** Chốt bài toán Sales CRM, 2 vai trò (`ADMIN`/`SALES`), 4 collection nghiệp vụ, API Contract 27 endpoint, wireframe Web/PWA/Mobile.
2. **Xây dựng Backend & Seed:** MVC + Service Layer, JWT + bcryptjs, Partial Unique Index chống duyệt trùng báo giá, dữ liệu mẫu thực tế.
3. **Giao diện Web / PWA & Mobile Expo:** 10 trang Pug responsive + biểu đồ Chart.js + Kanban Pipeline + PWA (`manifest.webmanifest`, `sw.js`, icons, offline fallback) + 9 màn hình React Native (Expo).
4. **Kiểm thử & Bàn giao:** Kiểm thử API tự động, xác minh ràng buộc bảo mật & UI/PWA thực tế, hoàn thiện `DOC.md` và Postman Collection.

### Bảng kịch bản kiểm thử (cập nhật sau khi chạy test thực tế)

| Mã | Tình huống kiểm thử | Kết quả mong đợi | Trạng thái |
| :-: | :--- | :--- | :-: |
| T01 | Đăng nhập chung `ADMIN` & `SALES` | Trả JWT + user không chứa `passwordHash`; đúng quyền. | **PASS** |
| T02 | Web → API: Tạo & lọc Lead | Lead mới xuất hiện ngay khi truy vấn `GET /api/leads`. | **PASS** |
| T03 | Sales tạo `DRAFT`, sửa, gửi `SUBMITTED`, xóa nháp khác | `201 → 200 → 200` và `204` cho bản nháp. | **PASS** |
| T04 | Dữ liệu lỗi / ObjectId sai / không tồn tại | Trả `400`, `400`, `404` chuẩn JSON `{ error: { code, message } }`. | **PASS** |
| T05 | Phân quyền: `SALES B` đọc/sửa/xóa báo giá `SALES A`; `SALES` gọi `/dashboard` | Trả `403 FORBIDDEN`. | **PASS** |
| T06 | Bảo mật Admin không xem `DRAFT` của Sales | `GET /api/quotes/:draftId` bằng Admin trả `403`. | **PASS** |
| T07 | Luồng phê duyệt: Từ chối thiếu lý do (`400`), duyệt `APPROVED` (`200`) | Lead tự động chuyển sang `WON`. | **PASS** |
| T08 | Xung đột: Duyệt báo giá thứ 2 cho cùng 1 Lead | Trả `409 CONFLICT` (bảo vệ bởi partial unique index). | **PASS** |
| T09 | Ràng buộc: Sửa/xóa báo giá đã gửi; xóa Lead có dữ liệu liên kết | Trả `409 CONFLICT`, dữ liệu giữ nguyên. | **PASS** |
| T10 | Lịch tư vấn: Tạo ngày quá khứ (`400`), hoàn thành `DONE`, thử đổi ngày (`409`) | Chặn đúng quy tắc nghiệp vụ. | **PASS** |
| T11 | Xuất CSV & PWA assets (`manifest.webmanifest`, `sw.js`, `/offline`, icons) | Tất cả trả `200 OK` đúng MIME type. | **PASS** |
| T12 | Thiếu token / token sai truy cập API | Trả `401 UNAUTHORIZED`. | **PASS** |
| T13 | Đăng ký tài khoản mới (`role: 'ADMIN'` gửi giả, email trùng, mật khẩu ngắn) | `201` và ép `role='SALES'`, `409` email trùng, `400` mật khẩu ngắn. | **PASS** |

### Ghi chú bảo vệ trực tiếp
- **Trace 1 thao tác mẫu (Tạo báo giá nháp):**
  `QuoteFormScreen` → `quoteService.create()` → `POST /api/quotes` → `requireAuthApi` (xác minh JWT) → `quoteController.createQuote` → `quoteService.createQuote` (kiểm tra quyền Lead, tính tổng tiền ở server, ép `status: 'DRAFT'`, gán `ownerId = req.user._id`) → `Quote.create()` (MongoDB) → `201 { data }` → cập nhật UI.
- **Bảo mật:** `.env` đã nằm trong `.gitignore`; không hardcode secret production; mật khẩu luôn băm bằng `bcryptjs`; không tin `role`, `ownerId`, `totalAmount` hay `status` do client gửi.

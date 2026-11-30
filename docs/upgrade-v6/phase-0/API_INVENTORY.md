# 🔌 G0 — API INVENTORY (DANH MỤC ENDPOINTS BACKEND v5.0)

## 1. Authentication (`/api/auth`, `/api/v1/auth`)
- `POST /google` — Google OAuth 2.0 Sign-In (Mock token bị chặn ở production)
- `POST /otp/send` — Gửi mã OTP 6 số CSPRNG (`otpSendLimiter`)
- `POST /otp/verify` — Xác thực OTP (`otpVerifyLimiter`)
- `POST /refresh` — Làm mới Access Token bằng Refresh Token
- `GET /me` — Lấy thông tin user hiện tại (`authenticateToken`)
- `POST /login` — Đăng nhập mật khẩu bcrypt (`loginLimiter`)

## 2. Trees & GIS (`/api/trees`, `/api/v1/trees`)
- `GET /` — Danh sách cây (phân trang, lọc, `all=true`)
- `GET /nearby` — Tìm cây lân cận theo GPS
- `GET /:id` — Chi tiết cây theo ID / `tree_code`
- `GET /:id/qr` — Sinh mã QR
- `POST /` — Thêm cây mới (`ADMIN`)
- `POST /bulk` — Nhập cây hàng loạt (`ADMIN`)
- `PUT /:id` — Cập nhật thông tin cây (`ADMIN`, `STAFF`)
- `DELETE /:id` — Giải tỏa / Soft Delete UT-002 (`ADMIN`)

## 3. Work Orders (`/api/work-orders`)
- `GET /campaigns/storm-status` — Thống kê chiến dịch bão (`ADMIN`, `STAFF`, `DISPATCHER`)
- `POST /campaigns/storm/init-test-batch` — Khởi tạo batch test (`ADMIN`)
- `POST /campaigns/storm/batch-complete-items` — Hoàn tất hàng loạt (`ADMIN`, `STAFF`)
- `POST /purge-all` — Dọn sạch lệnh cũ (`ADMIN`)
- `GET /`, `GET /:id` — Danh sách & chi tiết lệnh (`ADMIN`, `STAFF`, `DISPATCHER`)
- `POST /` — Tạo lệnh (`ADMIN`, `STAFF`)
- `POST /emergency-storm`, `POST /auto-schedule` — Lập lệnh tự động (`ADMIN`)
- `PATCH /:id/assign` — Phân bổ tổ & xe (`ADMIN`)
- `PATCH /:id/status` — Chuyển trạng thái 12-State Machine (`ADMIN`, `STAFF`)
- `PATCH /items/:itemId` — Cập nhật checklist cây, có IDOR guard theo `assigned_team_id` (`ADMIN`, `STAFF`)
- `POST /:id/verify` — Nghiệm thu & chốt sổ (`ADMIN`)

## 4. Incidents, Care Records, Dashboard, Events, Notifications, AI, Blockchain
- **Incidents (`/api/incidents`):** `GET /`, `GET /:id` (`optionalAuthenticateToken` + PII Masking), `POST /`, `PATCH /:id/status` (`ADMIN`, `STAFF`).
- **Care Records (`/api/care-records`):** `GET /`, `GET /:id`, `POST /` (`ADMIN`, `STAFF`), `POST /bulk` (`ADMIN`, `STAFF`).
- **Dashboard (`/api/dashboard`):** `GET /stats`, `GET /kpi`, `GET /maintenance-telemetry`.
- **Realtime & Notifications:** `GET /api/events` (SSE stream), `GET /api/events/stats`, `/api/notifications/*` (`authenticateToken`).
- **AI (`/api/ai`):** `GET /trees/:id/health`, `POST /climate-match`, `GET /trees/:id/risk`, `GET /trees/:id/care-plan`, `GET /trees/:id/history`.
- **Blockchain (`/api/blockchain`):** `GET /anchors/status`, `POST /anchors/batch`, `GET /anchors/records`, `POST /anchors/verify`, `GET /status`, `POST /hash/tree`, `POST /anchor`, `GET /verify/:recordId`, `GET /record/:recordId`, `GET /explorer`.

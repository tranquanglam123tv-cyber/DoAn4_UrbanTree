# 🔌 G2.4 — DATABASE ADAPTER & REDIS CACHE-BYPASS REPORT

## 1. Phạm Vi & Nguyên Tắc Đã Tuân Thủ
- **SQLite giữ làm mặc định (`DB_DRIVER=sqlite`):** Không tự ý chuyển PostgreSQL, không xóa hay sửa dữ liệu `urbantree.db`.
- **Không viết lại Frontend hay phá vỡ API Contract:** `HomeLandingView.tsx` nguyên vẹn (`09dcbe69957ab2f762ea6e4cf24854cf1ab2117e`), `npx tsc --noEmit` = 0 lỗi.

## 2. Các Tệp Đã Tạo / Cập Nhật
1. **[backend/src/config/dbAdapter.js](file:///d:/TQLCNTT2311074/Nam4HK1/UrbunTreeDoAn4/backend/src/config/dbAdapter.js):**
   - Hỗ trợ `DB_DRIVER=sqlite` (mặc định) và `DB_DRIVER=postgres` (lazy-load `pg` Pool).
   - `convertPlaceholdersToPg`: Chuyển `?` $\to$ `$1, $2...` an toàn, bỏ qua `?` nằm trong chuỗi `'...'`.
   - `transaction(async (tx) => ...)`: Đảm bảo chạy trên cùng 1 connection (`BEGIN` / `COMMIT` / `ROLLBACK`).
   - `healthCheck()` & `close()` hỗ trợ graceful shutdown.
2. **[backend/src/middleware/idempotencyMiddleware.js](file:///d:/TQLCNTT2311074/Nam4HK1/UrbunTreeDoAn4/backend/src/middleware/idempotencyMiddleware.js):**
   - Tích hợp `dbAdapter`: dùng `INSERT OR IGNORE` cho SQLite và `INSERT ... ON CONFLICT (key) DO NOTHING RETURNING key` cho PostgreSQL.
   - Bảo toàn `request_hash` (`SHA-256`, trả `422` nếu khác payload) và thu hồi khóa `IN_PROGRESS` quá 30s.
3. **[backend/src/services/cacheService.js](file:///d:/TQLCNTT2311074/Nam4HK1/UrbunTreeDoAn4/backend/src/services/cacheService.js):**
   - Lớp Redis cache tùy chọn (`REDIS_URL`). Nếu Redis vắng mặt hoặc lỗi kết nối, tự động bypass về database chính không gây gián đoạn.
   - **Tuyệt đối không cache** trạng thái Work Order, Idempotency hoặc Auth.
4. **[backend/src/controllers/dashboardController.js](file:///d:/TQLCNTT2311074/Nam4HK1/UrbunTreeDoAn4/backend/src/controllers/dashboardController.js) & [backend/src/server.js](file:///d:/TQLCNTT2311074/Nam4HK1/UrbunTreeDoAn4/backend/src/server.js):**
   - `dashboardController` sử dụng `dbAdapter` + `cacheService` (TTL 30s cho thống kê đọc).
   - Bổ sung endpoint `GET /health` kiểm tra kết nối DB thực tế.

## 3. Điểm Còn Tồn Tại (Chưa Triển Khai Staging)
- Các controller/model còn lại (`workOrderController.js`, `treeController.js`, `careController.js`, `incidentController.js`, v.v.) vẫn dùng `sqlite3` callback trực tiếp (hoạt động ổn định 100% trên `DB_DRIVER=sqlite`) và sẽ được chuyển dần sang `dbAdapter` khi có môi trường Docker/PostgreSQL staging thực tế để kiểm thử tích hợp song song.

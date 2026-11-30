# 📶 G1.3 — OFFLINE MUTATION QUEUE (OUTBOX PATTERN) REPORT

## 1. Kiến Trúc Frontend Outbox Pattern
1. **[src/services/offline/offline.types.ts](file:///d:/TQLCNTT2311074/Nam4HK1/UrbunTreeDoAn4/src/services/offline/offline.types.ts):** Định nghĩa `OfflineMutation` với `idempotency_key`, `base_version`, và 6 trạng thái (`PENDING`, `SYNCING`, `RETRY_WAIT`, `SYNCED`, `CONFLICT`, `FAILED`).
2. **[src/services/offline/offline-db.ts](file:///d:/TQLCNTT2311074/Nam4HK1/UrbunTreeDoAn4/src/services/offline/offline-db.ts):** Lưu trữ bền vững trên IndexedDB `urbantree_offline_v6` (object store `offline_mutations`, index `idempotency_key` unique), kèm fallback memory store cho môi trường non-browser/test.
3. **[src/services/offline/mutation-queue.ts](file:///d:/TQLCNTT2311074/Nam4HK1/UrbunTreeDoAn4/src/services/offline/mutation-queue.ts):** Tạo UUID & `idempotency_key`, tự động lọc bỏ toàn bộ trường nhạy cảm (`token`, `accessToken`, `password`, `secret`) trước khi lưu xuống IndexedDB.
4. **[src/services/offline/sync-engine.ts](file:///d:/TQLCNTT2311074/Nam4HK1/UrbunTreeDoAn4/src/services/offline/sync-engine.ts):**
   - Đồng bộ tuần tự FIFO khi mạng phục hồi (`online` event) hoặc khi mở lại ứng dụng.
   - Đọc JWT token động tại thời điểm gửi (`Authorization: Bearer ...`).
   - Gửi kèm `X-Idempotency-Key` và `X-Base-Version`.
   - `409 Conflict` $\to$ Chuyển trạng thái `CONFLICT` (không ghi đè âm thầm).
   - `400/401/403/404` $\to$ Chuyển `FAILED` (không tự ý retry nếu vi phạm State Machine hoặc hết quyền).
   - `5xx / Network error` $\to$ `RETRY_WAIT` với Exponential Backoff.
5. **[src/hooks/useOfflineSync.ts](file:///d:/TQLCNTT2311074/Nam4HK1/UrbunTreeDoAn4/src/hooks/useOfflineSync.ts) & [src/App.tsx](file:///d:/TQLCNTT2311074/Nam4HK1/UrbunTreeDoAn4/src/App.tsx):** Hiển thị trạng thái kết nối, số lượng thao tác chờ/xung đột và nút đồng bộ thủ công.

## 2. Bảo Chứng Nguyên Tử Phía Backend
1. **[backend/src/config/db.js](file:///d:/TQLCNTT2311074/Nam4HK1/UrbunTreeDoAn4/backend/src/config/db.js):** Tạo bảng `idempotency_keys` và bổ sung cột `version` (`INTEGER DEFAULT 1`) trên `trees`, `work_orders`, `work_order_items`.
2. **[backend/src/middleware/idempotencyMiddleware.js](file:///d:/TQLCNTT2311074/Nam4HK1/UrbunTreeDoAn4/backend/src/middleware/idempotencyMiddleware.js):** Chống gửi trùng nguyên tử tại `workOrderRoutes.js`, `careRoutes.js`, `treeRoutes.js`, `incidentRoutes.js`. Trả về `X-Idempotency-Replay: true` với kết quả đã cache nếu key đã xử lý.
3. **Optimistic Version Conflict (`409 Conflict`):** Cài đặt tại `workOrderController.updateChecklistItem` và `treeController.updateTree`.

## 3. Kết Quả Kiểm Chứng Thực Tế
- **Idempotency Test:** Gửi 2 request trùng `X-Idempotency-Key` $\to$ Server trả về `X-Idempotency-Replay: true`, SQLite chỉ có **1 bản ghi duy nhất**.
- **Version Conflict Test:** Gửi `base_version` cũ hơn server $\to$ Server trả về **HTTP 409 Conflict**, không ghi đè dữ liệu mới hơn.
- **Secret Sanitization:** Payload lưu IndexedDB sạch 100%, không chứa token/password.
- **TypeScript (`npx tsc --noEmit`):** 0 lỗi.
- **Production Build (`npm run build`):** Exit Code 0.
- **Regression Suite:** 29/29 PASS.
- **Frozen File (`HomeLandingView.tsx`):** SHA-1 `09dcbe69957ab2f762ea6e4cf24854cf1ab2117e`.

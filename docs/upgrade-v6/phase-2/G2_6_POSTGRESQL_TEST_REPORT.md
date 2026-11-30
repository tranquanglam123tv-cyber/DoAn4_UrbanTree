# 🧪 G2.6 — POSTGRESQL ADAPTER & BUSINESS TEST REPORT

## 1. Phân Loại Trung Thực Hiện Trạng Từng Tầng

| Tầng kiểm thử | Trạng thái | Bằng chứng & Lệnh thực thi | Ghi chú |
| :--- | :---: | :--- | :--- |
| **SQLite Default Runtime (`DB_DRIVER=sqlite`)** | 🟢 **PASS** | `verify_wave5_0_real_operational_workflow.js` (**29/29 PASS**); `test_g1_4_acceptance.ts` (**PASS**) | Hệ thống vận hành chính ổn định 100% |
| **SQLite Adapter & SQL Parser Unit Tests** | 🟢 **PASS** | `test_g2_4_adapter.js` (`dbAdapter.healthCheck() === true`, transaction rollback, JSONB `\?`, comments, quotes) | Đã kiểm chứng trên SQLite & parser logic |
| **Redis Unavailable Cache-Bypass** | 🟢 **PASS** | `test_g2_4_adapter.js` (`/health` 200, `/api/dashboard/stats` 200 khi Redis tắt) | Không gây lỗi đơn (no SPOF) |
| **TypeScript & Frozen Boundary** | 🟢 **PASS** | `npx tsc --noEmit` (**0 lỗi**); `HomeLandingView.tsx` SHA-1 `09dcbe69957ab2f762ea6e4cf24854cf1ab2117e` | Nguyên vẹn |
| **PostgreSQL Live Adapter Tests (G2.6.4)** | 🔴 **BLOCKED** | Chưa có PostgreSQL 16 server trên máy | Chờ cài Docker Desktop |
| **PostgreSQL Business Regression (G2.6.5)** | 🔴 **BLOCKED** | Các module chuyển sang Adapter (`dashboardController`, `routeController`, `notificationService`, `idempotencyMiddleware`) chưa chạy thực địa trên `DB_DRIVER=postgres` | Các controller lõi còn lại (`workOrderController`, `treeController`, `authController`, `careController`, `incidentController`) vẫn đang là **MODULE SQLITE-ONLY** |
| **PostgreSQL Resilience & Concurrency (G2.6.6)** | 🔴 **BLOCKED** | 5 concurrent idempotency requests, stale lock, `422` payload mismatch trên PostgreSQL | Chờ PostgreSQL staging |

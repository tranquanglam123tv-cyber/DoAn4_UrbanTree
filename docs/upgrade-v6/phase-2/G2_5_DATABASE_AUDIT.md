# 🔍 G2.5.1 — KIỂM KÊ TOÀN BỘ TRUY VẤN SQLITE & LỘ TRÌNH CHUYỂN ĐỔI ADAPTER

## 1. Kết Quả Kiểm Kê 17 Tệp Sử Dụng Database (`backend/src/`)

| Tệp | Trạng thái Adapter | Cú pháp đặc thù SQLite cần xử lý | Mức độ rủi ro |
| :--- | :---: | :--- | :---: |
| `config/dbAdapter.js` | 🟢 **Chuẩn hóa** | Parser `? -> $N`, `transaction`, `insertReturningId`, `nowSql`, `nowPlusMinutesSql` | — |
| `middleware/idempotencyMiddleware.js` | 🟢 **Đã chuyển** | Đã tách nhánh `INSERT OR IGNORE` / `ON CONFLICT DO NOTHING RETURNING` & `NOW()` | — |
| `middleware/authMiddleware.js` | 🟢 **Đã dọn** | Không truy vấn DB, đã bỏ import thừa | — |
| `controllers/dashboardController.js` | 🟢 **Đã chuyển** | `dbAdapter.get/all` + `cacheService` (Redis bypass) | — |
| `controllers/routeController.js` | 🟢 **Đã chuyển** | `dbAdapter.all` | — |
| `services/notificationService.js` | 🟢 **Đã chuyển** | `dbAdapter.run/get/all` | — |
| `controllers/authController.js` | ⏳ Đợt 1 | `datetime('now', '+5 minutes')`, `this.lastID` | Trung bình |
| `models/Tree.js`, `CareRecord.js`, `Incident.js` | ⏳ Đợt 2 | `this.lastID`, `this.changes` | Trung bình |
| `controllers/blockchainController.js` & `blockchainQueueService.js` | ⏳ Đợt 2 | `datetime('now')`, `this.lastID` | Trung bình |
| `controllers/treeController.js`, `careController.js`, `incidentController.js`, `aiController.js` | ⏳ Đợt 3 | `INSERT OR IGNORE`, `db.serialize` | Cao |
| `controllers/workOrderController.js` | ⏳ Đợt 4 | `db.serialize` transaction nhiều bảng, `INSERT OR IGNORE`, `lastID` | Rất cao (2.600+ dòng) |

## 2. Ghi Chú Bảo Toàn
- Trong suốt G2.5, `DB_DRIVER=sqlite` luôn là mặc định.
- Việc chuyển đổi từng module lớn (`workOrderController.js`, `treeController.js`, `careController.js`) sẽ được thực hiện theo từng sprint nhỏ có kiểm thử regression `29/29` sau mỗi module, tuyệt đối không sửa đồng loạt khi chưa có PostgreSQL staging chạy thật.

# 🗄️ G0 — DATABASE BACKUP & SCHEMA INVENTORY REPORT

## 1. Thông Tin Sao Lưu & Khôi Phục (Backup & Recovery)
- **Database nguồn:** `backend/urbantree.db`
- **Tệp sao lưu:** `backups/urbantree_v5.0_baseline.db` (đã cấu hình bỏ qua trong `.gitignore`)
- **SHA-256 Nguồn:** `49A5834E31938ACFF1936C6FB3FD1DE104462228C1D9759FA76BE4CEB8CEF8A7`
- **SHA-256 Backup:** `49A5834E31938ACFF1936C6FB3FD1DE104462228C1D9759FA76BE4CEB8CEF8A7` (Khớp 100%)
- **Kiểm tra toàn vẹn (`PRAGMA integrity_check`):** `ok`

## 2. Kiểm Kê Toàn Bộ 24 Bảng Dữ Liệu SQLite
| Tên bảng | Số bản ghi | Nhóm nghiệp vụ |
| :--- | :---: | :--- |
| `trees` | **5,425** | Danh mục cây xanh & tọa độ GIS |
| `tree_types` | 5 | Danh mục loài cây |
| `routes` | 5 | Tuyến đường huyết mạch |
| `operational_zones` | 3 | Vùng vận hành |
| `work_orders` | **162** | Lệnh công tác (12 trạng thái) |
| `work_order_items` | **752** | Danh sách cây trong lệnh |
| `work_order_history` | 420 | Lịch sử chuyển trạng thái |
| `care_records` | **749** | Lịch sử chăm sóc & cắt tỉa |
| `incidents` | **105** | Phản ánh sự cố |
| `incident_duplicate_reports` | 177 | Báo cáo trùng không gian-thời gian |
| `incident_updates` | 276 | Tiến độ xử lý sự cố |
| `integrity_anchors` | 203 | Neo toàn vẹn dữ liệu |
| `blockchain_audits` | 180 | Nhật ký kiểm toán blockchain |
| `blockchain_anchor_jobs` | 11 | Job neo hàng loạt |
| `blockchain_anchor_queue` | 0 | Hàng đợi neo bất đồng bộ |
| `ai_assessments` | 9 | Lịch sử đánh giá Gemini AI |
| `notifications` | 288 | Thông báo realtime |
| `campaigns` | 1 | Chiến dịch mùa bão |
| `maintenance_rules` | 5 | Quy tắc bảo dưỡng định kỳ |
| `equipment` | 4 | Xe cẩu / Thiết bị cơ giới |
| `teams` | 3 | Tổ đội kỹ thuật viên |
| `users` | 4 | Tài khoản người dùng (Admin/Staff/Citizen) |
| `otp_codes` | 10 | Mã OTP xác thực |
| `departments` | 0 | Phòng ban |

- **Chỉ mục (Indexes):** 16 explicit indexes (`idx_tree_code`, `idx_care_records_wo_tree`, `idx_incidents_work_order`, `idx_integrity_anchors_hash`, `idx_integrity_anchors_type_id`, `idx_notifications_*`, v.v.).
- **Triggers:** 0 triggers.

## 3. Quy Trình Rollback Nhanh Về v5.0
1. Dừng Backend server (`node backend/src/server.js`).
2. Khôi phục DB: `Copy-Item backups\urbantree_v5.0_baseline.db backend\urbantree.db -Force`.
3. Khôi phục mã nguồn: `git checkout v5.0-baseline`.
4. Khởi động lại server và xác minh `PRAGMA integrity_check`.

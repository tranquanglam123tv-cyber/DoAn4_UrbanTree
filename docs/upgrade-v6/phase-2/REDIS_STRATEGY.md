# ⚡ G2.5 — CHIẾN LƯỢC REDIS CACHE & EVENT-DRIVEN INVALIDATION

## 1. Nguyên Tắc Cốt Lõi (Consistency First)
- **KHÔNG BAO GIỜ cache** trạng thái giao dịch nghiệp vụ tức thời của:
  - `work_orders.status` (12-State Machine)
  - `work_order_items.status`
  - `equipment.status` (`IN_USE` / `AVAILABLE`)
  - `idempotency_keys` (phải đọc/ghi nguyên tử trực tiếp trên PostgreSQL)
- Các dữ liệu trên luôn đọc trực tiếp từ PostgreSQL Primary để đảm bảo 0 sai lệch trạng thái.

## 2. Danh Mục Dữ Liệu Được Phép Cache Trên Redis 7
| Nhóm dữ liệu | Redis Key Pattern | TTL | Cơ chế làm mới (Invalidation) |
| :--- | :--- | :---: | :--- |
| **Dashboard KPI & Stats** | `urbantree:dashboard:stats` | `30s` | Xóa key ngay khi có sự kiện `WORK_ORDER_VERIFIED`, `TREE_UPDATED`, `INCIDENT_CREATED` |
| **Storm Campaign Status** | `urbantree:campaign:storm-status` | `15s` | Xóa key khi nghiệm thu hoặc tạo lệnh bão |
| **Tree GeoJSON / Viewport** | `urbantree:trees:province:{id}` | `60s` | Xóa key khi `POST / PUT / DELETE /api/trees` |
| **Maintenance Telemetry** | `urbantree:dashboard:telemetry` | `60s` | Xóa key khi chốt `care_records` (`CONFIRMED`) |
| **Rate Limit Store** | `rl:{ip}:{route}` | `15m` | Tích hợp `rate-limit-redis` thay cho MemoryStore mặc định của Express |

## 3. Fallback An Toàn
Nếu kết nối Redis tạm thời gián đoạn (`ECONNREFUSED`), tầng Cache Wrapper tự động bỏ qua Redis (`cache-bypass`) và truy vấn trực tiếp PostgreSQL, không làm sập API.

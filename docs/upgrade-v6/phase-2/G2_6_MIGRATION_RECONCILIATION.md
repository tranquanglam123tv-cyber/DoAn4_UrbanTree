# 🔄 G2.6 — MIGRATION & RECONCILIATION REPORT

## 1. Trạng Thái: 🔴 BLOCKED (Chưa có PostgreSQL Staging Runtime)

| Hạng mục | Trạng thái | Lệnh thực thi | Kết quả thực tế & Bằng chứng | Hướng xử lý |
| :--- | :---: | :--- | :--- | :--- |
| **Kiểm tra dữ liệu nguồn SQLite** | 🟢 **PASS** | `inspect_sqlite_schema.js` trên `backend/urbantree.db` | **25 bảng**, **5.425 cây**, `invalidTrees = 0`, `invalidIncidents = 0` | Giữ nguyên SQLite làm nguồn gốc |
| **DDL PostgreSQL 16 + PostGIS** | 🟢 **PASS** | `backend/migrations/001_init_postgres_postgis.sql` | Đủ 25 bảng theo thứ tự topo, bảo toàn `UNIQUE`, `FOREIGN KEY`, `geom GEOGRAPHY(Point, 4326)`, `GiST` index | Sẵn sàng nạp vào PostgreSQL |
| **Script Migration & Đối soát sâu** | 🟢 **PASS** | `backend/scripts/migrate_sqlite_to_postgres.js` | Đã cài đối soát `COUNT(*)`, `ST_X/ST_Y(geom)`, `work_orders GROUP BY status`, `care_records GROUP BY anchor_status`, 0 bản ghi mồ côi | — |
| **Chạy Migration thực tế lên PostgreSQL** | 🔴 **BLOCKED** | `node backend/scripts/migrate_sqlite_to_postgres.js` | Chưa thể thực thi do thiếu PostgreSQL server & `pg` package | Chạy ngay sau khi Docker PostgreSQL `healthy` |

## 2. Quy Trình Thực Thi Khi Mở Khóa
```powershell
$env:DATABASE_URL="postgres://urbantree_admin:<PG_PASSWORD>@127.0.0.1:5432/urbantree"
node backend/scripts/migrate_sqlite_to_postgres.js
```
Script sẽ tự động chạy trong `BEGIN ... COMMIT` (tự động `ROLLBACK` nếu có bất kỳ sai lệch nào).

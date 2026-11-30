# 🐳 G2.6 — STAGING ENVIRONMENT SETUP REPORT

## 1. Trạng Thái Tổng Thể: 🔴 BLOCKED (Thiếu Docker Desktop / PostgreSQL Server)

| Hạng mục | Trạng thái | Lệnh thực thi | Kết quả thực tế | Hướng xử lý |
| :--- | :---: | :--- | :--- | :--- |
| **Docker CLI & Compose** | 🔴 **BLOCKED** | `docker --version; docker compose version` | `docker: The term 'docker' is not recognized` | Cài Docker Desktop trên Windows hoặc chạy trên Linux host có Docker |
| **Docker Desktop Executable** | 🔴 **BLOCKED** | `Test-Path "C:\Program Files\Docker\Docker\Docker Desktop.exe"` | `False` | Tải từ `https://www.docker.com/products/docker-desktop/` hoặc `winget install Docker.DockerDesktop` |
| **PostgreSQL CLI (`psql`)** | 🔴 **BLOCKED** | `psql --version` | `psql: The term 'psql' is not recognized` | Khởi chạy qua container `postgis/postgis:16-3.4-alpine` trong `docker-compose.staging.yml` |
| **Driver `pg` & `redis` trong `backend/node_modules`** | 🟡 **PENDING** | `Test-Path "backend\node_modules\pg"; Test-Path "backend\node_modules\redis"` | `False` / `False` | Chạy `npm install pg redis --prefix backend` khi kích hoạt staging |
| **Cấu hình Staging Files** | 🟢 **PASS** | Kiểm tra `docker-compose.staging.yml`, `backend/Dockerfile`, `.env.staging.example` | Đầy đủ healthcheck, bind `127.0.0.1`, `volatile-lru`, non-root `node` user | Sẵn sàng chạy ngay khi có Docker |

## 2. Hướng Dẫn Mở Khóa (Unblock) G2.6 Staging
1. Cài đặt **Docker Desktop** và khởi động Docker Engine.
2. Tạo tệp `.env` từ mẫu: `Copy-Item .env.staging.example .env` và điền mật khẩu/JWT secrets.
3. Cài đặt driver PostgreSQL & Redis cho Backend: `npm install pg redis --prefix backend`.
4. Khởi chạy PostgreSQL 16 + PostGIS 3.4 & Redis 7 staging:
   ```powershell
   docker compose -f docker-compose.staging.yml up -d postgres redis
   ```
5. Kiểm tra healthcheck:
   ```powershell
   docker compose -f docker-compose.staging.yml ps
   ```

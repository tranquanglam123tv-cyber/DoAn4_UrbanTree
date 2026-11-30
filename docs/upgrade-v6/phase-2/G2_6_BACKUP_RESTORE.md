# 💾 G2.6 — BACKUP & RESTORE VERIFICATION REPORT

## 1. Trạng Thái Sao Lưu & Khôi Phục

| Hạng mục | Trạng thái | Lệnh thực thi | Kết quả thực tế & Bằng chứng |
| :--- | :---: | :--- | :--- |
| **SQLite Source Backup** | 🟢 **PASS** | `Copy-Item backend\urbantree.db backups\urbantree_v5.0_baseline.db` | SHA-256 khớp 100%: `49A5834E31938ACFF1936C6FB3FD1DE104462228C1D9759FA76BE4CEB8CEF8A7` |
| **SQLite Backup Integrity Check** | 🟢 **PASS** | `PRAGMA integrity_check` trên `backups/urbantree_v5.0_baseline.db` | `{ integrity_check: 'ok' }` |
| **Git Checkpoint G2.5** | 🟢 **PASS** | `git tag v6.0-g2.5-checkpoint` | Đã khóa phạm vi G2.5, giữ nguyên `DB_DRIVER=sqlite` |
| **PostgreSQL `pg_dump` / `pg_restore` Drill** | 🔴 **BLOCKED** | `docker exec ... pg_dump -Fc` | Chờ cài Docker Desktop / PostgreSQL staging |

## 2. Lệnh Diễn Tập Backup & Restore PostgreSQL (Khi Mở Khóa G2.6)
```powershell
# Backup PostgreSQL staging (Custom format)
docker compose -f docker-compose.staging.yml exec -T postgres pg_dump -U urbantree_admin -Fc urbantree > backups/urbantree_pg_staging.dump

# Restore vào database kiểm thử mới để đối chiếu
docker compose -f docker-compose.staging.yml exec -T postgres pg_restore -U urbantree_admin -d urbantree_restore --clean --if-exists < backups/urbantree_pg_staging.dump
```

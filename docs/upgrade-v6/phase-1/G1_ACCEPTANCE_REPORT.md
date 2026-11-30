# 🏆 G1.4 — BÁO CÁO NGHIỆM THU GIAI ĐOẠN 1 (CONDITIONAL ACCEPTANCE PASSED)
> **Phiên bản đóng băng G1:** Git tag `v6.0-g1-baseline`  
> **Trạng thái:** 🟢 **100% PASSED & ACCEPTED**

---

## 1. Tổng Kết 6 Nhóm Kiểm Tra Nghiệm Thu G1.4

| Nhóm kiểm tra | Hạng mục xác nhận | Kết quả thực tế | Trạng thái |
| :--- | :--- | :--- | :---: |
| **1. Frontend** | Code-Splitting (`vite.config.ts`), Lazy Loading (`App.tsx`), GIS Worker, Offline Outbox UI | 10 views & 7 modals lazy-loaded; tách `vendor-leaflet`, `vendor-xlsx`, `vendor-qr` | 🟢 **PASS** |
| **2. GIS** | Đối chiếu 5.425 cây giữa Web Worker và `treeUtils.ts` | Haversine `maxDiff = 0m` (`5.24ms`); Radius 500m khớp 100%; ISA TRAQ khớp 100% (`2.16ms`); Fallback OK | 🟢 **PASS** |
| **3. Offline** | IndexedDB Outbox (`urbantree_offline_v6`), secret sanitization, retry backoff, `409 Conflict` | `token`/`password` bị lọc sạch; `base_version` cũ bị chặn HTTP `409` | 🟢 **PASS** |
| **4. Backend** | Race-free Atomic Idempotency (`IN_PROGRESS` lock), crash recovery (>30s), error lock release | 5 request đồng thời $\to$ **0 trùng lặp**; Stale lock (>30s) reclaim OK; 400 release lock OK | 🟢 **PASS** |
| **5. Database** | Bảo toàn 5.425 cây, lịch sử, Work Orders, Blockchain & Backup SQLite | `backups/urbantree_v5.0_baseline.db` (`PRAGMA integrity_check = ok`); 29/29 operational assertions PASS | 🟢 **PASS** |
| **6. Hiệu năng & Build** | Initial JS Gzip, TypeScript, Vite Build, Frozen File | Entry JS giảm từ `701.52 KB` $\to$ `217.41 KB gzip` (**-69.0%**); TS 0 lỗi; `HomeLandingView.tsx` SHA-1 `09dcbe69957ab2f762ea6e4cf24854cf1ab2117e` | 🟢 **PASS** |

---

## 2. Điều Kiện Chuyển Sang Giai Đoạn 2 (G2)
- G1 đã đạt 100% tiêu chí nghiệm thu.
- Cho phép bắt đầu thiết kế kiến trúc G2 (**PostgreSQL 16 + PostGIS + Redis + Docker Compose**) trong `docs/upgrade-v6/phase-2/`.
- **Chưa thay thế SQLite** cho đến khi có bản đối soát migration staging đạt 100%.

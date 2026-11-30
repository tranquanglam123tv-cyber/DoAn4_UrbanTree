# 🌳 KẾ HOẠCH NÂNG CẤP TOÀN DIỆN URBANTREE v5.0 → v6.0 ENTERPRISE

## 1. Nguyên Tắc Bất Biến (Backward-Compatible Evolution)
- **Không xây mới từ đầu:** Phát triển kế thừa trực tiếp từ UrbanTree v5.0 (`tag: v5.0-baseline`, commit `0e4049b`).
- **Bảo toàn dữ liệu & định danh:** Giữ nguyên **5.425 cây xanh**, toàn bộ lịch sử chăm sóc, 12 trạng thái Work Order State Machine và dữ liệu Blockchain.
- **Tệp đóng băng:** `src/components/HomeLandingView.tsx` (SHA-1: `09dcbe69957ab2f762ea6e4cf24854cf1ab2117e`) tuyệt đối không chỉnh sửa.
- **Kiểm chứng từng bước:** Mỗi giai đoạn đều phải đạt Gate nghiệm thu trước khi chuyển tiếp, luôn có phương án rollback.

## 2. Lộ Trình 5 Giai Đoạn (G0 → G4)
| Giai đoạn | Tên gọi | Trọng số | Trạng thái |
| :--- | :--- | :---: | :--- |
| **G0** | Chuẩn bị, Backup & Thiết lập Baseline | 10% | 🟢 **HOÀN TẤT & NGHIỆM THU** |
| **G1** | Frontend Performance (Code-Splitting), Web Worker GIS & Offline Mutation Queue | 25% | ⏳ **Sẵn sàng triển khai** |
| **G2** | Enterprise Backend (PostgreSQL 16 + PostGIS, Redis, Docker Compose, CI/CD) | 30% | ⏸️ Chờ G1 |
| **G3** | Gemini Vision AI & Storm Impact Engine | 25% | ⏸️ Chờ G2 |
| **G4** | IPFS Decentralized Storage, Digital Green Passport & Carbon Economy | 10% | ⏸️ Chờ G3 |

## 3. Quy Trình Dành Cho AI Coding Agent
1. Đọc tài liệu giai đoạn tương ứng trong `docs/upgrade-v6/`.
2. Kiểm tra mã nguồn thực tế trước khi sửa.
3. Thiết kế thay đổi nhỏ, độc lập, không phá vỡ API đang dùng.
4. Chạy `npx tsc --noEmit`, `npm run build` và bộ kiểm thử hồi quy (`29/29 PASS`).
5. Cập nhật báo cáo và chỉ tiến bước khi đạt tiêu chí nghiệm thu.

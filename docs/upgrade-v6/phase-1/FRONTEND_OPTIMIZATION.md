# ⚡ G1.1 — FRONTEND CODE-SPLITTING & LAZY LOADING REPORT

## 1. Thay Đổi Đã Thực Hiện
- **[vite.config.ts](file:///d:/TQLCNTT2311074/Nam4HK1/UrbunTreeDoAn4/vite.config.ts):** Cấu hình `build.rollupOptions.output.manualChunks` tách riêng các thư viện nặng (`vendor-react`, `vendor-leaflet`, `vendor-xlsx`, `vendor-animation`, `vendor-icons`, `vendor-qr`).
- **[src/App.tsx](file:///d:/TQLCNTT2311074/Nam4HK1/UrbunTreeDoAn4/src/App.tsx):** Chuyển đổi 10 route views (`MapView`, `WorkOrderCenterView`, `BlockchainVerifyView`, `TreeListView`, `DashboardView`, `StaffWorkstationView`, `CitizenPortalView`, `CareRecordsView`, `IncidentsView`, `NotificationsView`) và 7 modals (`TreeQrModal`, `TreeDetailModal`, `TreeFormModal`, `CareFormModal`, `QRScannerModal`, `PublicTreeModal`, `StaffManagementModal`) sang `React.lazy()` bọc trong `<Suspense>`.
- **Giữ nguyên đồng bộ:** `HomeLandingView.tsx` (Frozen SHA-1 `09dcbe69957ab2f762ea6e4cf24854cf1ab2117e`), `Header`, `LoginModal`, `PwaInstallBanner` để đảm bảo First Contentful Paint tức thì.

## 2. So Sánh Bundle Trước & Sau G1.1
| Chỉ số đo | Baseline (G0) | Sau G1.1 | Mức cải thiện |
| :--- | :---: | :---: | :---: |
| **Entry JS (`index-*.js`) Raw** | `3,179.81 KB` | `824.31 KB` | **-74.08%** |
| **Entry JS (`index-*.js`) Gzip** | `701.52 KB` | `214.85 KB` | **-69.37%** |
| **Tổng Initial JS Transfer (bao gồm vendor-react, icons, animation) Gzip** | `701.52 KB` | **`~269.24 KB`** | **-61.62% (Đạt sâu mục tiêu < 600 KB)** |
| **Leaflet (`vendor-leaflet`)** | Tải ngay lúc đầu | Tách riêng `43.34 KB gzip` | Chỉ tải khi mở Bản đồ |
| **Excel (`vendor-xlsx`)** | Tải ngay lúc đầu | Tách riêng `113.86 KB gzip` | Chỉ tải khi mở Danh mục cây |
| **QR (`vendor-qr`)** | Tải ngay lúc đầu | Tách riêng `55.76 KB gzip` | Chỉ tải khi quét/tạo QR |

## 3. Kiểm Chứng Bắt Buộc Sau G1.1
- `npx tsc --noEmit`: **0 lỗi**
- `npm run build`: **Exit Code 0**
- `git hash-object src/components/HomeLandingView.tsx`: `09dcbe69957ab2f762ea6e4cf24854cf1ab2117e` (100% nguyên vẹn)
- `node backend/scripts/verify_wave5_0_real_operational_workflow.js`: **29/29 PASS (0 FAIL)**

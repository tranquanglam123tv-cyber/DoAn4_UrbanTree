# 🗺️ G1.2 — GIS WEB WORKER REPORT

## 1. Kiến Trúc & Các Tệp Đã Tạo
1. **[src/workers/gis.types.ts](file:///d:/TQLCNTT2311074/Nam4HK1/UrbunTreeDoAn4/src/workers/gis.types.ts):** Định nghĩa payload tối giản (`GisTreeInput` chỉ truyền `id, latitude, longitude, healthStatus, tiltAngleDeg, hollowRatioPercent, dbhCm`), giao thức request/response có `requestId` và `durationMs`.
2. **[src/workers/gis.worker.ts](file:///d:/TQLCNTT2311074/Nam4HK1/UrbunTreeDoAn4/src/workers/gis.worker.ts):** Thực thi song song trên luồng Worker:
   - `CALCULATE_DISTANCES`: Khoảng cách Haversine làm tròn 0.1m (khớp 100% `treeUtils.ts`).
   - `FILTER_BY_RADIUS`: Lọc cây trong bán kính $R$ và xác định cây gần nhất.
   - `ANALYZE_RISK_MATRIX`: Chấm điểm ma trận rủi ro ISA TRAQ (`LOW`, `MODERATE`, `HIGH`, `EXTREME`).
3. **[src/services/gis/gis.worker-client.ts](file:///d:/TQLCNTT2311074/Nam4HK1/UrbunTreeDoAn4/src/services/gis/gis.worker-client.ts):** Singleton quản lý 1 Worker duy nhất, `Map<requestId, PendingRequest>`, timeout 8000ms, và cơ chế **Graceful Fallback** tự động tính toán trên luồng chính nếu trình duyệt không hỗ trợ Worker hoặc Worker lỗi.
4. **Tích hợp vào [src/components/MapView.tsx](file:///d:/TQLCNTT2311074/Nam4HK1/UrbunTreeDoAn4/src/components/MapView.tsx):**
   - `handleLocateMe`: Lọc bán kính 50m và tìm cây gần nhất trên Worker.
   - `analyzeRiskMatrix`: Tính toán toàn bộ ma trận ISA TRAQ cho 5.425 cây ngoài main thread.

## 2. Kết Quả Kiểm Chứng Đối Chiếu 5.425 Cây
- **Distance Equivalence (5.425 cây):** Sai số tối đa `0m` (khớp tuyệt đối).
- **Radius Filter (500m):** Tập kết quả IDs trùng khớp 100%.
- **ISA TRAQ Risk Matrix (5.425 cây):** Phân hạng và điểm số trùng khớp 100% từng cây.
- **Fallback Verification:** Hoạt động đồng nhất khi `Worker` không khả dụng.
- **TypeScript (`npx tsc --noEmit`):** 0 lỗi.
- **Production Build (`npm run build`):** Exit Code 0 (`dist/assets/gis.worker-*.js` = `2.19 KB`).
- **Regression Suite:** 29/29 PASS.
- **Frozen File `HomeLandingView.tsx`:** SHA-1 `09dcbe69957ab2f762ea6e4cf24854cf1ab2117e` (Nguyên vẹn 100%).

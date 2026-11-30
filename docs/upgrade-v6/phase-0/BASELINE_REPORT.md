# 📊 G0 — BASELINE REPORT (HIỆN TRẠNG THỰC TẾ v5.0)
> **Thời điểm đo:** 2026-11-30  
> **Git Baseline:** Commit `0e4049b` · Tag `v5.0-baseline` · Branch `main`

---

## 1. Môi trường & Dependencies
- **Frontend:** React `19.0.1`, Vite `6.4.5`, TypeScript `7.0.2`, Tailwind CSS `4.3.3`, Leaflet `1.9.4`, `@google/genai` `2.4.0`, `xlsx` `0.18.5`, `lucide-react` `0.546.0`, `gsap` `3.15.1`, `motion` `12.23.24`.
- **Backend:** Node.js `v24.22.0`, Express `4.19.2`, SQLite3 `5.1.7`, `ethers` `6.13.2`, `jsonwebtoken` `9.0.3`, `bcryptjs` `3.0.3`, `helmet` `8.3.0`, `express-rate-limit` `8.7.4`, Hardhat `2.22.10`.

## 2. Frontend Build Baseline (`npm run build`)
| Artifact | Raw Size (Bytes) | Raw Size (KB) | Gzip Size | Ghi chú |
| :--- | :---: | :---: | :---: | :--- |
| `dist/assets/index-eSd2D8tu.js` | `3,179,812` | `3,105.29 KB` | `701.52 KB` | Single monolithic JS chunk (Mục tiêu G1 tách nhỏ) |
| `dist/assets/index-rfjuUnVq.css` | `316,338` | `308.92 KB` | `41.60 KB` | Tailwind CSS bundle |
| `dist/index.html` | `2,976` | `2.91 KB` | `1.22 KB` | Entry HTML |
| **TypeScript Check (`npx tsc --noEmit`)** | **0 errors** | — | — | Exit Code 0 |

## 3. Tệp Đóng Băng (Frozen Boundary)
- `src/components/HomeLandingView.tsx`
  - Git Hash (`git hash-object`): `09dcbe69957ab2f762ea6e4cf24854cf1ab2117e`
  - Trạng thái: **100% nguyên vẹn**.

## 4. Kết Luận G0
Mọi chỉ số baseline đã được đo đạc trực tiếp từ hệ thống thật (không ước lượng). Sẵn sàng làm mốc so sánh cho **Giai đoạn 1 (Frontend Optimization)**.

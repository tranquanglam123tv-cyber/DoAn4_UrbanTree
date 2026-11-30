# 🛡️ G0 — SECURITY & REGRESSION TEST BASELINE REPORT

## 1. Security Baseline (Cloudflare Security Audit Status)
- **VULN-AUTH-001 (Credential Bypass):** Đã khắc phục — gỡ bỏ backdoor `admin123`/`123456`, toàn bộ tài khoản sử dụng hash bcrypt thực tế.
- **VULN-AUTH-002 (Mock Google Token):** Đã khắc phục — chặn 100% ở `NODE_ENV === 'production'`.
- **VULN-AUTH-003 (Weak PRNG OTP):** Đã khắc phục — dùng `crypto.randomInt(100000, 1000000)`.
- **VULN-IDOR-001 (Horizontal IDOR):** Đã khắc phục — kiểm tra `assigned_team_id` trên `PATCH /api/work-orders/items/:itemId`.
- **VULN-LEAK-001 (Permissive CORS):** Đã khắc phục — chặn origin lạ khi `NODE_ENV === 'production'`.
- **Ghi chú kỹ thuật phát hiện trong G0:** Tệp tương thích ngược `backend/src/routes/api.js` vẫn khai báo các route legacy cho `/trees` và `/care-records` không gắn middleware phân quyền; hiện tại các route này bị che (shadowed) vì `treeRoutes` và `careRoutes` được mount trước trong `server.js`. Khuyến nghị dọn dẹp ở G2.

## 2. Regression Test Baseline (`2026-11-30`)
- **Bộ kiểm thử tác chiến thực tế:** `node backend/scripts/verify_wave5_0_real_operational_workflow.js`
  - **Kết quả:** **29/29 PASS | 0 FAIL**
  - Bao gồm: Tạo lệnh công tác 10 cây (khóa xe `IN_USE`), thực thi checklist (`PENDING_VERIFICATION`), kiểm tra F5 refresh truth, từ chối nghiệm thu (`REJECTED`), phê duyệt nghiệm thu (`COMPLETED`, chốt `CONFIRMED`, giải phóng xe `AVAILABLE`), và đối soát bảo toàn số liệu chiến dịch bão (`TOTAL = VERIFIED + IN_PROGRESS + ASSIGNED + UNASSIGNED + BLOCKED`).
- **Static Analysis:** `npx tsc --noEmit` — **0 lỗi**.

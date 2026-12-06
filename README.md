# 🌳 UrbanTree — Hệ thống Quản lý Cây xanh Đô thị (GIS, QR Code & Blockchain)

> **Học phần:** Đồ án 4 (CNTT2311)  
> **Địa bàn mô hình hóa:** Mạng lưới cây xanh đô thị TP. Cần Thơ (Ninh Kiều, Bình Thủy, Cái Răng)  
> **Báo cáo đồ án chính thức:** [`tailieu/DOAN4_UrbanTree.pdf`](tailieu/DOAN4_UrbanTree.pdf)  
> **Nhóm thực hiện:**
> - **Đặng Thế Thuận:** Kiến trúc Backend API (Express.js), cơ sở dữ liệu (SQLite / PostgreSQL adapter), quy trình nghiệp vụ cây xanh – sự cố – điều phối xe, phân quyền & hạt giống dữ liệu.
> - **Trần Quang Lâm:** Smart Contract (`UrbanTreeRegistry.sol`), Hardhat EVM Node, chuẩn hóa dữ liệu `Canonical JSON v1` & hàm băm `SHA-256`, giao diện Web SPA/PWA (React + TypeScript) & bản đồ số GIS.

---

## 1. Tổng quan & Bài toán giải quyết

**UrbanTree** số hóa trọn vòng đời quản lý hạ tầng cây xanh đô thị, kết nối ba nhóm đối tượng **Ban Quản trị (`ADMIN`)**, **Kỹ thuật viên hiện trường (`STAFF`)** và **Người dân (`CITIZEN`)** trên một nền tảng Web SPA/PWA duy nhất:

1. **Quản lý hồ sơ cây xanh, sinh thái & rủi ro kỹ thuật:**
   - Lưu trữ hồ sơ từng cá thể cây theo mã định danh công khai (`public_code`, ví dụ `TREE-001`) và thứ tự tuyến phố (`HB-01`, `HB-02`...).
   - Ước tính sinh khối, lượng CO₂ hấp thụ và sản lượng oxy theo mô hình lâm sinh **Allometric (i-Tree Eco)**.
   - Đánh giá rủi ro an toàn cây đô thị theo chuẩn **ISA TRAQ** (góc nghiêng thân, tỷ lệ rỗng thân Arbotom, vùng bảo vệ rễ **RPZ BS 5837**).
2. **Định danh QR & Bản đồ số GIS hiệu năng cao:**
   - Sinh mã QR quang học động bằng thư viện `qrcode` trỏ trực tiếp về hồ sơ từng cây và hỗ trợ quét trực tiếp từ camera thiết bị qua `jsqr` (kèm phương án tải ảnh và nhập mã tay dự phòng).
   - Trực quan hóa mạng lưới cây, điểm nóng sự cố và lớp vùng bảo vệ rễ RPZ trên bản đồ **Leaflet** (OpenStreetMap & vệ tinh Esri), xử lý lọc bán kính GPS qua **Web Worker** (`gis.worker.ts`) và chuyển đổi thích ứng giữa `CircleMarker` và `DivIcon` theo mức thu phóng.
3. **Điều hành xe cơ giới & Tiếp nhận sự cố theo SLA:**
   - Tổ chức điều phối đội xe chuyên dụng (xe thang 18 m, 22 m, xe cẩu, xe bồn) theo phân ban chuyên trách, năng lực kỹ thuật và bộ quy tắc sinh lệnh định kỳ (`TIME_BASED` / `CONDITION_BASED`).
   - Cho phép người dân gửi phản ánh sự cố không cần tạo tài khoản, cấp ngay mã vé `INC-XXXXX` để tra cứu tiến trình độc lập, đồng thời hỗ trợ giám sát thời hạn SLA và quy trình tái báo cáo (`REOPENED`).
4. **Bảo chứng tính toàn vẹn dữ liệu (Canonical JSON v1 + SHA-256 + EVM):**
   - Chuẩn hóa hồ sơ cây, nhật ký chăm sóc và phản ánh theo **Canonical JSON v1 (RFC 8785)** (cố định thứ tự khóa, chuẩn hóa Unicode `UTF-8 NFC`, ngày giờ `UTC ISO-8601`, tọa độ 6 chữ số thập phân, loại bỏ PII) trước khi băm **SHA-256**.
   - Cung cấp công cụ kiểm chứng đối soát (**Live Verifier**) và mô phỏng can thiệp dữ liệu (**Tamper Lab**) để phát hiện mọi thay đổi trái phép sau thời điểm chốt hồ sơ.

---

## 2. Công nghệ sử dụng (Verified Tech Stack)

| Tầng hệ thống | Công nghệ & Thư viện | Chi tiết triển khai |
| :--- | :--- | :--- |
| **Frontend Web SPA/PWA** | React 19, TypeScript, Vite 6, Tailwind CSS v4 | Giao diện thích ứng Desktop & Mobile (Sáng / Tối), PWA (`public/sw.js`), hàng đợi ngoại tuyến với IndexedDB (`src/services/offline/`). |
| **Bản đồ số GIS** | Leaflet (`1.9.4`), OpenStreetMap, Esri Satellite, Web Worker | Lọc khoảng cách GPS ngoài luồng UI chính qua `src/workers/gis.worker.ts`. |
| **Mã QR & Tài liệu** | `qrcode` (`1.5.4`), `jsqr` (`1.4.0`), `xlsx` (`0.18.5`) | Sinh/tải PNG mã QR, giải mã QR bằng camera/ảnh, xuất/nhập bảng tính Excel/CSV/GeoJSON và in báo cáo/lệnh tuyến A4 (`@media print`). |
| **Backend API** | Node.js, Express.js (`4.19.2`) | Bảo mật HTTP với `helmet`, nén Gzip, giới hạn tần suất (`express-rate-limit`), thông báo thời gian thực qua **Server-Sent Events** (`/api/events`). |
| **Cơ sở dữ liệu** | SQLite 3 (`urbantree.db`) & Adapter PostgreSQL/PostGIS | Mặc định dùng SQLite cục bộ qua `dbAdapter.js`; hỗ trợ PostgreSQL + PostGIS (`backend/migrations/001_init_postgres_postgis.sql`) và Redis cache ở môi trường staging. |
| **Xác thực & Phân quyền** | JWT (`jsonwebtoken`), `bcryptjs`, Google OAuth 2.0, `nodemailer` | Đăng nhập mật khẩu, OTP Email, Google GIS; kiểm soát quyền RBAC 3 vai trò và 5 khóa quyền nghiệp vụ (`CARE_WRITE`, `INCIDENT_RESOLVE`, `TREE_FELL_APPROVE`, `EXPORT_REPORT`, `STAFF_MANAGE`). |
| **Blockchain & Toàn vẹn** | Solidity `^0.8.20`, Hardhat (`2.22.10`), Ethers.js (`6.13.2`) | Hợp đồng thông minh `UrbanTreeRegistry.sol` triển khai trên Hardhat Local EVM (`127.0.0.1:8545`, Chain ID `31337`), đồng bộ băm `SHA-256` + Canonical JSON v1 giữa Frontend và Backend. |
| **Trí tuệ nhân tạo** | Google Gemini API (`@google/genai`) | Trợ lý đánh giá sức khỏe cây, gợi ý loài phù hợp khí hậu, dự đoán rủi ro và kế hoạch chăm sóc (`/api/v1/ai/*`). |

> **Lưu ý minh bạch về phạm vi triển khai:**
> - **Ranh giới kiểm toán Blockchain:** Giao diện kiểm toán trên Web SPA (`BlockchainVerifyView.tsx`) thực hiện đối soát mã băm với bảng `integrity_anchors` thông qua các API nội bộ (kèm thông tin khối/giao dịch giả lập phục vụ đối chiếu UI), trong khi nhánh giao dịch thực tế với mạng Hardhat EVM qua `UrbanTreeRegistry.sol` và `ethers.JsonRpcProvider` được tách riêng tại các route Blockchain trên tầng Backend (`/api/blockchain/*` và trang `/verifier`).
> - **Trạng thái một số tính năng giao diện:** Thẻ QR công dân (`CitizenPortalView.tsx`) và biển số nhôm (`DigitalAlloyTag.tsx`) là đồ họa SVG mô phỏng (mã QR quang học thật từ thư viện `qrcode` nằm ở `TreeQrModal.tsx`); danh sách cây theo dõi và thao tác đổi quà Eco-Points trong hồ sơ công dân chạy ở mức dữ liệu mẫu/trình duyệt; thư mục `mobile/` hiện là khung khởi tạo Flutter mặc định (`Flutter Demo`), còn giao diện di động hoàn chỉnh của đồ án chạy trực tiếp trên Web Responsive / PWA trong `src/`.

---

## 3. Phân hệ chức năng theo vai trò

### 3.1. Ban Quản trị (`ADMIN`)
- **Dashboard tổng quan (`DashboardView.tsx`):** Thống kê 5 chỉ số KPI, phân bố cây theo khu vực và mức rủi ro ISA TRAQ (biểu đồ SVG Donut), phân tích sinh khối – CO₂ Allometric, biểu đồ chăm sóc 7 ngày gần nhất, xuất báo cáo hành chính khổ A4 và quản lý phân quyền nhân sự (`StaffManagementModal.tsx`).
- **Hồ sơ cây xanh & Tuyến phố (`TreeListView.tsx`, `TreeDetailModal.tsx`, `TreeFormModal.tsx`, `TreeQrModal.tsx`):** Chuyển đổi 3 góc nhìn (Lưới thẻ, Hành lang tuyến phố, Bảng dữ liệu), xuất bảng kê điều động tuyến A4 (`CorridorWorkOrderModal.tsx`), xem chi tiết 5 tab (Thông tin thực địa + ISA TRAQ, Biển số nhôm, Nhật ký chăm sóc, Sự cố, Xác minh Blockchain), tạo/nhập cây hàng loạt (Excel/CSV/GeoJSON) và in ấn Decal QR.
- **Bản đồ số GIS (`MapView.tsx`):** Bật/tắt độc lập lớp Cây xanh, Điểm nóng sự cố, Vùng bảo vệ rễ (RPZ), tìm kiếm địa chỉ và lọc bán kính quanh vị trí người dùng.
- **Trung tâm Điều hành Xe cơ giới (`WorkOrderCenterView.tsx`):** Theo dõi 4 tab (Báo cáo điều xe ca trực, Hàng đợi lệnh công tác, Biên chế tổ đội & xe cơ giới, Quy tắc bảo dưỡng tuyến) cùng ngăn trượt nghiệm thu chi tiết từng cây trên tuyến (`RightSlideOverDrawer.tsx`).
- **Điều phối Sự cố (`IncidentsView.tsx`) & Kiểm toán Blockchain (`BlockchainVerifyView.tsx`):** Bố cục Master–Detail xử lý vé cộng đồng kèm đồng hồ cảnh báo SLA; bảng thống kê độ phủ neo dữ liệu, neo hàng loạt, Live Verifier và Tamper Lab.

### 3.2. Kỹ thuật viên thực địa (`STAFF`)
- **Bàn làm việc thực địa (`StaffWorkstationView.tsx`):** Hiển thị ca trực, tọa độ GPS, phương tiện biên chế, 4 lối tắt thực địa (Duy tu hàng loạt, Radar GPS 5 m, Quét QR, Ghi âm giọng nói) và 5 tab nghiệp vụ: *Lệnh Tuyến Của Đội*, *Sự Cố Được Giao* (ưu tiên vé tái báo cáo `REOPENED` kèm ảnh trước–sau xử lý), *Duy Tu Hàng Loạt Tuyến Phố* (3 bước), *Danh Mục Cây Tuyến Phố*, và *Bảo Chứng PoW On-Chain*.
- **Ghi nhận chăm sóc (`CareFormModal.tsx`):** Kiểm soát qua quyền `CARE_WRITE`, lưu tình trạng trước–sau, thiết bị, vật tư, ảnh hiện trường và tự động tạo dấu vết băm SHA-256 theo Canonical JSON v1.

### 3.3. Người dân (`CITIZEN`)
- **Trang chủ công cộng (`HomeLandingView.tsx`, `ScrollSCurveJourney.tsx`):** Ba lối vào trực tiếp (Khám phá bản đồ, Phản ánh sự cố cây, Quét mã QR), khung xem trước bản đồ trực quan, hành trình chữ S giải thích quy trình SOP và câu hỏi thường gặp.
- **Phản ánh & Tra cứu theo mã (`IncidentsView.tsx`):** Gửi phản ánh sự cố không cần đăng nhập, nhận mã vé `INC-XXXXX` để tra cứu tiến trình xử lý theo thời gian thực mà không lộ thông tin cá nhân của người báo khác.
- **Hồ sơ Công dân Xanh (`CitizenPortalView.tsx`):** Thẻ thành viên `Smart Eco-Pass`, lịch sử phản ánh cá nhân (hỗ trợ lọc & tái báo cáo nếu chưa hài lòng), danh sách cây theo dõi, bộ huy hiệu thành tích, gian hàng Eco-Points và mục giải thích minh bạch Blockchain.

---

## 4. Cấu trúc thư mục dự án

```text
UrbunTreeDoAn4/
├── src/                                # Mã nguồn Frontend Web SPA / PWA (React + TypeScript)
│   ├── components/                     # Giao diện các phân hệ (Dashboard, Map, WorkOrder, Staff, Citizen...)
│   │   ├── common/                     # Thành phần dùng chung (Drawer, SearchSelect, nền Sáng/Tối...)
│   │   └── home/                       # Hành trình chữ S trên trang chủ công cộng
│   ├── db/                             # Kho lưu trữ trạng thái SPA & engine điều phối (storage.ts, operationsEngine.ts)
│   ├── hooks/                          # Custom hooks (Escape overlay, Realtime SSE, Offline Sync)
│   ├── services/                       # Canonical JSON/SHA-256, Blockchain API client, QR service, GIS & Offline IndexedDB
│   ├── types/                          # Định nghĩa kiểu TypeScript dùng chung
│   ├── utils/                          # Hàm nghiệp vụ (RBAC permissions, Allometric, ISA TRAQ, RPZ, phân vùng)
│   └── workers/                        # Web Worker xử lý lọc bán kính không gian GIS
├── backend/                            # Mã nguồn Backend API, Database & Hardhat Blockchain
│   ├── contracts/                      # Smart Contract Solidity (UrbanTreeRegistry.sol)
│   ├── migrations/                     # Script khởi tạo schema PostgreSQL + PostGIS
│   ├── scripts/                        # Script deploy contract, seed dữ liệu Cần Thơ, benchmark & kiểm định
│   ├── src/
│   │   ├── config/                     # Khởi tạo SQLite (db.js) & Dual-driver Adapter (dbAdapter.js)
│   │   ├── controllers/                # Xử lý API (Auth, Tree, Care, Incident, WorkOrder, Dashboard, Blockchain, AI)
│   │   ├── middleware/                 # Xác thực JWT/RBAC & kiểm soát Idempotency
│   │   ├── models/                     # Mô hình dữ liệu Tree, CareRecord, Incident
│   │   ├── public/                     # Trang HTML tĩnh (/citizen, /admin, /verifier) & tài nguyên PWA
│   │   ├── routes/                     # Định tuyến RESTful API (/api/v1/*, /api/*)
│   │   └── services/                   # Hash Service, Blockchain Client/Queue, Cache, SSE, Email OTP, Gemini AI
│   ├── test/                           # Bộ kiểm thử dịch vụ Backend
│   ├── hardhat.config.js               # Cấu hình mạng Hardhat Local EVM
│   └── package.json                    # Dependencies Backend & scripts Hardhat
├── public/                             # Tài nguyên tĩnh cho Vite (Service Worker, ảnh nền ngày/đêm)
├── scripts/                            # Script tiện ích (_hashcheck.ts, enrichOsmExcel.cjs)
├── file_md/                            # Tài liệu lộ trình, phân công và nhật ký QA tham khảo
├── plugin/                             # Plugin FigCli (bridge kết nối Figma)
├── mobile/                             # Khung dự án Flutter khởi tạo
├── tailieu/
│   └── DOAN4_UrbanTree.pdf             # Báo cáo đồ án tốt nghiệp chính thức (PDF)
├── docker-compose.staging.yml          # Cấu hình Docker chạy PostgreSQL/PostGIS + Redis + Backend
├── .env.example                        # Mẫu biến môi trường cho Frontend / Docker
├── backend/.env.example                # Mẫu biến môi trường cho Backend (PORT, JWT, SMTP, Gemini, RPC)
├── package.json                        # Dependencies Frontend & lệnh dev/build/lint
└── vite.config.ts                      # Cấu hình Vite (port 3000 & proxy sang backend port 5001)
```

---

## 5. Hướng dẫn cài đặt & Khởi chạy hệ thống

### 5.1. Yêu cầu môi trường
- **Node.js** phiên bản `18.x` hoặc `20.x+` (khuyên dùng bản LTS mới).
- **npm** đi kèm Node.js.
- **Docker & Docker Compose** *(tùy chọn, chỉ cần nếu chạy môi trường staging với PostgreSQL/PostGIS và Redis)*.

### 5.2. Cài đặt thư viện & Cấu hình biến môi trường

1. **Cài đặt thư viện Frontend** (tại thư mục gốc):
   ```powershell
   npm install
   ```

2. **Cài đặt thư viện Backend**:
   ```powershell
   cd backend
   npm install
   cd ..
   ```

3. **Tạo file cấu hình `.env`** từ mẫu (chỉnh lại các khóa bí mật khi cần dùng AI Gemini, Google OAuth, Email OTP hoặc Deployer key):
   ```powershell
   Copy-Item .env.example .env
   Copy-Item backend\.env.example backend\.env
   ```
   > Mặc định `backend/.env.example` cấu hình `PORT=5001` và `BLOCKCHAIN_RPC_URL=http://127.0.0.1:8545`. Khi chưa cấu hình `DATABASE_URL`, Backend tự chạy bằng SQLite tại `backend/urbantree.db`.

### 5.3. Khởi chạy hệ thống ở chế độ phát triển (Local Dev)

Mở các cửa sổ Terminal riêng biệt tại thư mục gốc dự án:

- **Bước 1 — (Tùy chọn) Khởi chạy mạng Blockchain Hardhat cục bộ:**
  ```powershell
  # Terminal 1: Mở Hardhat Local Node (http://127.0.0.1:8545)
  cd backend
  npm run chain:node
  ```
  ```powershell
  # Terminal 2: Biên dịch & deploy UrbanTreeRegistry.sol lên mạng localhost
  cd backend
  npm run chain:deploy
  ```
  *(Địa chỉ hợp đồng sau khi deploy được ghi tự động vào `backend/deployed-contract.json`.)*

- **Bước 2 — Khởi chạy Backend API (cổng `5001`):**
  ```powershell
  npm run backend
  # Hoặc chế độ tự tải lại khi sửa code:
  npm run backend:dev
  ```
  Kiểm tra máy chủ hoạt động tại `http://localhost:5001/health`.

- **Bước 3 — Khởi chạy Frontend Web SPA (cổng `3000`):**
  ```powershell
  npm run dev
  ```
  Truy cập ứng dụng tại **`http://localhost:3000`** (Vite tự động proxy các đường dẫn `/api`, `/citizen`, `/admin`, `/verifier` sang `http://localhost:5001`).

> *Lưu ý:* Trong `package.json` có khai báo sẵn `"start"` (`./run.ps1`) và `"share"` (`./share.ps1`), tuy nhiên các script tự động hóa này không còn nằm trong bản rút gọn nên vui lòng khởi chạy trực tiếp bằng `npm run backend` và `npm run dev` như hướng dẫn trên.

### 5.4. Khởi chạy Backend Staging với Docker (PostgreSQL + PostGIS + Redis)

Nếu muốn chạy thử Backend cùng PostgreSQL/PostGIS và Redis, điền đủ `PG_PASSWORD`, `JWT_SECRET`, `JWT_REFRESH_SECRET` trong `.env` tại thư mục gốc rồi chạy:
```powershell
docker compose -f docker-compose.staging.yml up -d --build
```

---

## 6. Danh mục API & Cổng truy cập chính

### 6.1. Nhóm RESTful API (`/api/...` và `/api/v1/...`)
- **Hệ thống & Realtime:** `GET /health`, `GET /api/system/network`, `GET /api/events` (SSE stream), `GET/PATCH /api/v1/notifications`
- **Xác thực:** `POST /api/v1/auth/google`, `POST /api/v1/auth/otp/send`, `POST /api/v1/auth/otp/verify`, `POST /api/v1/auth/refresh`, `GET /api/v1/auth/me`
- **Cây xanh, Chăm sóc & Thống kê:** `/api/trees`, `/api/care-records`, `/api/dashboard/stats`
- **Sự cố & Lệnh công tác:** `/api/incidents`, `/api/work-orders`
- **Trí tuệ nhân tạo (Gemini AI):** `GET/POST /api/v1/ai/trees/:id/health`, `/api/v1/ai/climate-match`, `/api/v1/ai/trees/:id/risk`, `/api/v1/ai/trees/:id/care-plan`
- **Blockchain & Kiểm chứng:** `/api/blockchain/status`, `/api/blockchain/anchor`, `/api/blockchain/verify/:recordId`, `/api/blockchain/explorer`, `/api/blockchain/record/:recordId`

### 6.2. Các trang tĩnh phục vụ trực tiếp từ Backend (`http://localhost:5001`)
- `/citizen` — Cổng tra cứu cây & gửi phản ánh công cộng (`backend/src/public/citizen.html`)
- `/admin` — Giao diện quản trị kết nối API/Blockchain phía Backend (`backend/src/public/admin.html`)
- `/verifier` — Công cụ kiểm chứng toàn vẹn đối chiếu Smart Contract (`backend/src/public/verifier.html`)

---

## 7. Kiểm thử, Build & Tài khoản Demo

### 7.1. Lệnh kiểm tra kỹ thuật
```powershell
# Kiểm tra kiểu TypeScript (Exit Code = 0)
npm run lint

# Build bản production cho Frontend vào thư mục dist/
npm run build

# Chạy kiểm thử đối xứng Canonical JSON v1 & SHA-256 giữa Frontend và Backend (10/10 cases)
npx tsx src/services/hashService.test.ts

# Chạy kịch bản demo tự động toàn trình (yêu cầu Backend đang chạy tại cổng 5001)
npm run demo

# Đo hiệu năng Backend API & khối lượng lớn (yêu cầu Backend đang chạy)
node backend/scripts/benchmark_cp4.js
```

### 7.2. Tài khoản trải nghiệm nhanh trong giao diện Đăng nhập
Khi mở hộp thoại **Đăng nhập** trên ứng dụng Web (`http://localhost:3000`), có thể bấm chọn nhanh các tài khoản mẫu tương ứng với từng vai trò:
- **Ban Quản trị (`ADMIN`):** `admin` — *Đặng Thế Thuận* (tab *Cán Bộ / Kỹ Thuật*)
- **Kỹ thuật viên (`STAFF`):** `staff_lam` — *Trần Quang Lâm* (tab *Cán Bộ / Kỹ Thuật*)
- **Người dân (`CITIZEN`):** `nguyenvanan` — *Nguyễn Văn An* (nút *Vào nhanh tài khoản mẫu* ở tab *Người Dân / Cộng Đồng*)

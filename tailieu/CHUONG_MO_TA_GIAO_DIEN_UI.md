# CHƯƠNG: MÔ TẢ CHI TIẾT GIAO DIỆN NGƯỜI DÙNG (UI)

> **Dự án:** UrbanTree — Hệ thống Quản lý Cây xanh Đô thị tích hợp QR Code & Blockchain (`DoAn4_UrbanTree`)  
> **Tài liệu tham chiếu:** `DO AN 4.pdf` / `DO AN 4.docx`, mã nguồn Frontend (`src/components/*`), Backend Micro-Portals (`backend/src/public/*.html`), và cấu hình Mobile/PWA (`mobile/`, `public/manifest.json`).

---

## 1. Tổng quan giao diện chung (Overview)

### 1.1. Phong cách thiết kế (Design System & Visual Language)

Giao diện của hệ thống **UrbanTree** được xây dựng theo phong cách **hiện đại, trực quan và lấy dữ liệu không gian – bản đồ làm trung tâm** (*Map & Data-Driven UI*), kết hợp giữa tính nghiêm túc của cổng điều hành đô thị thông minh và sự thân thiện của hệ sinh thái xanh:

- **Hệ màu sinh thái nhất quán (Eco-Palette):**
  - **Chế độ Sáng (Light Mode):** Sử dụng tông xanh rừng làm màu nhận diện chủ đạo (`#174B36` *Forest*, `#347A50` *Leaf*, `#4C956C` *Mint*) kết hợp nền sáng dịu mắt (`#F8FAF9`, `#F6F5EC` *Canvas*) và màu nhấn vàng kem (`#F3E8B2` *Van Gogh*) cho nhãn hệ thống.
  - **Chế độ Tối (Dark Mode):** Hỗ trợ chuyển đổi trực tiếp trên thanh tiêu đề (`Header.tsx`) với nền tối sâu (`#070e0a`, `#0c1812`) và chữ nhấn xanh ngọc (`#00FF9D` / `emerald-400`), giúp kỹ thuật viên thực địa quan sát tốt vào ban đêm hoặc ngoài trời nắng gắt.
  - **Mã màu trạng thái nghiệp vụ:** Xanh ngọc (`GOOD` / Hợp lệ On-chain), Xám xanh (`FAIR` / Bình thường), Vàng hổ phách (`POOR` / Chờ xử lý / Mùa bão), Đỏ hoa hồng (`CRITICAL` / Sự cố khẩn cấp / Phát hiện sai lệch Hash Mismatch).
- **Phong cách thẻ Bento & Glassmorphism:** Các khối KPI, bảng điều phối và thẻ thông tin sử dụng hiệu ứng kính mờ (`backdrop-blur`), bo góc lớn (`rounded-2xl`, `rounded-3xl`), viền mảnh (`border-slate-200`, `border-emerald-500/20`), kết hợp các hiệu ứng phản hồi vi mô (*micro-interactions*) như mầm cây phát sáng (`GlowingSprout`), hạt sinh học nền nhẹ (`SporeBackground`, `AmbientSunLeavesBackground`) và tia quét laser khi xác minh Blockchain.
- **Trực quan hóa bằng Bản đồ GIS & Bảng dữ liệu:** Dữ liệu cây xanh được trình bày song song qua **Bản đồ số tương tác Leaflet** (`MapView.tsx`) và **Bảng dữ liệu phân trang / chế độ Tuyến phố / Lưới thẻ** (`TreeListView.tsx`, `admin.html`, `verifier.html`), cho phép người dùng chuyển đổi linh hoạt tùy theo tác vụ tra cứu vị trí hay xử lý hàng loạt.

### 1.2. Bố cục chung của hệ thống (Layout Architecture)

Hệ thống `DoAn4_UrbanTree` tổ chức giao diện theo mô hình **hai lớp cổng truy cập bổ trợ nhau**:
1. **Ứng dụng Web SPA hợp nhất (`src/App.tsx`, Vite dev `localhost:3000`):** Cung cấp đầy đủ toàn bộ chức năng cho 3 vai trò (`CITIZEN`, `STAFF`, `ADMIN`) trong một bố cục chuẩn hóa.
2. **Ba cổng Web chuyên biệt trên máy chủ Backend (`backend/src/server.js`, cổng `localhost:5001`):** Phục vụ nhanh từng luồng nghiệp vụ độc lập qua các route `/citizen`, `/admin`, `/verifier` (tương ứng `citizen.html`, `admin.html`, `verifier.html`).

Cấu trúc khung bố cục (*App Shell*) của hệ thống gồm 4 vùng chính:

| Vùng bố cục | Thành phần nguồn | Vai trò & Nội dung hiển thị |
| :--- | :--- | :--- |
| **1. Thanh Header / Điều hướng chính** | `src/components/Header.tsx`<br>`header` trong `citizen.html`, `admin.html`, `verifier.html` | - **Bên trái:** Logo UrbanTree (`LOGO.png`) hoặc biểu tượng phân hệ kèm tên cổng và trạng thái kết nối (Node EVM / Live Dispatch).<br>- **Chính giữa (Desktop `lg+`):** Thanh điều hướng dạng viên thuốc (*pill navigation*) chứa tối đa 5 không gian làm việc theo vai trò (Ví dụ Admin: `TỔNG QUAN`, `TÀI SẢN CÂY` [chuyển nhanh `BẢNG`/`BẢN ĐỒ`], `ĐIỀU HÀNH & XE`, `SỰ CỐ`, `KIỂM TOÁN`).<br>- **Bên phải:** Nút Quét mã QR nhanh, nút chuyển Sáng/Tối, Chuông thông báo (`NotificationsView`), và Menu hồ sơ người dùng / chuyển vai trò hoặc liên kết chéo giữa `/citizen`, `/admin`, `/verifier`. |
| **2. Dải cảnh báo khẩn cấp (Sub-header Ticker)** | `EmergencyStormTicker.tsx` | Thanh thông báo động nằm ngay dưới Header, hiển thị số lượng cây cần rà soát cắt tỉa trước mùa mưa bão và nút kích hoạt điều phối lệnh công tác nhanh cho Admin/Staff. |
| **3. Khu vực nội dung chính (Main Workspace)** | `<main>` trong `src/App.tsx`<br>và `<main>` trong các cổng `:5001` | Chiếm toàn bộ phần thân trang (`max-w-7xl` cho ứng dụng điều hành, `max-w-6xl` cho Verifier, `max-w-md` cho Mobile Citizen), hiển thị động theo tab/cổng đang chọn: Bản đồ GIS, Dashboard KPI, Bảng danh mục cây, Danh sách sự cố hoặc Bảng điều khiển kiểm toán Blockchain. |
| **4. Thanh điều hướng di động & Footer** | Bottom Nav (`lg:hidden` trong `Header.tsx`) & `<footer>` (`src/App.tsx`) | - **Mobile Bottom Bar (`< 1024px`):** Thanh điều hướng 5 nút bám đáy màn hình với nút **Quét QR** nổi bật ở chính giữa, tối ưu thao tác một tay cho Người dân và Kỹ thuật viên.<br>- **Footer:** Hiển thị bản quyền `UrbanTree © 2026`, địa chỉ Smart Contract EVM (`0x71C8...12C8`) và chuẩn băm (`SHA-256 Canonical v1`). |

> **Ghi chú về điều hướng kiểu Sidebar & Drawer:** Thay cho thanh Sidebar cố định chiếm chiều ngang trên bản đồ, hệ thống sử dụng **Top Pill Navigation** kết hợp **Right Slide-Over Drawer** (`RightSlideOverDrawer.tsx`, `TreeDetailModal.tsx`) và các **Modal chuyên sâu** (`StaffManagementModal.tsx`, `TreeFormModal.tsx`) trượt từ cạnh phải hoặc nổi giữa màn hình. Cách bố trí này giúp khu vực Bản đồ GIS và Bảng dữ liệu giữ được tối đa diện tích hiển thị trên cả màn hình rộng và máy tính bảng.

### 1.3. Trải nghiệm đa nền tảng (Multi-Platform Experience)

| Nhóm đối tượng | Nền tảng & Điểm truy cập | Tối ưu hóa trải nghiệm (UX) |
| :--- | :--- | :--- |
| **Ban Quản trị (`ADMIN`)** | - Web Desktop (`localhost:3000` tab Tổng quan / Tài sản cây / Sự cố)<br>- Cổng Điều phối nhanh (`localhost:5001/admin`) | - Giao diện màn hình rộng (`max-w-7xl`), hỗ trợ lưới 4–5 thẻ KPI, bảng dữ liệu nhiều cột có tìm kiếm – lọc đa tầng, thao tác hàng loạt (nhập Excel cây xanh/nhân sự, neo Blockchain hàng loạt) và xuất bản in báo cáo hành chính khổ **A4**. |
| **Kỹ thuật viên thực địa (`STAFF`)** | - Web Responsive / Mobile Browser (`StaffWorkstationView.tsx`, `WorkOrderCenterView.tsx`)<br>- PWA cài đặt trên điện thoại (`manifest.json`, `sw.js`) | - Chuyển đổi sang **Bottom Navigation Bar** trên màn hình `< 1024px` với nút **Quét QR** ở trung tâm.<br>- Tích hợp **Radar GPS** định vị cây gần nhất, nhập liệu nhanh 10 giây/cây, hỗ trợ ghi chú bằng giọng nói (*Micro*). |
| **Người dân (`CITIZEN`)** | - Web Mobile-first / PWA (`localhost:5001/citizen`)<br>- Cổng Cộng đồng trên Web SPA (`HomeLandingView.tsx`, `MapView.tsx`, `CitizenPortalView.tsx`)<br>- Dự án khung Mobile Flutter (`mobile/` cho Android/iOS) | - Thiết kế ưu tiên màn hình dọc (`max-w-md` trên `/citizen`), quét QR trên thân cây mở trực tiếp hồ sơ và form báo cáo sự cố **không cần đăng nhập**.<br>- Vé tiếp nhận cứu hộ dạng *Boarding Pass* có mã vạch và đồng hồ đếm ngược **SLA 60 phút** tạo cảm giác minh bạch, tin cậy. |
| **Kiểm toán viên (`VERIFIER`)** | - Cổng Kiểm toán độc lập (`localhost:5001/verifier`)<br>- Tab `KIỂM TOÁN` trên Web SPA (`BlockchainVerifyView.tsx`) | - Bố cục 2 khối rõ ràng: bảng tra cứu đối soát mã băm (A19) và sổ cái giao dịch On-chain (A18), hiển thị font đơn cách (`JetBrains Mono`) giúp đối chiếu chính xác từng ký tự `SHA-256` và `TxHash`. |

---

## 2. Sơ đồ luồng chuyển màn hình (Screen Flow Diagrams)

### 2.1. Sơ đồ điều hướng tổng thể theo phân quyền vai trò

Sơ đồ dưới đây mô tả luồng chuyển đổi giữa các màn hình chính trên Web SPA (`localhost:3000`) và các cổng dịch vụ trực tiếp (`localhost:5001`) dựa trên cơ chế phân quyền vai trò (`CITIZEN`, `STAFF`, `ADMIN`):

```mermaid
flowchart TD
    Start(["Truy cập UrbanTree"]) --> Gate{"Điểm truy cập"}
    Gate -->|"Quét QR / Mobile :5001"| P_Citizen["Cổng Người dân (/citizen - P01/P02)"]
    Gate -->|"Điều phối nhanh :5001"| P_Admin["Cổng Điều phối (/admin - A14)"]
    Gate -->|"Kiểm toán độc lập :5001"| P_Verifier["Cổng Kiểm toán (/verifier - A18/A19)"]
    Gate -->|"Web SPA :3000"| Home["Trang chủ Công cộng (HomeLandingView)"]

    P_Citizen -->|"Gửi báo cáo P02"| Ticket["Modal Vé Cứu Hộ SLA 60p (P03)"]
    Ticket -->|"Xem tiến độ"| P_Admin
    P_Citizen -->|"Đối soát toàn vẹn"| P_Verifier
    P_Admin -->|"Nghiệm thu On-chain"| ModalOnChain["Modal TxHash & Block"]
    ModalOnChain -->|"Sang đối soát"| P_Verifier

    Home -->|"Khám phá bản đồ"| Map["Bản đồ Số GIS (MapView)"]
    Home -->|"Phản ánh không cần ĐN"| Incidents["Sự cố & Tra cứu (IncidentsView)"]
    Home -->|"Quét mã QR"| QR["Modal Quét QR (QRScannerModal)"]
    Home -->|"Đăng nhập / Đổi vai trò"| Auth["LoginModal / Header Role Switcher"]

    Auth -->|"CITIZEN"| CitizenPortal["Hồ sơ Công dân Xanh (CitizenPortalView)"]
    Auth -->|"STAFF"| StaffWS["Bàn làm việc Thực địa (StaffWorkstationView)"]
    Auth -->|"ADMIN"| Dashboard["Dashboard Thống kê (DashboardView)"]

    StaffWS --> WorkOrders["Lệnh công tác (WorkOrderCenterView)"]
    StaffWS --> Map
    StaffWS --> Incidents

    Dashboard -->|"Drill-down / Menu"| Trees["Danh mục Cây xanh (TreeListView)"]
    Dashboard -->|"Thêm / Sửa cây"| TreeForm["Modal Hồ sơ Cây (TreeFormModal)"]
    Dashboard -->|"Nhân sự & Phân quyền"| StaffModal["Modal Nhân sự (StaffManagementModal)"]
    Dashboard --> WorkOrders
    Dashboard --> Incidents
    Dashboard -->|"Kiểm toán On-chain"| VerifySPA["Sổ cái & Xác minh (BlockchainVerifyView)"]
    Trees -->|"Mở chi tiết"| TreeDetail["Drawer Chi tiết Cây (TreeDetailModal)"]
    Trees -->|"Chuyển chế độ"| Map
```

### 2.2. Sơ đồ luồng nghiệp vụ khép kín: Phản ánh – Điều phối – Nghiệm thu – Kiểm toán

```mermaid
sequenceDiagram
    actor Dan as Người dân (/citizen)
    actor Admin as Ban Quản trị (/admin)
    participant API as Backend API & SQLite
    participant SC as Smart Contract (EVM)
    actor Audit as Kiểm toán viên (/verifier)

    Dan->>API: 1. Quét QR xem cây (GET /api/trees/:code)
    API-->>Dan: Trả hồ sơ P01 + Mã băm SHA-256
    Dan->>API: 2. Gửi phản ánh sự cố (POST /api/incidents)
    API-->>Dan: Cấp vé #INC-ID + Đếm ngược SLA 60 phút (P03)
    Admin->>API: 3. Xem danh sách sự cố A14 & bấm "Điều phối xe"
    API-->>Admin: Cập nhật trạng thái "Đang xử lý"
    Admin->>SC: 4. Bấm "Nghiệm thu On-chain" (POST /api/blockchain/anchor)
    SC-->>Admin: Trả về TxHash & BlockNumber (Modal A15)
    Audit->>SC: 5. Nhập Record ID / Bấm "Kiểm toán" (GET /api/blockchain/verify/:id)
    SC-->>Audit: Đối chiếu SHA-256 -> VERIFIED VALID / HASH MISMATCH
```

---

## 3. Mô tả chi tiết từng màn hình UI chính

### 3.1. Màn hình dành cho Người dân (`Citizen` – `localhost:5001/citizen` & phân hệ `CITIZEN`)

Màn hình Người dân được vận hành đồng bộ giữa **Cổng tra cứu nhanh QR (`http://localhost:5001/citizen`)** phục vụ thao tác tức thì tại gốc cây trên điện thoại, và **Phân hệ Công dân trên Web SPA** (`HomeLandingView`, `MapView`, `IncidentsView`, `CitizenPortalView`) phục vụ khám phá bản đồ, xem tin tức/thông tin sinh thái và theo dõi phản ánh.

#### Bảng thông số màn hình Người dân

| Thuộc tính | Chi tiết |
| :--- | :--- |
| **Tên màn hình** | 1. Cổng Hồ Sơ Cây Xanh Công Cộng (`localhost:5001/citizen` – `citizen.html`)<br>2. Trang Chủ Công Cộng, Bản Đồ Số GIS, Phản Ánh Sự Cố & Hồ Sơ Công Dân (`HomeLandingView.tsx`, `MapView.tsx`, `IncidentsView.tsx`, `CitizenPortalView.tsx`) |
| **Mục đích** | Cho phép người dân tra cứu thông tin minh bạch của từng cây xanh qua mã QR hoặc bản đồ số GIS, xem tin tức/hướng dẫn bảo vệ cây xanh đô thị, gửi phản ánh sự cố khẩn cấp không cần đăng nhập và theo dõi tiến độ cứu hộ. |
| **Đối tượng sử dụng** | Người dân, khách vãng lai, cộng tác viên xanh (vai trò `CITIZEN`). |

#### Ảnh chụp giao diện thực tế (Người dân)

![Giao diện Cổng Hồ Sơ Cây Xanh Công Cộng trên Mobile](./screens/portal_citizen.png)
*Hình 3.1a: `portal_citizen.png` — Giao diện Mobile-first cổng Người dân (`localhost:5001/citizen`) hiển thị thẻ hồ sơ cây `TREE-001`, mã băm bảo chứng On-chain và form phản ánh sự cố.*

![Giao diện Trang Chủ Công Cộng Web SPA](./screens/spa_home_citizen.png)
*Hình 3.1b: `spa_home_citizen.png` — Giao diện Trang chủ Công cộng (`HomeLandingView.tsx`) trên Web SPA với cụm nút khám phá bản đồ, báo sự cố nhanh, Radar GPS 3D và quy trình hướng dẫn.*

![Giao diện Hồ Sơ Công Dân Xanh](./screens/spa_citizen_portal.png)
*Hình 3.1c: `spa_citizen_portal.png` — Giao diện Hồ sơ Công dân Xanh (`CitizenPortalView.tsx`) hiển thị thẻ Smart Eco-Pass, điểm Eco-Karma, danh sách phản ánh đã gửi và huy hiệu cộng đồng.*

#### Các thành phần UI chính

- **1. Giao diện Cổng QR nhanh (`localhost:5001/citizen` — `citizen.html`):**
  - **Header cố định:** Logo cây xanh, tiêu đề *"Hồ Sơ Cây Xanh Đô Thị"*, trạng thái *"Định danh QR • Blockchain EVM"* và nút liên kết nhanh **`Cổng Xác Minh`** (`/verifier`).
  - **Thẻ Hồ sơ cây xanh (`#tree-card` - P01):** Hiển thị mã cây (`#tree-code`, ví dụ `TREE-001`), tên loài (`#tree-species`), huy hiệu sức khỏe (`#tree-status`), vị trí (`#tree-location`), lưới 2 cột thông số sinh thái (Năm trồng, Lượng hấp thụ CO₂ `~22 kg/năm`, Tọa độ GPS) và khối **Bảo Chứng Smart Contract** nền tối hiển thị badge `ON-CHAIN` cùng chuỗi băm `SHA-256` (`#tree-hash`).
  - **Cụm nút chuyển nhanh cây mẫu (`.tree-btn`):** 3 nút **`Cây 001`**, **`Cây 002`**, **`Cây 003`** để kiểm thử nhanh việc nạp dữ liệu động từ API `/api/trees/:code`.
  - **Form Phản ánh sự cố (`#incident-form` - P02):**
    - Input `Họ tên người phản ánh` (`#inc-name`), Input `Số điện thoại tiếp nhận cứu hộ` (`#inc-phone`).
    - Select `Mức độ nguy hiểm / khẩn cấp` (`#inc-severity`): *Trung bình*, *Cao*, *Khẩn cấp*.
    - Textarea `Mô tả hiện trạng thực tế` (`#inc-desc`).
    - Button gửi **`Gửi Báo Cáo Cứu Hộ Ngay`** (`#btn-submit-inc`).
  - **Modal Vé Tiếp Nhận Cứu Hộ (`#ticket-modal` - P03):** Thiết kế dạng *Boarding Pass* có vết khuyết 2 bên, hiển thị mã vé (`#INC-...`), đồng hồ đếm ngược **SLA 60 phút** (`#countdown-timer`), mã cây, thời gian, thông tin người báo, dải mã vạch mô phỏng và 2 nút **`Đóng`** / **`Xem Admin`** (`/admin`).

- **2. Giao diện Bản đồ tìm kiếm cây xanh (`MapView.tsx` trên Web SPA):**
  - **Thanh công cụ & Bộ lọc GIS 3 hàng:**
    - Nút **`Vị trí của tôi`** (định vị GPS thiết bị) và **Ô tìm kiếm nhanh** (`Tìm số nhà, vị trí...`).
    - Bộ lọc phân tầng dạng pill: Dropdown `Tỉnh / Thành phố`, `Quận / Khu vực`, `Tất cả tuyến`, `Địa điểm nổi tiếng` (tự động bay bản đồ tới landmark được chọn).
    - Các checkbox bật/tắt lớp dữ liệu GIS (cây xanh, sự cố, vùng bảo vệ rễ RPZ).
  - **Khung Bản đồ tương tác Leaflet:** Hiển thị các điểm đánh dấu (marker) cây xanh phân màu theo sức khỏe; khi chọn một cây sẽ mở bảng thông tin chi tiết bên cạnh kèm nút mở hồ sơ công khai hoặc báo cáo sự cố.

- **3. Giao diện Trang chủ, Tin tức/Thông tin vận hành & Phản ánh (`HomeLandingView.tsx`, `IncidentsView.tsx`, `CitizenPortalView.tsx`):**
  - **Trang chủ (`HomeLandingView.tsx`):** Khối Hero với nút **`Khám Phá Bản Đồ`**, **`Phản Ánh Sự Cố Cây`**, **`Quét Mã QR`**; khối Radar GPS trực tiếp 3D (`PerspectiveTiltShowcase` + `TreeGrowthShowcase`); khối thông tin đơn vị vận hành, **Đường dây nóng 24/7 (`0292.3838.114`)**, trụ sở điều hành, 3 thẻ định hướng sinh thái, quy trình 4 bước hoạt động của hệ thống và mục Hỏi đáp / Tin tức hướng dẫn (FAQ). Ngoài ra, **Trung tâm Thông báo (`NotificationsView.tsx`)** hiển thị các bản tin cảnh báo mùa mưa bão và cập nhật tiến độ xử lý.
  - **Phân hệ Phản ánh & Tra cứu (`IncidentsView.tsx`):** Chia 2 sub-tab cho người dân: **`Gửi Phản ánh Sự cố`** (chọn nhanh cây qua mã/tên, nhập mô tả, vị trí, mức độ, họ tên, SĐT) và **`Tra cứu tiến độ`** (nhập mã vé `INC-XXXXX` để kiểm tra trạng thái xử lý và xác nhận hài lòng).
  - **Hồ sơ Công dân Xanh (`CitizenPortalView.tsx`):** Thẻ Smart Eco-Pass, chỉ số Eco-Karma, danh sách phản ánh đã gửi (tìm theo `INC-`, tên đường) và bảng thành tích các huy hiệu cộng đồng (*Mầm Xanh Tiên Phong*, *Vệ Binh Rừng Phố*, *Đại Sứ Môi Trường Tây Đô*, *Bàn Tay Xanh Nghĩa Tình*, *Mắt Thần Mùa Mưa Bão*).

#### Quy trình tương tác của Người dân

1. **Tra cứu cây & gửi phản ánh tại chỗ (qua QR):** Người dân quét mã QR gắn trên thân cây (hoặc truy cập `localhost:5001/citizen`) $\rightarrow$ Hệ thống tải hồ sơ cây từ `/api/trees/:code` và hiển thị mã băm bảo chứng On-chain $\rightarrow$ Người dân điền form sự cố (họ tên, SĐT, mức độ, mô tả) và bấm **`Gửi Báo Cáo Cứu Hộ Ngay`** $\rightarrow$ Hệ thống gọi `POST /api/incidents`, sinh mã vé `#INC-...` và bật Modal Vé cứu hộ kèm đồng hồ đếm ngược 60 phút.
2. **Tìm kiếm cây trên bản đồ & xem tin tức:** Tại Web SPA, người dân vào tab **`TRANG CHỦ`** để xem thông tin hệ sinh thái, tin cảnh báo mùa bão (`NotificationsView`) và hotline; chuyển sang **`BẢN ĐỒ SỐ`** để chọn Quận/Tuyến phố hoặc gõ số nhà tìm cây; bấm vào cây trên bản đồ để xem lý lịch công khai (`PublicTreeModal`) hoặc chuyển thẳng sang form báo sự cố.
3. **Tra cứu lại phản ánh:** Người dân vào tab **`PHẢN ÁNH SỰ CỐ` $\rightarrow$ `Tra cứu tiến độ`**, nhập mã `INC-XXXXX` để theo dõi trạng thái xử lý từ Ban Quản trị.

---

### 3.2. Màn hình dành cho Ban Quản trị (`Admin` – `localhost:5001/admin` & phân hệ `ADMIN`)

Màn hình Ban Quản trị kết hợp giữa **Trung tâm Điều phối Sự cố & Cứu hộ nhanh (`http://localhost:5001/admin`)** và **Hệ thống Quản trị Tổng thể trên Web SPA** (`DashboardView`, `TreeListView`, `TreeFormModal`, `StaffManagementModal`, `IncidentsView`, `WorkOrderCenterView`, `MapView`).

#### Bảng thông số màn hình Ban Quản trị

| Thuộc tính | Chi tiết |
| :--- | :--- |
| **Tên màn hình** | 1. Trung Tâm Điều Phối Sự Cố & Cứu Hộ A14/A15 (`localhost:5001/admin` – `admin.html`)<br>2. Dashboard Thống Kê Vĩ Mô (`DashboardView.tsx`)<br>3. Quản Lý Danh Mục Cây Xanh & Bản Đồ GIS (`TreeListView.tsx`, `TreeFormModal.tsx`, `TreeDetailModal.tsx`, `MapView.tsx`)<br>4. Quản Lý Nhân Sự & Phân Quyền (`StaffManagementModal.tsx`)<br>5. Xử Lý Phản Ánh & Lệnh Công Tác (`IncidentsView.tsx`, `WorkOrderCenterView.tsx`, `StaffWorkstationView.tsx`) |
| **Mục đích** | Cung cấp công cụ giám sát toàn diện số lượng và sức khỏe cây xanh đô thị, thực hiện nghiệp vụ CRUD danh mục cây, quản trị đội ngũ nhân sự/KTV theo địa bàn và tiếp nhận – điều phối – nghiệm thu On-chain các phản ánh từ người dân. |
| **Đối tượng sử dụng** | Ban Quản trị / Lãnh đạo Sở Xây Dựng / Điều phối viên trung tâm (vai trò `ADMIN`; một số thao tác hiện trường được phân quyền cho `STAFF`). |

#### Ảnh chụp giao diện thực tế (Ban Quản trị & Kỹ thuật viên)

![Giao diện Trung Tâm Điều Phối Cây Xanh cổng Admin 5001](./screens/portal_admin.png)
*Hình 3.2a: `portal_admin.png` — Giao diện cổng Điều phối Sự cố & Cứu hộ (`localhost:5001/admin`) với 4 thẻ thống kê và bảng danh sách sự cố A14.*

![Giao diện Dashboard Thống Kê Admin trên Web SPA](./screens/spa_admin_dashboard.png)
*Hình 3.2b: `spa_admin_dashboard.png` — Giao diện Dashboard Vĩ mô (`DashboardView.tsx`) với banner `GlowingSprout`, 5 thẻ KPI drill-down, biểu đồ `HealthStatusCard` và danh sách sự cố gần nhất.*

![Giao diện Quản Lý Danh Mục Cây Xanh](./screens/spa_admin_trees.png)
*Hình 3.2c: `spa_admin_trees.png` — Giao diện Quản lý Danh mục Cây xanh (`TreeListView.tsx`) với bộ lọc đa cấp, nút `Radar GPS Cây Gần Nhất`, chuyển chế độ hiển thị và nút `+ Thêm cây`.*

![Giao diện Bản Đồ Số GIS Leaflet](./screens/spa_map_gis.png)
*Hình 3.2d: `spa_map_gis.png` — Giao diện Bản đồ Số Cây Xanh & Không Gian GIS (`MapView.tsx`) với bộ lọc Tỉnh/Quận/Tuyến phố, lớp hiển thị cây xanh/sự cố/vùng rễ RPZ và nút `Ghim thêm cây`.*

![Giao diện Quản Lý Nhân Sự và Phân Quyền](./screens/spa_staff_management.png)
*Hình 3.2e: `spa_staff_management.png` — Modal Quản lý Nhân sự & Phân quyền KTV (`StaffManagementModal.tsx`) hiển thị KPI ca trực, bộ lọc tổ đội, danh sách tài khoản và nút `+ Thêm Nhân Viên Mới`.*

![Giao diện Xử Lý Sự Cố và Phản Ánh](./screens/spa_incidents.png)
*Hình 3.2f: `spa_incidents.png` — Giao diện Quản lý Tiếp nhận & Điều phối Sự cố (`IncidentsView.tsx`) hiển thị danh sách ticket cảnh báo SLA và khu vực điều phối Kỹ thuật viên.*

![Giao diện Bàn Làm Việc Thực Địa Kỹ Thuật Viên](./screens/spa_staff_workstation.png)
*Hình 3.2g: `spa_staff_workstation.png` — Giao diện Bàn làm việc thực địa dành cho Kỹ thuật viên (`StaffWorkstationView.tsx`) khi đăng nhập bằng vai trò `STAFF`.*

#### Các thành phần UI chính

- **1. Giao diện Trung tâm Điều phối nhanh (`localhost:5001/admin` — `admin.html`):**
  - **Navbar Header:** Tiêu đề *"Trung Tâm Điều Phối Cây Xanh (A14)"*, badge `DISPATCH LIVE`, nút chuyển nhanh sang **`Cổng Người Dân (P01)`** (`/citizen`) và **`Cổng Đối Soát (A19)`** (`/verifier`).
  - **4 Thẻ KPI Glassmorphism:** `Tổng số phản ánh` (`#stat-total`), `Chờ xử lý` (`#stat-pending`), `Đang điều phối` (`#stat-processing`), `Nghiệm thu On-chain` (`#stat-completed`).
  - **Bảng `Danh Sách Sự Cố Cần Điều Phối Hiện Trường (A14)`:** Gồm 7 cột (`Mã Vé`, `Mã Cây`, `Người Báo`, `Mô Tả Hiện Trạng`, `Mức Độ`, `Trạng Thái`, `Thao Tác Admin`) kèm nút **`Làm mới danh sách`**. Tùy trạng thái dòng sự cố sẽ hiển thị nút **`Điều phối xe`**, **`Nghiệm thu On-chain`** hoặc **`Xem TxHash`**.
  - **Modal Nghiệm thu & Bảo chứng Blockchain (`#modal-onchain`):** Trình bày tiến trình 4 bước (1. Chuẩn hóa Canonical JSON `INCIDENT_REPORT`, 2. Tính SHA-256, 3. Ký số ví Quản trị viên, 4. Xác nhận Block `#`), khung hiển thị `Transaction Hash` kèm nút sao chép và liên kết **`Sang Cổng Đối Soát (A19)`**.

- **2. Dashboard Thống kê (`DashboardView.tsx`):**
  - **Banner Header loang màu sinh thái:** Tích hợp biểu tượng mầm cây phát sáng `GlowingSprout`, tiêu đề *"Hệ thống Giám sát & Quản lý Cây xanh"* và cụm nút thao tác nhanh: **`Thêm cây mới`**, **`Ghi chăm sóc`**, nút xuất **`Bản In Báo Cáo Sở Xây Dựng TP. Cần Thơ`**, và nút mở **`Quản lý nhân sự hiện trường`**.
  - **Khối 5 KPI Drill-down:** `Tổng cây xanh`, `Tỷ lệ xanh tốt`, `Cây cần chăm sóc`, `Sự cố đang xử lý`, `Bản ghi Blockchain` — khi bấm vào từng thẻ sẽ điều hướng thẳng đến danh sách cây hoặc sự cố đã lọc tương ứng.
  - **Biểu đồ `HealthStatusCard` & Danh sách Sự cố mới nhất:** Biểu đồ thanh tiến trình động tính bằng `filter`/`reduce` từ dữ liệu thực tế cho 4 nhóm (*Tốt*, *Bình thường*, *Kém*, *Nguy cấp*) kèm nút `Chi tiết` và `Xem trên bản đồ`; bên cạnh là các sự cố gần nhất với nút **`Xử lý`** nhanh.

- **3. Quản lý Danh mục Cây xanh — Thêm / Sửa / Xóa (`TreeListView.tsx`, `TreeFormModal.tsx`, `TreeDetailModal.tsx`, `MapView.tsx`):**
  - **Thanh công cụ `TreeListView.tsx`:** Nút **`Radar GPS Cây Gần Nhất`**, bộ chuyển 3 chế độ hiển thị (**`Tuyến Phố`**, **`Lưới ô`**, **`Bảng dữ liệu`**), nút **`Thêm cây`**, ô tìm kiếm theo mã tuyến `[HB-01]`/số nhà/tên cây và bộ lọc Tỉnh/Khu vực/Tuyến phố/Sức khỏe/Lâm sinh.
  - **Modal Thêm / Sửa Cây (`TreeFormModal.tsx`):** Có 2 tab khi thêm mới: **`Thêm Đơn Lẻ & Khớp GPS Thực Địa`** (tích hợp nút `Lấy vị trí GPS của tôi` tự gợi ý mã tiếp theo trên tuyến) và **`Nhập Hàng Loạt Từ Tuyến Phố / Excel (Bulk Import)`**. Khi chỉnh sửa (`selectedTreeForEdit`), form điền sẵn thông số cây và cập nhật lại hash khi lưu.
  - **Drawer Chi tiết & Xóa/Giải tỏa (`TreeDetailModal.tsx` & `MapView.tsx`):** Gồm 5 tab (`Thông tin thực địa`, `Biển số nhôm`, `Nhật ký chăm sóc`, `Sự cố`, `Xác minh Blockchain`), nút chỉnh sửa, xuất mã QR (`TreeQrModal`), và thao tác **`Giải tỏa / Xóa hồ sơ cây này`** (mở modal xác nhận xóa/giải tỏa và giữ lại lịch sử chứng thực).

- **4. Quản lý Nhân sự (`StaffManagementModal.tsx`):**
  - **Header & 4 thẻ KPI nhanh:** Số ca trực `Kỹ thuật viên`, `Đang hiện trường`, `Quản trị viên`, `Cư dân & CTV`.
  - **2 Sub-tab:** **`Danh Sách & Điều Hành`** và **`Nhập File Excel / CSV`**, cùng nút **`+ Thêm Nhân Viên Mới`**.
  - **Bộ lọc & Thao tác trên từng nhân sự:** Tìm theo Tên, Username, Mã KTV (`KTV-CT-012`), SĐT, Chức vụ; lọc theo vai trò/tỉnh/quận/tổ đội/trạng thái; các modal con để **Thêm/Sửa hồ sơ**, **Điều động phòng ban/tuyến nhiệm vụ** và **Cấp/Thu hồi 5 quyền nghiệp vụ chi tiết**.

- **5. Xử lý Phản ánh từ Người dân (`IncidentsView.tsx` tab `admin` & `WorkOrderCenterView.tsx`):**
  - Danh sách phản ánh có ô tìm kiếm (`Tìm mã sự cố (INC-84920), mô tả, địa chỉ...`), bộ lọc trạng thái (`Mới tiếp nhận`, `Đang xử lý`, `Đã xử lý`), cảnh báo vi phạm SLA, form cập nhật hướng dẫn điều động xe thang / cắt tỉa, đính kèm mô tả nghiệm thu, và liên kết với **Trung tâm Điều hành & Lệnh công tác (`WorkOrderCenterView.tsx`)** để giao đội cơ động xử lý theo tuyến đường.

#### Quy trình tương tác của Ban Quản trị

1. **Giám sát & lập báo cáo:** Admin đăng nhập vào tab **`TỔNG QUAN`** (`DashboardView`) để xem tỷ lệ cây khỏe/nguy cấp, bấm vào KPI bất kỳ để truy vết danh sách cây hoặc sự cố, hoặc bấm biểu tượng tài liệu để in báo cáo A4 trình Sở Xây Dựng.
2. **Thêm / Sửa / Xóa cây xanh:** Vào **`TÀI SẢN CÂY`** $\rightarrow$ bấm **`Thêm cây`** để nhập đơn lẻ (khớp GPS) hoặc nhập hàng loạt từ Excel $\rightarrow$ hệ thống tự băm SHA-256 và neo lên Smart Contract; chọn cây trong danh sách hoặc bản đồ để sửa thông số (`TreeFormModal`) hoặc giải tỏa/xóa (`Xác nhận Giải tỏa / Xóa Cây`).
3. **Điều hành nhân sự:** Mở **`Quản lý Nhân sự`** từ Dropdown Profile hoặc Dashboard $\rightarrow$ thêm mới/import nhân sự, điều động tổ đội theo quận/tuyến phố và cấu hình bộ 5 quyền cho từng Kỹ thuật viên.
4. **Tiếp nhận & nghiệm thu sự cố On-chain:** Tại `localhost:5001/admin` hoặc tab **`SỰ CỐ`**, Admin xem các ticket mới $\rightarrow$ bấm **`Điều phối xe`** (`PATCH /api/incidents/:id/status` sang *Đang xử lý*) $\rightarrow$ sau khi đội cơ động xử lý xong, bấm **`Nghiệm thu On-chain`** để cập nhật *Đã giải quyết*, gửi giao dịch `POST /api/blockchain/anchor` và nhận `TxHash` + số Block xác nhận.

---

### 3.3. Màn hình dành cho Kiểm toán viên / Kiểm tra (`Verifier` – `localhost:5001/verifier` & `BlockchainVerifyView.tsx`)

Màn hình Kiểm toán viên phục vụ đối soát độc lập tính bất biến của dữ liệu giữa cơ sở dữ liệu Off-chain (SQLite / Local Store) và Smart Contract On-chain (`UrbanTreeRegistry.sol`), gồm **Cổng Kiểm toán độc lập (`http://localhost:5001/verifier`)** và **Phân hệ Kiểm toán nâng cao trên Web SPA (`BlockchainVerifyView.tsx`)**.

#### Bảng thông số màn hình Kiểm toán viên / Kiểm tra

| Thuộc tính | Chi tiết |
| :--- | :--- |
| **Tên màn hình** | 1. Cổng Kiểm Toán Blockchain A18/A19 (`localhost:5001/verifier` – `verifier.html`)<br>2. Sổ Cái Hoạt Động & Xác Minh Tính Toàn Vẹn Blockchain (`BlockchainVerifyView.tsx`) |
| **Mục đích** | Kiểm duyệt thông tin, tính lại dấu vân tay SHA-256 Canonical từ dữ liệu hiện tại, đối chiếu với chữ ký/mã băm lưu trên Smart Contract EVM để xác nhận dữ liệu cây xanh/chăm sóc/sự cố nguyên vẹn 100% (*Verified Valid*) hoặc phát hiện hành vi sửa đổi trái phép (*Hash Mismatch*). |
| **Đối tượng sử dụng** | Kiểm toán viên nội bộ, Thanh tra Sở Xây Dựng, Giám khảo / Người kiểm tra độc lập (truy cập trực tiếp cổng `/verifier` hoặc qua vai trò `ADMIN` trên tab `KIỂM TOÁN`). |

#### Ảnh chụp giao diện thực tế (Kiểm toán viên / Kiểm tra)

![Giao diện Cổng Kiểm Toán Blockchain độc lập](./screens/portal_verifier.png)
*Hình 3.3a: `portal_verifier.png` — Giao diện cổng Kiểm toán độc lập (`localhost:5001/verifier`) gồm khối Kiểm toán đối soát mã băm A19 và Sổ cái Blockchain Activity Explorer A18.*

![Giao diện Sổ Cái và Xác Minh Blockchain trên Web SPA](./screens/spa_blockchain_verifier.png)
*Hình 3.3b: `spa_blockchain_verifier.png` — Giao diện Sổ cái & Xác minh Blockchain (`BlockchainVerifyView.tsx`) hiển thị tỷ lệ bao phủ neo, kết quả đối soát phát hiện sai lệch (`MISMATCH`), khối Tamper Lab và bảng A18 phân trang.*

#### Các thành phần UI chính

- **1. Giao diện Cổng Kiểm toán độc lập (`localhost:5001/verifier` — `verifier.html`):**
  - **Header trạng thái Node EVM:** Hiển thị badge kết nối tới mạng Hardhat (`#network-status`: `Block #N • Smart Contract Ready` khi Node chạy hoặc `Node: Chưa kết nối` khi Node tắt) kèm nút chuyển nhanh sang **`Admin`** và **`Citizen`**.
  - **Phân hệ A19 — Kiểm Toán Đối Soát Mã Băm (`Zero Mismatch Verifier`):**
    - Input `Mã bản ghi (Record ID)` (`#verify-record-id`, mặc định `TREE-001`, hỗ trợ `INC-...`).
    - Input `Mã băm hiện thời cần đối soát` (`#verify-current-hash`, có thể bỏ trống để hệ thống tự truy xuất).
    - Button **`Thực Hiện Xác Minh On-chain`** (`#btn-run-verify`).
    - Khối quét laser động (`#scanner-box` với `.scanner-beam`) và Khối kết quả kiểm toán (`#verify-result`):
      - **Trạng thái Hợp lệ (Xanh lá):** `BẢN GHI NGUYÊN VẸN 100% (VERIFIED VALID)` hiển thị song song `Mã băm lưu trữ trên Blockchain`, `Mã băm đối soát gửi vào`, `Thời điểm ký gửi` và `Ví người ký`.
      - **Trạng thái Sai lệch (Đỏ):** `CẢNH BÁO: DỮ LIỆU ĐÃ BỊ SỬA ĐỔI (HASH MISMATCH)` kèm giải thích sai lệch dấu vân tay.
  - **Phân hệ A18 — Blockchain Activity Explorer:**
    - Nút **`Làm mới sổ cái`** và bảng 6 cột (`Mã Bản Ghi`, `Phân Loại`, `Mã Băm SHA-256 (On-chain)`, `Thời Điểm Ghi`, `Ví Ký Số (Recorder)`, `Thao Tác`).
    - Mỗi dòng có nút **`Kiểm toán`** để tự động điền `Record ID` + `DataHash` lên khu vực A19 và chạy đối soát ngay.

- **2. Giao diện Kiểm toán nâng cao (`BlockchainVerifyView.tsx` trên Web SPA):**
  - **Bảng điều khiển trạng thái Node & Độ phủ neo (Coverage Metrics):** Hiển thị Chain ID `31337 (Local Hardhat)`, địa chỉ Contract, Block mới nhất, nút mô phỏng ngắt/bật kết nối Node EVM, tỷ lệ % cây xanh/nhật ký chăm sóc/sự cố đã neo, cùng các nút tác vụ hàng loạt: **`Neo hàng loạt (N cây)`**, **`Neo N nhật ký chăm sóc`** và **`Kiểm toán toàn bộ (N cây)`** (xuất báo cáo tổng số đã quét, số hợp lệ và danh sách mã cây sai lệch nếu có).
  - **Công cụ Kiểm tra Tính toàn vẹn (A19 Live Verifier):** Bộ lọc `Tất cả` / `Chưa neo` / `Đã neo`, dropdown chọn `Loại bản ghi` (`TREE_PROFILE`, `CARE_RECORD`, `INCIDENT_REPORT`, `INCIDENT_RESOLUTION`) và component tìm kiếm cây `TreeSearchSelect`, hiển thị chi tiết từng trường bị thay đổi nếu phát hiện `MISMATCH`.
  - **Khối Tamper Lab (Giả lập kiểm thử gian lận):** Nút thao tác sửa trộm trường `healthStatus` của cây trong cơ sở dữ liệu Off-chain mà không ghi giao dịch Blockchain để kiểm toán viên kiểm chứng khả năng phát hiện `MISMATCH` của hệ thống.
  - **Sổ cái Hoạt động Blockchain (A18):** Tích hợp ô tìm kiếm (`Tìm mã ID, TX Hash, Block...`), bộ lọc loại bản ghi và phân trang 20 bản ghi/trang để đảm bảo mượt mà khi sổ cái có hơn 4.800 bản ghi.

#### Quy trình tương tác của Kiểm toán viên

1. **Kiểm tra tình trạng Node & Sổ cái:** Mở `http://localhost:5001/verifier` (hoặc tab **`KIỂM TOÁN`**) $\rightarrow$ xác nhận badge hiển thị kết nối Node EVM và Block mới nhất $\rightarrow$ xem danh sách các giao dịch đã neo tại bảng A18.
2. **Đối soát một bản ghi cụ thể:** Nhập `Mã bản ghi` (ví dụ `TREE-001`) hoặc bấm nút **`Kiểm toán`** trực tiếp trên một dòng trong bảng A18 $\rightarrow$ bấm **`Thực Hiện Xác Minh On-chain`** (hoặc **`Kiểm tra tính toàn vẹn`** trên SPA) $\rightarrow$ quan sát hiệu ứng quét laser và đọc kết quả đối chiếu giữa `storedHash` (On-chain) và `currentHash` (Off-chain).
3. **Kiểm toán toàn bộ & lập báo cáo sai lệch (trên SPA):** Bấm **`Kiểm toán toàn bộ`** để hệ thống quét toàn bộ cây xanh trong CSDL, đối chiếu hàng loạt với Smart Contract và xuất khung báo cáo gồm 3 chỉ số (`Tổng đã quét`, `Hợp lệ`, `Sai lệch`) phục vụ xác nhận dữ liệu và báo cáo thanh tra.

---

### 3.4. Màn hình Đăng nhập / Phân quyền (`LoginModal.tsx`, `Header.tsx` & `permissionUtils.ts`)

Màn hình Đăng nhập và cơ chế Phân quyền kiểm soát toàn bộ quyền truy cập vào các không gian làm việc và thao tác nghiệp vụ nhạy cảm trong hệ thống.

#### Bảng thông số màn hình Đăng nhập / Phân quyền

| Thuộc tính | Chi tiết |
| :--- | :--- |
| **Tên màn hình** | Modal Đăng Nhập & Xác Thực Đa Vai Trò (`LoginModal.tsx`) kết hợp Bộ chuyển/Phân quyền RBAC (`Header.tsx`, `StaffManagementModal.tsx`, `permissionUtils.ts`) |
| **Mục đích** | Xác thực danh tính người dùng theo 2 luồng tách biệt (Người dân cộng đồng và Cán bộ công vụ), hỗ trợ khôi phục mật khẩu/xác thực OTP và thực thi kiểm soát phân quyền theo vai trò (`ROLE`) kết hợp quyền chi tiết (`PermissionKey`). |
| **Đối tượng sử dụng** | Tất cả tác nhân khi cần truy cập khu vực cá nhân hoặc khu vực quản trị/tác nghiệp (`CITIZEN`, `STAFF`, `ADMIN`). |

#### Ảnh chụp giao diện thực tế (Chuyển đổi vai trò & Phân quyền)

![Menu chuyển đổi vai trò và phân quyền trên Header](./screens/spa_role_dropdown.png)
*Hình 3.4: `spa_role_dropdown.png` — Menu Hồ sơ & Đổi nhanh vai trò trên `Header.tsx` hỗ trợ chuyển đổi ngữ cảnh giữa Quản trị viên (`ADMIN`), Kỹ thuật viên (`STAFF`) và Công dân (`CITIZEN`).*

#### Các thành phần UI chính

- **Khung Modal Đăng nhập (`LoginModal.tsx`):**
  - **Header Modal:** Huy hiệu *"Cổng Đô Thị Thông Minh Cần Thơ"*, tiêu đề động theo trạng thái (`Tài Khoản Công Dân Sinh Thái`, `Đăng Nhập Cán Bộ Quản Trị`, `Xác Thực Mã OTP 6 Số`, `Khôi Phục Mật Khẩu`) và nút đóng (`X`).
  - **Thanh chuyển 2 Tab đăng nhập:** **`Người Dân / Cộng Đồng`** (`citizen`) và **`Cán Bộ / Kỹ Thuật`** (`officer`).
  - **Nội dung Tab `Người Dân / Cộng Đồng`:**
    - Nút đăng nhập nhanh qua **Google**.
    - Form đăng nhập/đăng ký bằng SĐT/Email kèm luồng xác thực **mã OTP 6 số** (`viewMode === 'otp_verify'`).
    - Nút **`Vào nhanh tài khoản mẫu (Nguyễn Văn An)`** phục vụ kiểm thử trải nghiệm công dân.
  - **Nội dung Tab `Cán Bộ / Kỹ Thuật`:**
    - Khối **`Chọn nhanh tài khoản công vụ`** gồm 2 thẻ chọn 1-chạm: **`ADMIN` (Đặng Thế Thuận — Quản trị viên hệ thống)** và **`STAFF` (Trần Quang Lâm — Kỹ thuật viên thực địa)**.
    - Form đăng nhập mật khẩu công vụ gồm: Input `Tên đăng nhập (Username)` (`placeholder="admin hoặc staff_lam"`), Input `Mật khẩu công vụ` (có nút ẩn/hiện mật khẩu `Eye`/`EyeOff`), liên kết **`Quên mật khẩu?`** và nút **`Xác nhận Đăng nhập Cán Bộ`**.
- **Dropdown chuyển vai trò nhanh trên Header (`Header.tsx`):**
  - Hiển thị tên, email và badge vai trò hiện tại (`ADMIN`, `STAFF`, `CITIZEN`), cho phép chuyển đổi nhanh vai trò trong chế độ demo hoặc truy cập **`Sổ cái Blockchain`**, **`Quản lý Nhân sự`** (`ADMIN`) và **`Khôi phục dữ liệu gốc`**.

#### Ma trận phân quyền hệ thống (`src/utils/permissionUtils.ts` & `Header.tsx`)

| Vai trò (`Role`) | Không gian làm việc được phép truy cập | Bộ quyền chi tiết (`PermissionKey`) |
| :--- | :--- | :--- |
| **`CITIZEN`**<br>*(Người dân / Công cộng)* | `TRANG CHỦ`, `BẢN ĐỒ SỐ`, `PHẢN ÁNH SỰ CỐ`, `HỒ SƠ CỦA TÔI`, Thông báo, Quét QR công cộng, Cổng `/citizen` | Không sở hữu các quyền vận hành nội bộ; được phép xem lý lịch cây công khai, gửi phản ánh sự cố không cần đăng nhập và tra cứu ticket. |
| **`STAFF`**<br>*(Kỹ thuật viên thực địa)* | `BÀN LÀM VIỆC`, `LỆNH CÔNG TÁC`, `BẢN ĐỒ`, `SỰ CỐ`, Thông báo, Quét QR quản trị thực địa | Mặc định có **`CARE_WRITE`** (Ghi nhật ký chăm sóc/cắt tỉa & lưu hash) và **`INCIDENT_RESOLVE`** (Tiếp nhận/nghiệm thu sự cố); các quyền nâng cao khác do Admin cấp trong `StaffManagementModal`. |
| **`ADMIN`**<br>*(Quản trị viên / Kiểm toán viên)* | Toàn bộ phân hệ: `TỔNG QUAN`, `TÀI SẢN CÂY` (`BẢNG` / `BẢN ĐỒ`), `ĐIỀU HÀNH & XE`, `SỰ CỐ`, `KIỂM TOÁN`, Quản lý nhân sự, Cổng `/admin` & `/verifier` | Mặc định sở hữu toàn bộ 5 quyền: **`CARE_WRITE`**, **`INCIDENT_RESOLVE`**, **`TREE_FELL_APPROVE`** (Phê duyệt đốn hạ cây Loại 3), **`EXPORT_REPORT`** (Xuất báo cáo A4 Sở Xây Dựng), **`STAFF_MANAGE`** (Quản trị nhân sự & phân quyền). |

#### Quy trình tương tác Đăng nhập & Phân quyền

1. **Mở luồng đăng nhập / chọn vai trò:** Người dùng mở `LoginModal` (khi truy cập khu vực yêu cầu xác thực) hoặc chọn vai trò trực tiếp trên Profile Dropdown của `Header.tsx`.
2. **Xác thực theo đối tượng:**
   - *Người dân:* Chọn đăng nhập SĐT/Email và nhập mã OTP 6 số (hoặc chọn tài khoản mẫu) $\rightarrow$ hệ thống điều hướng vào tab `citizen_portal` (*Hồ sơ của tôi*).
   - *Cán bộ / Quản trị viên:* Nhập Username/Password công vụ (hoặc chọn nhanh thẻ `ADMIN`/`STAFF` khi demo) $\rightarrow$ bấm **`Xác nhận Đăng nhập Cán Bộ`**.
3. **Điều hướng & kiểm tra quyền tự động:** Sau khi đăng nhập thành công (`handleLoginSuccess` trong `src/App.tsx`), hệ thống tự động đưa `ADMIN` về **`DashboardView`**, đưa `STAFF` về **`StaffWorkstationView`**, đưa `CITIZEN` về **`HomeLandingView` / `CitizenPortalView`** và cập nhật thanh điều hướng `Header` theo đúng vai trò. Khi người dùng thực hiện tác vụ bị giới hạn (ví dụ nhân viên chưa được cấp `STAFF_MANAGE` hoặc `TREE_FELL_APPROVE`), hàm `assertPermission()` chặn thao tác và hiển thị thông báo `403 FORBIDDEN` nêu rõ tên quyền còn thiếu để liên hệ Quản trị viên.

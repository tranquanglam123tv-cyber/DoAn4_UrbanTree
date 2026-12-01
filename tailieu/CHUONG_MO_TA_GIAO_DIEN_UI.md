# CHƯƠNG 6. MÔ TẢ CHI TIẾT GIAO DIỆN NGƯỜI DÙNG (UI)

> **Dự án:** UrbanTree — Hệ thống Quản lý Cây xanh Đô thị tích hợp QR Code & Blockchain (`DoAn4_UrbanTree`)  
> **Bộ ảnh chụp đính kèm:** 36 hình ảnh (2 sơ đồ kiến trúc/luồng chuyển màn hình + 34 ảnh chụp thực tế toàn bộ cổng truy cập, màn hình chính, sub-tab, modal nghiệp vụ, drawer chi tiết và giao diện di động trong `tailieu/screens/`).

---

## 6.1. Tổng quan giao diện chung (Overview)

### 6.1.1. Phong cách thiết kế (Design System & Visual Language)

Giao diện của hệ thống **UrbanTree** được xây dựng theo phong cách **hiện đại, trực quan và lấy dữ liệu không gian – bản đồ làm trung tâm** (*Map & Data-Driven UI*), kết hợp giữa tính nghiêm túc của cổng điều hành đô thị thông minh và sự thân thiện của hệ sinh thái xanh:

- **Hệ màu sinh thái nhất quán (Eco-Palette):**
  - **Chế độ Sáng (Light Mode):** Sử dụng tông xanh rừng làm màu nhận diện chủ đạo (`#174B36` *Forest*, `#347A50` *Leaf*, `#4C956C` *Mint*) kết hợp nền sáng dịu mắt (`#F8FAF9`, `#F6F5EC` *Canvas*) và màu nhấn vàng kem (`#F3E8B2` *Van Gogh*) cho nhãn hệ thống.
  - **Chế độ Tối (Dark Mode):** Hỗ trợ chuyển đổi trực tiếp trên thanh tiêu đề (`Header.tsx`) với nền tối sâu (`#070e0a`, `#0c1812`) và chữ nhấn xanh ngọc (`#00FF9D` / `emerald-400`), giúp kỹ thuật viên thực địa quan sát tốt vào ban đêm hoặc ngoài trời nắng gắt.
  - **Mã màu trạng thái nghiệp vụ:** Xanh ngọc (`GOOD` / Hợp lệ On-chain), Xám xanh (`FAIR` / Bình thường), Vàng hổ phách (`POOR` / Chờ xử lý / Mùa bão), Đỏ hoa hồng (`CRITICAL` / Sự cố khẩn cấp / Phát hiện sai lệch Hash Mismatch).
- **Phong cách thẻ Bento & Glassmorphism:** Các khối KPI, bảng điều phối và thẻ thông tin sử dụng hiệu ứng kính mờ (`backdrop-blur`), bo góc lớn (`rounded-2xl`, `rounded-3xl`), viền mảnh (`border-slate-200`, `border-emerald-500/20`), kết hợp các hiệu ứng phản hồi vi mô (*micro-interactions*) như mầm cây phát sáng (`GlowingSprout`), hạt sinh học nền nhẹ (`SporeBackground`, `AmbientSunLeavesBackground`) và tia quét laser khi xác minh Blockchain.
- **Trực quan hóa đa dạng góc nhìn:** Dữ liệu cây xanh được trình bày song song qua **Bản đồ số tương tác Leaflet** (`MapView.tsx`), **Chế độ Tuyến phố**, **Lưới thẻ** và **Bảng dữ liệu phân trang** (`TreeListView.tsx`, `admin.html`, `verifier.html`), đồng thời hỗ trợ trượt **Right Slide-Over Drawer** (`TreeDetailModal.tsx`, `CorridorWorkOrderModal.tsx`) và các **Modal chuyên biệt** cho từng tác vụ.

### 6.1.2. Bố cục chung của hệ thống (Layout Architecture)

Hệ thống `DoAn4_UrbanTree` tổ chức giao diện theo mô hình **hai lớp cổng truy cập bổ trợ nhau**:
1. **Ứng dụng Web SPA hợp nhất (`src/App.tsx`, cổng `localhost:3000`):** Cung cấp đầy đủ toàn bộ chức năng cho 3 vai trò (`CITIZEN`, `STAFF`, `ADMIN`) trong một bố cục chuẩn hóa.
2. **Ba cổng Web chuyên biệt trên máy chủ Backend (`backend/src/server.js`, cổng `localhost:5001`):** Phục vụ nhanh từng luồng nghiệp vụ độc lập qua các route `/citizen`, `/admin`, `/verifier` (tương ứng `citizen.html`, `admin.html`, `verifier.html`).

| Vùng bố cục | Thành phần nguồn | Vai trò & Nội dung hiển thị |
| :--- | :--- | :--- |
| **1. Thanh Header / Điều hướng chính** | `src/components/Header.tsx`<br>`header` trong `citizen.html`, `admin.html`, `verifier.html` | - **Bên trái:** Logo UrbanTree (`LOGO.png`) hoặc biểu tượng phân hệ kèm tên cổng và trạng thái kết nối (Node EVM / Live Dispatch).<br>- **Chính giữa (Desktop `lg+`):** Thanh điều hướng dạng viên thuốc (*pill navigation*) chứa các không gian làm việc theo vai trò (Admin: `TỔNG QUAN`, `TÀI SẢN CÂY` [`BẢNG`/`BẢN ĐỒ`], `ĐIỀU HÀNH & XE`, `SỰ CỐ`, `KIỂM TOÁN`).<br>- **Bên phải:** Nút Quét mã QR nhanh, nút chuyển Sáng/Tối, Chuông thông báo (`NotificationsView`), và Menu hồ sơ / chuyển vai trò hoặc liên kết chéo `/citizen`, `/admin`, `/verifier`. |
| **2. Dải cảnh báo khẩn cấp (Sub-header Ticker)** | `EmergencyStormTicker.tsx` | Thanh thông báo động nằm ngay dưới Header, hiển thị chiến dịch cắt tỉa phòng chống giông bão và nút **`Xử lý ngay`** để điều phối nhanh lệnh công tác. |
| **3. Khu vực nội dung chính (Main Workspace)** | `<main>` trong `src/App.tsx`<br>và `<main>` trong các cổng `:5001` | Chiếm toàn bộ phần thân trang (`max-w-7xl` cho ứng dụng điều hành, `max-w-6xl` cho Verifier, `max-w-md` cho Mobile Citizen), hiển thị động theo tab/cổng đang chọn. |
| **4. Thanh điều hướng di động & Footer** | Bottom Nav (`lg:hidden` trong `Header.tsx`) & `<footer>` (`src/App.tsx`) | - **Mobile Bottom Bar (`< 1024px`):** Thanh điều hướng 5 nút bám đáy màn hình với nút **Quét QR** nổi bật ở chính giữa (`Trang chủ`, `Bản đồ`, `QR`, `Báo sự cố`, `Của tôi`).<br>- **Footer:** Hiển thị bản quyền `UrbanTree © 2026`, địa chỉ Smart Contract EVM và chuẩn băm (`SHA-256 Canonical v1`). |

### 6.1.3. Trải nghiệm đa nền tảng & Giao diện Mobile Responsive

| Nhóm đối tượng | Nền tảng & Điểm truy cập | Tối ưu hóa trải nghiệm (UX) |
| :--- | :--- | :--- |
| **Ban Quản trị (`ADMIN`)** | - Web Desktop (`localhost:3000`)<br>- Cổng Điều phối (`localhost:5001/admin`) | Giao diện màn hình rộng (`max-w-7xl`), hỗ trợ lưới 5 thẻ KPI drill-down, bảng dữ liệu đa tầng, điều phối xe cơ giới và xuất bản in báo cáo hành chính khổ **A4**. |
| **Kỹ thuật viên thực địa (`STAFF`)** | - Web Responsive / Mobile (`StaffWorkstationView.tsx`, `WorkOrderCenterView.tsx`)<br>- PWA (`manifest.json`, `sw.js`) | Chuyển sang **Bottom Navigation Bar** trên màn hình `< 1024px` với nút **Quét QR** ở trung tâm; hỗ trợ Radar GPS, duy tu hàng loạt theo tuyến và ghi chú giọng nói. |
| **Người dân (`CITIZEN`)** | - Web Mobile-first (`localhost:5001/citizen`)<br>- Web SPA (`HomeLandingView.tsx`, `MapView.tsx`, `CitizenPortalView.tsx`) | Ưu tiên màn hình dọc (`max-w-md` trên `/citizen` và thanh điều hướng 5 nút bám đáy trên mobile SPA), quét QR mở hồ sơ cây & báo cáo sự cố **không cần đăng nhập** kèm vé cứu hộ **SLA 60 phút**. |
| **Kiểm toán viên (`VERIFIER`)** | - Cổng Kiểm toán độc lập (`localhost:5001/verifier`)<br>- Tab `KIỂM TOÁN` trên Web SPA | Bố cục 2 khối rõ ràng: công cụ đối soát mã băm A19 và sổ cái On-chain A18 dùng font đơn cách (`JetBrains Mono`) để đối chiếu từng ký tự `SHA-256` và `TxHash`. |

![Giao diện Mobile Responsive Web SPA với Bottom Nav Bar](./screens/spa_mobile_citizen.png)
*Hình: `spa_mobile_citizen.png` — Giao diện Web SPA trên màn hình di động (390×844) với thanh điều hướng bám đáy 5 nút (nút Quét QR ở trung tâm).*

---

## 6.2. Sơ đồ luồng chuyển màn hình (Screen Flow Diagrams)

### 6.2.1. Sơ đồ điều hướng tổng thể theo phân quyền vai trò

![Sơ đồ luồng chuyển màn hình tổng thể UrbanTree](./screens/diagram_screen_flow.png)
*Hình: `diagram_screen_flow.png` — Sơ đồ luồng chuyển đổi giữa các cổng :5001 và toàn bộ phân hệ, modal, drawer trên Web SPA :3000 theo vai trò `CITIZEN`, `STAFF`, `ADMIN`.*

### 6.2.2. Sơ đồ tuần tự nghiệp vụ khép kín Người dân – Quản trị – Blockchain – Kiểm toán viên

![Sơ đồ tuần tự nghiệp vụ khép kín UrbanTree](./screens/diagram_sequence_flow.png)
*Hình: `diagram_sequence_flow.png` — Luồng tương tác tuần tự từ lúc Người dân quét QR (`/citizen`), Ban Quản trị điều phối xe & nghiệm thu On-chain (`/admin`), đến Kiểm toán viên đối soát bất biến (`/verifier`).*

---

## 6.3. Nhóm màn hình dành cho Người dân (`Citizen` – `localhost:5001/citizen` & phân hệ `CITIZEN`)

| Thuộc tính | Chi tiết |
| :--- | :--- |
| **Tên màn hình** | 1. Cổng Hồ Sơ Cây Xanh Công Cộng & Vé Cứu Hộ (`localhost:5001/citizen`: `portal_citizen.png`, `portal_citizen_ticket.png`)<br>2. Trang Chủ Công Cộng (`HomeLandingView.tsx`: `spa_home_citizen.png`), Modal Quét QR (`QRScannerModal.tsx`: `spa_qr_scanner_modal.png`), Modal Lý Lịch Cây Công Cộng (`PublicTreeModal.tsx`: `spa_public_tree_modal.png`)<br>3. Cổng Phản Ánh & Tra Cứu (`IncidentsView.tsx`: `spa_incidents_citizen_report.png`, `spa_incidents_citizen_lookup.png`)<br>4. Hồ Sơ Công Dân Xanh (`CitizenPortalView.tsx`: `spa_citizen_portal.png`) |
| **Mục đích** | Tra cứu thông tin sinh thái & mã băm Blockchain của cây xanh qua QR/bản đồ; gửi phản ánh sự cố không cần đăng nhập; nhận vé cứu hộ SLA 60 phút; theo dõi tiến độ xử lý và tích điểm Eco-Karma. |
| **Đối tượng sử dụng** | Người dân, khách vãng lai, cộng tác viên xanh (`CITIZEN`). |

### 6.3.1. Cổng Phản ánh nhanh qua QR (`localhost:5001/citizen`)

- **Hồ sơ cây công cộng P01 & Form sự cố P02 (`citizen.html`):** Nạp động dữ liệu cây (`TREE-001`..`TREE-003`), hiển thị khối **Bảo Chứng Smart Contract (`ON-CHAIN`)** kèm chuỗi SHA-256 và form báo sự cố gồm Họ tên, SĐT, Mức độ khẩn cấp (*Trung bình / Cao / Khẩn cấp*), Mô tả hiện trạng.
- **Modal Vé tiếp nhận cứu hộ P03 (`#ticket-modal`):** Thiết kế dạng *Boarding Pass* hai vết khuyết, hiển thị mã vé (`#INC-3`), đồng hồ đếm ngược **SLA 60 phút** (`00:59:59`), mã cây, người báo, mã vạch định danh và nút **`Xem Admin`**.

![Cổng Người dân Mobile-first localhost:5001/citizen](./screens/portal_citizen.png)
*Hình: `portal_citizen.png` — Giao diện cổng Người dân (`localhost:5001/citizen`) với thẻ hồ sơ cây `TREE-001`, bảo chứng Smart Contract và form P02.*

![Modal Vé Tiếp Nhận Cứu Hộ Đô Thị P03](./screens/portal_citizen_ticket.png)
*Hình: `portal_citizen_ticket.png` — Modal Vé Tiếp Nhận Cứu Hộ Đô Thị (`#INC-3`) hiển thị đồng hồ đếm ngược SLA 60 phút sau khi người dân gửi báo cáo.*

### 6.3.2. Trang chủ Công cộng Web SPA, Quét mã QR & Hồ sơ Cây Công khai

- **Trang chủ (`HomeLandingView.tsx`):** Gồm Hero định vị cổng thông tin TP. Cần Thơ với 3 nút tác vụ (`Khám Phá Bản Đồ`, `Phản Ánh Sự Cố Cây`, `Quét Mã QR`), khối minh họa 3D Radar GPS trực tiếp, hướng dẫn báo cáo không cần đăng nhập, quy trình xử lý SOP 4 bước, mục Hỏi đáp thường gặp (FAQ) và bảng **Sổ cái minh chứng Blockchain A19 mới nhất**.
- **Modal Quét mã QR (`QRScannerModal.tsx`):** Hỗ trợ camera quét trực tiếp, tải ảnh QR, nhập nhanh mã công khai (`TREE-001`) hoặc chọn nhanh các cây mẫu thử nghiệm.
- **Modal Lý lịch Cây Công cộng (`PublicTreeModal.tsx`):** Hiển thị khi người dân quét QR mã cây (`#tree-TREE-001`), gồm 2 tab *Thông tin sinh thái* và *Biển số nhôm vật lý*, thông số đường kính/chiều cao/năm trồng, trạng thái **`VERIFIED`** trên Blockchain và nút đỏ **`Báo cáo sự cố hoặc hư hại về cây này`**.

![Trang chủ Công cộng Web SPA](./screens/spa_home_citizen.png)
*Hình: `spa_home_citizen.png` — Toàn cảnh Trang chủ Công cộng (`HomeLandingView.tsx`) trên Web SPA với Radar GPS trực tiếp, quy trình SOP, FAQ và sổ cái Blockchain công khai.*

![Modal Quét Mã QR Cây Xanh](./screens/spa_qr_scanner_modal.png)
*Hình: `spa_qr_scanner_modal.png` — Modal Quét mã QR thân cây (`QRScannerModal.tsx`) hỗ trợ camera, tải ảnh QR, nhập mã công khai và chọn nhanh cây mẫu.*

![Modal Lý lịch Cây Xanh Công cộng khi quét QR](./screens/spa_public_tree_modal.png)
*Hình: `spa_public_tree_modal.png` — Giao diện hồ sơ cây công cộng (`PublicTreeModal.tsx`) sau khi quét mã `#tree-TREE-001` kèm trạng thái bảo chứng Blockchain `VERIFIED`.*

### 6.3.3. Phản ánh – Tra cứu Sự cố & Hồ sơ Công dân Xanh

- **Gửi Phản ánh & Tra cứu mã vé (`IncidentsView.tsx`):** Sub-tab *Cổng Phản ánh Người dân* cho phép chọn cây, nhập mức độ khẩn cấp, ảnh chụp hiện trường, thông tin liên hệ không cần đăng nhập; Sub-tab *Tra cứu theo Mã* cho phép nhập mã `INC-XXXXX` để kiểm tra tiến trình xử lý.
- **Hồ sơ Công dân Xanh (`CitizenPortalView.tsx`):** Thẻ **Smart Eco-Pass** cá nhân (`CT-ECO-2026-NGUO`), thống kê Điểm Eco-Karma, số phản ánh đã gửi, số cây bảo trợ, lượng $\text{CO}_2$ giảm thiểu và 4 tab (*Lịch sử phản ánh*, *Cây đang theo dõi*, *Huy hiệu & Đổi quà*, *Minh bạch Blockchain*).

![Cổng Phản ánh Sự cố Người dân trên Web SPA](./screens/spa_incidents_citizen_report.png)
*Hình: `spa_incidents_citizen_report.png` — Form Gửi Phản ánh Sự cố Cây xanh không cần đăng nhập (`IncidentsView.tsx` — chế độ Công dân).*

![Tra cứu Tiến trình Xử lý Sự cố theo Mã](./screens/spa_incidents_citizen_lookup.png)
*Hình: `spa_incidents_citizen_lookup.png` — Giao diện Tra cứu Tiến trình Xử lý Sự cố theo Mã (`INC-XXXXX`) dành cho Người dân.*

![Hồ sơ Công dân Xanh và Thẻ Smart Eco-Pass](./screens/spa_citizen_portal.png)
*Hình: `spa_citizen_portal.png` — Giao diện Hồ sơ Công dân Xanh (`CitizenPortalView.tsx`) với thẻ Smart Eco-Pass, chỉ số Eco-Karma và lịch sử phản ánh.*

---

## 6.4. Nhóm màn hình dành cho Ban Quản trị (`Admin` – `localhost:5001/admin` & phân hệ `ADMIN`)

| Thuộc tính | Chi tiết |
| :--- | :--- |
| **Tên màn hình** | 1. Cổng Điều Phối & Nghiệm Thu On-chain (`localhost:5001/admin`: `portal_admin.png`, `portal_admin_onchain_modal.png`)<br>2. Dashboard Vĩ mô (`DashboardView.tsx`: `spa_admin_dashboard.png`), Bản in A4 (`spa_admin_report_a4.png`) & Quản lý Nhân sự (`StaffManagementModal.tsx`: `spa_staff_management.png`)<br>3. Danh mục Cây xanh (`TreeListView.tsx`: `spa_admin_trees.png`, `spa_trees_corridor.png`), Form Cây (`TreeFormModal.tsx`: `spa_tree_form_modal.png`), Drawer Chi tiết (`TreeDetailModal.tsx`: `spa_tree_detail.png`, `spa_tree_alloy_tag.png`, `spa_tree_blockchain_tab.png`), Modal Biển số & QR (`TreeQrModal.tsx`: `spa_tree_qr_modal.png`, `spa_tree_decal_tab.png`)<br>4. Bản đồ Số GIS (`MapView.tsx`: `spa_map_gis.png`), Điều hành Xe & Lệnh công tác (`WorkOrderCenterView.tsx`: `spa_work_orders.png`, `spa_work_orders_queue.png`, `spa_corridor_work_order_modal.png`) và Xử lý Sự cố (`IncidentsView.tsx`: `spa_incidents.png`) |
| **Mục đích** | Giám sát chỉ số sinh thái, thêm/sửa/giải tỏa danh mục cây chuẩn tuyến phố, quản trị nhân sự & 5 quyền RBAC, điều phối xe cơ giới hiện trường và nghiệm thu sự cố On-chain. |
| **Đối tượng sử dụng** | Ban Quản trị, Lãnh đạo Sở Xây Dựng, Điều phối viên trung tâm (`ADMIN`). |

### 6.4.1. Cổng Điều phối Sự cố & Nghiệm thu On-chain (`localhost:5001/admin`)

![Cổng Điều phối Sự cố Admin localhost:5001/admin](./screens/portal_admin.png)
*Hình: `portal_admin.png` — Giao diện Cổng Điều phối Sự cố (`localhost:5001/admin`) gồm 4 thẻ thống kê và bảng danh sách sự cố A14.*

![Modal Nghiệm thu và Bảo chứng Blockchain On-chain](./screens/portal_admin_onchain_modal.png)
*Hình: `portal_admin_onchain_modal.png` — Modal Nghiệm thu & Bảo chứng Blockchain (`#modal-onchain`) hiển thị 4 bước chuẩn hóa Canonical JSON, SHA-256, ký số ví Quản trị viên và Transaction Hash.*

### 6.4.2. Dashboard Vĩ mô, Báo cáo Hành chính A4 & Quản trị Nhân sự

![Dashboard Vĩ mô Quản trị Admin](./screens/spa_admin_dashboard.png)
*Hình: `spa_admin_dashboard.png` — Giao diện Dashboard Vĩ mô (`DashboardView.tsx`) với 5 thẻ KPI drill-down, biểu đồ sức khỏe, sự cố mới nhất và các khối phân tích môi trường.*

![Modal Bản in Báo cáo Hành chính A4](./screens/spa_admin_report_a4.png)
*Hình: `spa_admin_report_a4.png` — Modal Bản in Báo cáo Hành chính khổ A4 trình Sở Xây Dựng TP. Cần Thơ tổng hợp phân loại cây, SLA sự cố và ước tính giá trị môi trường.*

![Modal Quản lý Nhân sự và Phân quyền KTV](./screens/spa_staff_management.png)
*Hình: `spa_staff_management.png` — Modal Quản lý Nhân sự & Phân quyền Kỹ thuật viên (`StaffManagementModal.tsx`) hỗ trợ lọc theo địa bàn, tổ đội và điều chỉnh bộ 5 quyền nghiệp vụ.*

### 6.4.3. Quản lý Danh mục Cây xanh, Tuyến phố, Biển số nhôm & Hồ sơ Chi tiết

- **Danh mục Cây xanh (`TreeListView.tsx`):** Hỗ trợ chế độ **Lưới thẻ** (`spa_admin_trees.png`), chế độ **Tuyến Phố** gom cụm theo trục đường kèm nút xuất **`Bảng Kê Tuyến (A4)`** (`spa_trees_corridor.png`), bộ lọc kỹ thuật lâm sinh (chiều cao, đường kính, kỳ cắt tỉa, rủi ro **ISA TRAQ**, độ rỗng thân **Arbotom**).
- **Modal Thêm cây mới & Khớp GPS thực địa (`TreeFormModal.tsx`):** Hỗ trợ thêm đơn lẻ kèm nút Radar GPS tự sinh mã tiếp theo (`HB-06`), phân cấp tự động cây đô thị theo Thông tư 20/2020/TT-BXD và nhập hàng loạt từ Excel.
- **Drawer Chi tiết Cây (`TreeDetailModal.tsx`):** Gồm 5 tab chức năng chuyên sâu: *Thông tin thực địa* (hiển thị ma trận ISA TRAQ, độ nghiêng, Arbotom, vùng rễ RPZ BS 5837), *Biển số nhôm* (`DigitalAlloyTag`), *Nhật ký chăm sóc*, *Sự cố*, và *Xác minh Blockchain* (tích hợp **Tamper Simulation** sửa trộm DB để kiểm thử).
- **Modal Định danh Biển số & Mã QR (`TreeQrModal.tsx`):** Cho phép chuyển đổi giữa 2 mẫu vật lý: *Biển Nhôm Đóng Thân Cây* và *Thẻ In Giấy / Decal QR*, hỗ trợ in ấn và tải ảnh PNG.

![Danh mục Cây xanh chế độ Lưới thẻ trên Web SPA](./screens/spa_admin_trees.png)
*Hình: `spa_admin_trees.png` — Giao diện Quản lý Danh mục Cây xanh (`TreeListView.tsx`) ở chế độ Lưới thẻ với bộ lọc đa tầng kỹ thuật lâm sinh và ISA TRAQ.*

![Danh mục Cây xanh nhóm theo Tuyến Phố](./screens/spa_trees_corridor.png)
*Hình: `spa_trees_corridor.png` — Giao diện Quản lý Cây xanh theo chế độ Tuyến Phố (`Corridor Grouping`) với cột mốc số nhà và nút xuất Bảng Kê Tuyến (A4).*

![Modal Thêm Cây Mới và Radar GPS Thực Địa](./screens/spa_tree_form_modal.png)
*Hình: `spa_tree_form_modal.png` — Modal Thêm Cây Mới & Chuẩn hóa Thực địa (`TreeFormModal.tsx`) tích hợp Radar GPS Auto-Detect và phân cấp cây Thông tư 20/2020/TT-BXD.*

![Drawer Chi tiết Cây Xanh và Đánh giá ISA TRAQ](./screens/spa_tree_detail.png)
*Hình: `spa_tree_detail.png` — Drawer Chi tiết Cây xanh (`TreeDetailModal.tsx`) tab Thông tin thực địa hiển thị chỉ số rủi ro ISA TRAQ quốc tế, độ nghiêng, độ rỗng thân và chuẩn rễ BS 5837.*

![Tab Biển Số Nhôm Thực Tế trong Drawer Chi tiết Cây](./screens/spa_tree_alloy_tag.png)
*Hình: `spa_tree_alloy_tag.png` — Tab Mô phỏng Biển số nhôm đóng thân cây (`DigitalAlloyTag`) trong `TreeDetailModal.tsx` đối chiếu cột mốc và tọa độ GNSS RTK.*

![Tab Xác Minh Blockchain và Giả Lập Sửa Trộm Dữ Liệu](./screens/spa_tree_blockchain_tab.png)
*Hình: `spa_tree_blockchain_tab.png` — Tab Xác minh Blockchain trong `TreeDetailModal.tsx` tích hợp kịch bản Diễn tập Bảo vệ Đồ án (Tamper Simulation).*

![Modal Biển Nhôm Đóng Thân Cây và Mã QR](./screens/spa_tree_qr_modal.png)
*Hình: `spa_tree_qr_modal.png` — Modal Định danh Biển số & Mã QR (`TreeQrModal.tsx`) ở tab Biển Nhôm Đóng Thân Cây hỗ trợ in ấn và tải PNG.*

![Tab Thẻ In Giấy / Decal QR trong Modal Định Danh](./screens/spa_tree_decal_tab.png)
*Hình: `spa_tree_decal_tab.png` — Modal Định danh (`TreeQrModal.tsx`) ở tab Thẻ In Giấy / Decal QR kèm liên kết tra cứu công khai.*

### 6.4.4. Bản đồ Số Không gian GIS Leaflet

![Bản đồ Số Cây Xanh và Không Gian GIS Leaflet](./screens/spa_map_gis.png)
*Hình: `spa_map_gis.png` — Giao diện Bản đồ Số Cây xanh & Không gian GIS (`MapView.tsx`) tại TP. Cần Thơ hiển thị lớp cây xanh theo sức khỏe, điểm nóng sự cố và lớp vùng bảo vệ rễ (RPZ).*

### 6.4.5. Trung tâm Điều hành Xe Cơ giới & Quản lý Xử lý Sự cố SLA

![Trung tâm Điều hành Xe Cơ giới và Vận hành Hiện trường](./screens/spa_work_orders.png)
*Hình: `spa_work_orders.png` — Giao diện Trung tâm Điều hành & Vận hành Hiện trường (`WorkOrderCenterView.tsx`) hiển thị biên chế 5 tổ xe cơ giới, nút kích hoạt chiến dịch bão và Auto-Scheduler.*

![Hàng Đợi Lệnh Công Tác Mùa Bão theo Tuyến](./screens/spa_work_orders_queue.png)
*Hình: `spa_work_orders_queue.png` — Sub-tab Hàng Đợi Lệnh Công Tác trong `WorkOrderCenterView.tsx` theo dõi các lệnh cắt tỉa khẩn cấp mùa bão đã giao xe cơ giới.*

![Drawer Giám sát và Nghiệm thu Lệnh Công tác Tuyến](./screens/spa_corridor_work_order_modal.png)
*Hình: `spa_corridor_work_order_modal.png` — Drawer Bảng Nghiệm Thu Giám Sát Tuyến (`CorridorWorkOrderModal.tsx`) cho phép kiểm tra từng cây trên tuyến và phê duyệt hoàn tất 1-chạm.*

![Giao diện Quản lý Tiếp nhận và Điều phối Sự cố Admin](./screens/spa_incidents.png)
*Hình: `spa_incidents.png` — Giao diện Quản lý Tiếp nhận & Điều phối Sự cố (`IncidentsView.tsx` — chế độ Admin) hiển thị cảnh báo quá hạn SLA và biểu mẫu bàn giao Kỹ thuật viên thực địa.*

---

## 6.5. Nhóm màn hình dành cho Kỹ thuật viên Thực địa (`Staff`)

| Thuộc tính | Chi tiết |
| :--- | :--- |
| **Tên màn hình** | 1. Bàn Làm Việc Thực Địa Kỹ Thuật Viên (`StaffWorkstationView.tsx`: `spa_staff_workstation.png`)<br>2. Modal Ghi nhận Nhật ký Chăm sóc Thực địa (`CareFormModal.tsx`: `spa_care_form_modal.png`)<br>3. Giao diện Bảo dưỡng Hàng loạt theo Tuyến phố (`BulkCareModal.tsx` / `StaffWorkstationView.tsx`: `spa_bulk_care_modal.png`) |
| **Mục đích** | Hỗ trợ KTV xem ca trực, điểm danh GPS tại tuyến đường, quét QR hoặc ghi chú giọng nói ngoài hiện trường, lập nhật ký chăm sóc đơn lẻ có ảnh hiện trường hoặc ký duyệt bảo dưỡng hàng loạt cả tuyến phố lên Blockchain. |
| **Đối tượng sử dụng** | Kỹ thuật viên hiện trường, tổ trưởng xe thang, đội cắt tỉa phòng chống thiên tai (`STAFF`). |

![Bàn Làm Việc Thực Địa Kỹ Thuật Viên](./screens/spa_staff_workstation.png)
*Hình: `spa_staff_workstation.png` — Giao diện Bàn làm việc Thực địa (`StaffWorkstationView.tsx`) với thông tin ca trực GPS, 4 nút tác vụ nhanh (*Duy Tu Hàng Loạt*, *Radar GPS*, *Quét QR*, *Ghi Âm Giọng Nói*) và danh sách lệnh công tác.*

![Modal Ghi nhận Nhật ký Chăm sóc Thực địa](./screens/spa_care_form_modal.png)
*Hình: `spa_care_form_modal.png` — Modal Ghi nhận Nhật ký Chăm sóc Thực địa (`CareFormModal.tsx`) yêu cầu chọn cây, thiết bị cơ giới, vật tư lâm sinh, ảnh thực địa bắt buộc và băm SHA-256.*

![Giao diện Bảo dưỡng Hàng loạt theo Tuyến phố](./screens/spa_bulk_care_modal.png)
*Hình: `spa_bulk_care_modal.png` — Giao diện Chế độ Duy tu Toàn tuyến 1-Click cho phép KTV chọn tuyến phố, loại công việc và ký nhận chăm sóc đồng loạt nhiều cây.*

---

## 6.6. Nhóm màn hình dành cho Kiểm toán viên Blockchain (`Verifier`)

| Thuộc tính | Chi tiết |
| :--- | :--- |
| **Tên màn hình** | 1. Cổng Kiểm Toán Blockchain Độc Lập A18/A19 (`localhost:5001/verifier`: `portal_verifier.png`)<br>2. Phân hệ Sổ Cái & Xác Minh Tính Toàn Vẹn Blockchain Web SPA (`BlockchainVerifyView.tsx`: `spa_blockchain_verifier.png`) |
| **Mục đích** | Đối chiếu dấu vân tay Canonical SHA-256 v1 tính lại từ SQLite/Off-chain với bản ghi bất biến trên Smart Contract EVM; rà soát Sổ cái hoạt động Blockchain (A18) và diễn tập phát hiện gian lận Tamper Lab. |
| **Đối tượng sử dụng** | Kiểm toán viên, Thanh tra Sở Xây Dựng, Ban Quản trị (`VERIFIER` / `ADMIN`). |

![Cổng Kiểm toán Blockchain Độc lập localhost:5001/verifier](./screens/portal_verifier.png)
*Hình: `portal_verifier.png` — Giao diện Cổng Kiểm toán Blockchain độc lập (`localhost:5001/verifier`) hiển thị trạng thái kết nối Node Hardhat (`Block #4 • Smart Contract Ready`), khối A19 đối soát mã băm và sổ cái A18.*

![Sổ cái và Xác minh Tính Toàn vẹn Blockchain trên Web SPA](./screens/spa_blockchain_verifier.png)
*Hình: `spa_blockchain_verifier.png` — Toàn cảnh giao diện Kiểm toán Blockchain (`BlockchainVerifyView.tsx`) gồm tỷ lệ bao phủ neo 100%, công cụ đối soát A19, khối Tamper Lab, khung Canonical JSON v1, Sổ cái A18 và Bảng đối soát 20/20 cây.*

---

## 6.7. Trung tâm Thông báo, Chuyển đổi Vai trò & Ma trận Phân quyền (RBAC)

### 6.7.1. Trung tâm Thông báo & Cảnh báo Đa vai trò (`NotificationsView.tsx`)

Trung tâm thông báo (`NotificationsView.tsx`) tổng hợp theo thời gian thực các cảnh báo sự cố `CRITICAL` / `WARNING`, tiến độ chiến dịch giông bão và hạn mức SLA, hỗ trợ lọc theo vai trò tiếp nhận, phân loại sự vụ, trạng thái đọc và mức độ khẩn cấp.

![Trung tâm Thông báo và Cảnh báo Đa vai trò](./screens/spa_notifications.png)
*Hình: `spa_notifications.png` — Giao diện Trung tâm Thông báo & Cảnh báo (`NotificationsView.tsx`) hiển thị danh sách cảnh báo sự cố khẩn cấp và bộ lọc đa tiêu chí.*

### 6.7.2. Chuyển đổi Vai trò & Phân quyền Hệ thống (`Header.tsx`, `permissionUtils.ts`)

Hệ thống cung cấp menu Hồ sơ & Đổi nhanh vai trò trên `Header.tsx` kết hợp cơ chế kiểm tra quyền chi tiết theo 5 khóa `PermissionKey` trong `src/utils/permissionUtils.ts` (`CARE_WRITE`, `INCIDENT_RESOLVE`, `TREE_FELL_APPROVE`, `EXPORT_REPORT`, `STAFF_MANAGE`).

![Menu chuyển đổi vai trò và phân quyền trên Header](./screens/spa_role_dropdown.png)
*Hình: `spa_role_dropdown.png` — Menu Hồ sơ & Đổi nhanh vai trò trên `Header.tsx` cho phép chuyển ngữ cảnh giữa `ADMIN`, `STAFF`, `CITIZEN` và khôi phục dữ liệu gốc.*

| Vai trò (`Role`) | Không gian làm việc được phép truy cập | Bộ quyền chi tiết (`PermissionKey`) |
| :--- | :--- | :--- |
| **`CITIZEN`** *(Người dân)* | `TRANG CHỦ`, `BẢN ĐỒ SỐ`, `PHẢN ÁNH SỰ CỐ`, `HỒ SƠ CỦA TÔI`, Quét QR công cộng, Cổng `/citizen` | Xem lý lịch cây công khai, quét QR kiểm chứng On-chain, gửi phản ánh sự cố không cần đăng nhập và tra cứu vé cứu hộ. |
| **`STAFF`** *(Kỹ thuật viên)* | `BÀN LÀM VIỆC`, `LỆNH CÔNG TÁC`, `BẢN ĐỒ`, `SỰ CỐ`, Quét QR quản trị thực địa | Mặc định sở hữu **`CARE_WRITE`** (Ghi nhật ký chăm sóc/duy tu tuyến) và **`INCIDENT_RESOLVE`** (Xử lý sự cố hiện trường); các quyền nâng cao do Admin phân công. |
| **`ADMIN`** *(Quản trị viên)* | Toàn bộ Web SPA (`TỔNG QUAN`, `TÀI SẢN CÂY`, `ĐIỀU HÀNH & XE`, `SỰ CỐ`, `KIỂM TOÁN`, Quản lý Nhân sự) và `/admin`, `/verifier` | Mặc định sở hữu đủ 5 quyền: **`CARE_WRITE`**, **`INCIDENT_RESOLVE`**, **`TREE_FELL_APPROVE`**, **`EXPORT_REPORT`**, **`STAFF_MANAGE`**. |

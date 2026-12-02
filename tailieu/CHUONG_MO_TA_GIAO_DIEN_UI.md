# CHƯƠNG 6. MÔ TẢ CHI TIẾT GIAO DIỆN NGƯỜI DÙNG (UI)

> **Dự án:** UrbanTree — Hệ thống Quản lý Cây xanh Đô thị tích hợp QR Code & Blockchain (`DoAn4_UrbanTree`)  
> **Bộ ảnh chụp đính kèm:** 49 hình ảnh (2 sơ đồ kiến trúc/luồng chuyển màn hình + 47 ảnh chụp thực tế toàn bộ cổng truy cập, màn hình chính, các tab con, các chế độ hiển thị, modal nghiệp vụ, slide-over drawer và giao diện di động trong `tailieu/screens/`).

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
| **Tên màn hình** | 1. Cổng Hồ Sơ Cây Xanh Công Cộng & Vé Cứu Hộ (`localhost:5001/citizen`: `portal_citizen.png`, `portal_citizen_ticket.png`)<br>2. Trang Chủ Công Cộng (`HomeLandingView.tsx`: `spa_home_citizen.png`), Modal Quét QR (`QRScannerModal.tsx`: `spa_qr_scanner_modal.png`), Modal Lý Lịch Cây Công Cộng (`PublicTreeModal.tsx`: `spa_public_tree_modal.png`)<br>3. Cổng Phản Ánh & Tra Cứu (`IncidentsView.tsx`: `spa_incidents_citizen_report.png`, `spa_incidents_citizen_lookup.png`)<br>4. Hồ Sơ Công Dân Xanh (`CitizenPortalView.tsx`: `spa_citizen_portal.png`, `spa_citizen_qr_modal.png`, `spa_citizen_trees_tab.png`, `spa_citizen_badges_tab.png`, `spa_citizen_transparency_tab.png`) |
| **Mục đích** | Tra cứu thông tin sinh thái & mã băm Blockchain của cây xanh qua QR/bản đồ; gửi phản ánh sự cố không cần đăng nhập; nhận vé cứu hộ SLA 60 phút; theo dõi tiến độ xử lý, bảo trợ cây, tích điểm Eco-Karma và nhận huy hiệu xanh. |
| **Đối tượng sử dụng** | Người dân, khách vãng lai, cộng tác viên xanh (`CITIZEN`). |

### 6.3.1. Cổng Phản ánh nhanh qua QR (`localhost:5001/citizen`)

![Cổng Người dân Mobile-first localhost:5001/citizen](./screens/portal_citizen.png)
*Hình: `portal_citizen.png` — Giao diện cổng Người dân (`localhost:5001/citizen`) với thẻ hồ sơ cây `TREE-001`, bảo chứng Smart Contract và form P02.*

![Modal Vé Tiếp Nhận Cứu Hộ Đô Thị P03](./screens/portal_citizen_ticket.png)
*Hình: `portal_citizen_ticket.png` — Modal Vé Tiếp Nhận Cứu Hộ Đô Thị (`#INC-3`) hiển thị đồng hồ đếm ngược SLA 60 phút sau khi người dân gửi báo cáo.*

### 6.3.2. Trang chủ Công cộng Web SPA, Quét mã QR & Hồ sơ Cây Công khai

![Trang chủ Công cộng Web SPA](./screens/spa_home_citizen.png)
*Hình: `spa_home_citizen.png` — Toàn cảnh Trang chủ Công cộng (`HomeLandingView.tsx`) trên Web SPA với Radar GPS trực tiếp, quy trình SOP, FAQ và sổ cái Blockchain công khai.*

![Modal Quét Mã QR Cây Xanh](./screens/spa_qr_scanner_modal.png)
*Hình: `spa_qr_scanner_modal.png` — Modal Quét mã QR thân cây (`QRScannerModal.tsx`) hỗ trợ camera, tải ảnh QR, nhập mã công khai và chọn nhanh cây mẫu.*

![Modal Lý lịch Cây Xanh Công cộng khi quét QR](./screens/spa_public_tree_modal.png)
*Hình: `spa_public_tree_modal.png` — Giao diện hồ sơ cây công cộng (`PublicTreeModal.tsx`) sau khi quét mã `#tree-TREE-001` kèm trạng thái bảo chứng Blockchain `VERIFIED`.*

### 6.3.3. Phản ánh – Tra cứu Sự cố & Toàn bộ 4 Tab Hồ sơ Công dân Xanh (`Smart Eco-Pass`)

![Cổng Phản ánh Sự cố Người dân trên Web SPA](./screens/spa_incidents_citizen_report.png)
*Hình: `spa_incidents_citizen_report.png` — Form Gửi Phản ánh Sự cố Cây xanh không cần đăng nhập (`IncidentsView.tsx` — chế độ Công dân).*

![Tra cứu Tiến trình Xử lý Sự cố theo Mã](./screens/spa_incidents_citizen_lookup.png)
*Hình: `spa_incidents_citizen_lookup.png` — Giao diện Tra cứu Tiến trình Xử lý Sự cố theo Mã (`INC-XXXXX`) dành cho Người dân.*

![Hồ sơ Công dân Xanh tab Lịch sử phản ánh](./screens/spa_citizen_portal.png)
*Hình: `spa_citizen_portal.png` — Giao diện Hồ sơ Công dân Xanh (`CitizenPortalView.tsx`) với thẻ Smart Eco-Pass và tab Lịch sử phản ánh của tôi.*

![Modal Thẻ QR Công Dân Xanh Tây Đô](./screens/spa_citizen_qr_modal.png)
*Hình: `spa_citizen_qr_modal.png` — Modal Thẻ QR Công Dân (`CT-ECO-2026-NGUO`) dùng để quét điểm danh tại Ngày hội Trồng cây hoặc đổi quà sinh thái.*

![Tab Cây Tôi Đang Theo Dõi trong Hồ sơ Công dân](./screens/spa_citizen_trees_tab.png)
*Hình: `spa_citizen_trees_tab.png` — Sub-tab Cây Tôi Đang Theo Dõi trong `CitizenPortalView.tsx` liên kết trực tiếp tới Bản đồ GIS để chọn cây bảo trợ.*

![Tab Huy Hiệu & Đổi Quà Sinh Thái trong Hồ sơ Công dân](./screens/spa_citizen_badges_tab.png)
*Hình: `spa_citizen_badges_tab.png` — Sub-tab Huy Hiệu & Đổi Quà Sinh Thái hiển thị bộ 6 danh hiệu cộng đồng và gian hàng đổi điểm Eco-Points.*

![Tab Minh Bạch Blockchain trong Hồ sơ Công dân](./screens/spa_citizen_transparency_tab.png)
*Hình: `spa_citizen_transparency_tab.png` — Sub-tab Minh Bạch Blockchain giải thích 3 cam kết On-chain phục vụ dân sinh kèm địa chỉ Smart Contract.*

---

## 6.4. Nhóm màn hình dành cho Ban Quản trị (`Admin` – `localhost:5001/admin` & phân hệ `ADMIN`)

| Thuộc tính | Chi tiết |
| :--- | :--- |
| **Tên màn hình** | 1. Cổng Điều Phối & Nghiệm Thu On-chain (`localhost:5001/admin`: `portal_admin.png`, `portal_admin_onchain_modal.png`)<br>2. Dashboard Vĩ mô, Biểu đồ Phân tích & Bản in A4 (`DashboardView.tsx`: `spa_admin_dashboard.png`, `spa_dashboard_charts.png`, `spa_admin_report_a4.png`) & Quản lý Nhân sự (`StaffManagementModal.tsx`: `spa_staff_management.png`)<br>3. Danh mục Cây xanh 3 chế độ (`TreeListView.tsx`: `spa_admin_trees.png`, `spa_trees_corridor.png`, `spa_trees_table.png`), Form Cây (`TreeFormModal.tsx`: `spa_tree_form_modal.png`), Drawer Chi tiết đủ 5 tab (`TreeDetailModal.tsx`: `spa_tree_detail.png`, `spa_tree_alloy_tag.png`, `spa_tree_care_tab.png`, `spa_tree_incidents_tab.png`, `spa_tree_blockchain_tab.png`), Modal Biển số & QR (`TreeQrModal.tsx`: `spa_tree_qr_modal.png`, `spa_tree_decal_tab.png`)<br>4. Bản đồ GIS (`MapView.tsx`: `spa_map_gis.png`), Điều hành Xe đủ 4 tab + Drawer (`WorkOrderCenterView.tsx`: `spa_work_orders.png`, `spa_work_orders_queue.png`, `spa_work_orders_fleet.png`, `spa_work_orders_rules.png`, `spa_corridor_work_order_modal.png`) và Xử lý Sự cố (`IncidentsView.tsx`: `spa_incidents.png`) |
| **Mục đích** | Giám sát chỉ số sinh thái, thêm/sửa/giải tỏa cây chuẩn tuyến phố, quản trị tổ đội xe cơ giới & bộ quy tắc tự động, quản trị nhân sự RBAC và nghiệm thu sự cố On-chain. |
| **Đối tượng sử dụng** | Ban Quản trị, Lãnh đạo Sở Xây Dựng, Điều phối viên trung tâm (`ADMIN`). |

### 6.4.1. Cổng Điều phối Sự cố & Nghiệm thu On-chain (`localhost:5001/admin`)

![Cổng Điều phối Sự cố Admin localhost:5001/admin](./screens/portal_admin.png)
*Hình: `portal_admin.png` — Giao diện Cổng Điều phối Sự cố (`localhost:5001/admin`) gồm 4 thẻ thống kê và bảng danh sách sự cố A14.*

![Modal Nghiệm thu và Bảo chứng Blockchain On-chain](./screens/portal_admin_onchain_modal.png)
*Hình: `portal_admin_onchain_modal.png` — Modal Nghiệm thu & Bảo chứng Blockchain (`#modal-onchain`) hiển thị 4 bước xác nhận Transaction Hash.*

### 6.4.2. Dashboard Vĩ mô, Biểu đồ Phân loại – Chăm sóc, Bản in A4 & Quản lý Nhân sự

![Dashboard Vĩ mô Quản trị Admin](./screens/spa_admin_dashboard.png)
*Hình: `spa_admin_dashboard.png` — Giao diện Dashboard Vĩ mô (`DashboardView.tsx`) với 5 thẻ KPI drill-down, biểu đồ sức khỏe và danh sách sự cố mới nhất.*

![Khối Biểu đồ Phân loại Cây, Lợi ích Môi trường & Chăm sóc 7 Ngày](./screens/spa_dashboard_charts.png)
*Hình: `spa_dashboard_charts.png` — Các khối mở rộng trên `DashboardView.tsx` thống kê phân loại kích thước, ước tính sinh khối/`\text{CO}_2`/Oxy và biểu đồ chăm sóc 7 ngày.*

![Modal Bản in Báo cáo Hành chính A4](./screens/spa_admin_report_a4.png)
*Hình: `spa_admin_report_a4.png` — Modal Bản in Báo cáo Hành chính khổ A4 trình Sở Xây Dựng TP. Cần Thơ.*

![Modal Quản lý Nhân sự và Phân quyền KTV](./screens/spa_staff_management.png)
*Hình: `spa_staff_management.png` — Modal Quản lý Nhân sự & Phân quyền Kỹ thuật viên (`StaffManagementModal.tsx`).*

### 6.4.3. Quản lý Danh mục Cây xanh (3 chế độ), Biển số nhôm & Drawer Chi tiết (5 tab)

![Danh mục Cây xanh chế độ Lưới thẻ](./screens/spa_admin_trees.png)
*Hình: `spa_admin_trees.png` — Quản lý Danh mục Cây xanh (`TreeListView.tsx`) ở chế độ Lưới thẻ với bộ lọc kỹ thuật lâm sinh và ISA TRAQ.*

![Danh mục Cây xanh chế độ Tuyến Phố](./screens/spa_trees_corridor.png)
*Hình: `spa_trees_corridor.png` — Quản lý Cây xanh chế độ Tuyến Phố (`Corridor Grouping`) với cột mốc số nhà và nút xuất Bảng Kê Tuyến A4.*

![Danh mục Cây xanh chế độ Bảng dữ liệu](./screens/spa_trees_table.png)
*Hình: `spa_trees_table.png` — Quản lý Cây xanh chế độ Bảng dữ liệu mật độ cao hiển thị cột Mã tuyến QR, Vị trí, Kích thước, Trạng thái On-chain `CONFIRMED` và Thao tác nhanh.*

![Modal Thêm Cây Mới và Radar GPS Thực Địa](./screens/spa_tree_form_modal.png)
*Hình: `spa_tree_form_modal.png` — Modal Thêm Cây Mới (`TreeFormModal.tsx`) tích hợp Radar GPS Auto-Detect và phân cấp Thông tư 20/2020/TT-BXD.*

![Drawer Chi tiết Cây Xanh tab Thông tin thực địa](./screens/spa_tree_detail.png)
*Hình: `spa_tree_detail.png` — Drawer `TreeDetailModal.tsx` tab *Thông tin thực địa* hiển thị chỉ số rủi ro ISA TRAQ, độ nghiêng, độ rỗng thân và chuẩn rễ BS 5837.*

![Tab Biển Số Nhôm Thực Tế trong Drawer Chi tiết Cây](./screens/spa_tree_alloy_tag.png)
*Hình: `spa_tree_alloy_tag.png` — Tab *Biển số nhôm* (`DigitalAlloyTag`) trong `TreeDetailModal.tsx` đối chiếu cột mốc và tọa độ GNSS RTK.*

![Tab Nhật ký chăm sóc trong Drawer Chi tiết Cây](./screens/spa_tree_care_tab.png)
*Hình: `spa_tree_care_tab.png` — Tab *Nhật ký chăm sóc* trong `TreeDetailModal.tsx` hiển thị chi tiết lượt cắt tỉa, xe thang cơ giới và vật tư đã sử dụng.*

![Tab Sự cố trong Drawer Chi tiết Cây](./screens/spa_tree_incidents_tab.png)
*Hình: `spa_tree_incidents_tab.png` — Tab *Sự cố* trong `TreeDetailModal.tsx` dùng để theo dõi các phản ánh liên quan trực tiếp tới gốc cây được chọn.*

![Tab Xác Minh Blockchain trong Drawer Chi tiết Cây](./screens/spa_tree_blockchain_tab.png)
*Hình: `spa_tree_blockchain_tab.png` — Tab *Xác minh Blockchain* trong `TreeDetailModal.tsx` tích hợp kịch bản Tamper Simulation.*

![Modal Biển Nhôm Đóng Thân Cây và Mã QR](./screens/spa_tree_qr_modal.png)
*Hình: `spa_tree_qr_modal.png` — Modal Định danh (`TreeQrModal.tsx`) ở tab Biển Nhôm Đóng Thân Cây.*

![Tab Thẻ In Giấy / Decal QR trong Modal Định Danh](./screens/spa_tree_decal_tab.png)
*Hình: `spa_tree_decal_tab.png` — Modal Định danh (`TreeQrModal.tsx`) ở tab Thẻ In Giấy / Decal QR.*

### 6.4.4. Bản đồ Số Không gian GIS Leaflet

![Bản đồ Số Cây Xanh và Không Gian GIS Leaflet](./screens/spa_map_gis.png)
*Hình: `spa_map_gis.png` — Bản đồ Số Cây xanh GIS (`MapView.tsx`) tại TP. Cần Thơ hiển thị lớp cây xanh, điểm nóng sự cố và vùng bảo vệ rễ RPZ.*

### 6.4.5. Trung tâm Điều hành Xe Cơ giới (4 Tab + Drawer) & Quản lý Sự cố SLA

![Tab Báo cáo Điều xe Ca trực trong WorkOrderCenterView](./screens/spa_work_orders.png)
*Hình: `spa_work_orders.png` — Tab *Báo Cáo Điều Xe Ca Trực* (`WorkOrderCenterView.tsx`) tổng hợp trạng thái 5 tổ xe và nút kích hoạt chiến dịch bão.*

![Tab Hàng Đợi Lệnh Công Tác Mùa Bão](./screens/spa_work_orders_queue.png)
*Hình: `spa_work_orders_queue.png` — Tab *Hàng Đợi Lệnh Công Tác* theo dõi tiến độ từng lệnh tuyến đã giao xe cơ giới.*

![Tab Biên Chế Tổ Đội & Xe Cơ Giới](./screens/spa_work_orders_fleet.png)
*Hình: `spa_work_orders_fleet.png` — Tab *Biên Chế Tổ Đội & Xe Cơ Giới* trình bày cơ cấu 4 Ban chuyên trách và chi tiết phương tiện trực chiến của từng tổ.*

![Tab Quy Tắc Bảo Dưỡng Tuyến Tự Động](./screens/spa_work_orders_rules.png)
*Hình: `spa_work_orders_rules.png` — Tab *Quy Tắc Bảo Dưỡng Tuyến* (`Maintenance Rules Engine`) thiết lập các quy tắc `TIME_BASED` và `CONDITION_BASED` tự động phát lệnh.*

![Drawer Giám sát và Nghiệm thu Lệnh Công tác Tuyến](./screens/spa_corridor_work_order_modal.png)
*Hình: `spa_corridor_work_order_modal.png` — Drawer *Bảng Nghiệm Thu Giám Sát Tuyến* (`CorridorWorkOrderModal.tsx`) phê duyệt hoàn tất 1-chạm.*

![Giao diện Quản lý Tiếp nhận và Điều phối Sự cố Admin](./screens/spa_incidents.png)
*Hình: `spa_incidents.png` — Quản lý Tiếp nhận & Điều phối Sự cố (`IncidentsView.tsx` — chế độ Admin) cảnh báo SLA và bàn giao Kỹ thuật viên.*

---

## 6.5. Nhóm màn hình dành cho Kỹ thuật viên Thực địa (`Staff` – Toàn bộ 5 Tab)

| Thuộc tính | Chi tiết |
| :--- | :--- |
| **Tên màn hình** | Bàn Làm Việc Thực Địa (`StaffWorkstationView.tsx`: đủ 5 tab `spa_staff_workstation.png`, `spa_staff_incidents_tab.png`, `spa_bulk_care_modal.png`, `spa_staff_corridors_tab.png`, `spa_staff_pow_tab.png`) và Modal Ghi nhận Nhật ký Chăm sóc (`CareFormModal.tsx`: `spa_care_form_modal.png`) |
| **Mục đích** | Hỗ trợ kỹ thuật viên nhận lệnh công tác tuyến, xử lý sự cố được giao & ký sổ cái On-chain, thực hiện duy tu hàng loạt toàn tuyến, tra cứu cụm cây tuyến phố và đối chiếu chứng chỉ PoW On-chain. |
| **Đối tượng sử dụng** | Kỹ thuật viên thực địa, tổ trưởng đội xe thang, đội cắt tỉa mùa bão (`STAFF`). |

![Bàn Làm Việc Thực Địa tab Lệnh Tuyến Của Đội](./screens/spa_staff_workstation.png)
*Hình: `spa_staff_workstation.png` — `StaffWorkstationView.tsx` tab *Lệnh Tuyến Của Đội* với thông tin ca trực GPS và 4 nút tác vụ nhanh.*

![Tab Sự Cố Được Giao của Kỹ thuật viên](./screens/spa_staff_incidents_tab.png)
*Hình: `spa_staff_incidents_tab.png` — Tab *Sự Cố Được Giao* liệt kê các ticket `CRITICAL`/`HIGH` kèm nút `Nghiệm Thu & Ký Sổ Cái On-Chain`.*

![Tab Duy Tu Hàng Loạt Tuyến Phố](./screens/spa_bulk_care_modal.png)
*Hình: `spa_bulk_care_modal.png` — Tab *Duy Tu Hàng Loạt Tuyến Phố* cho phép chọn tuyến phố, loại công việc và ký nhận đồng loạt toàn dãy cây.*

![Tab Danh Mục Cây Tuyến Phố của Kỹ thuật viên](./screens/spa_staff_corridors_tab.png)
*Hình: `spa_staff_corridors_tab.png` — Tab *Danh Mục Cây Tuyến Phố* lọc theo trục đường tại Cần Thơ kèm nút xem Biển nhôm & Hồ sơ nhanh.*

![Tab Bảo Chứng PoW On-Chain của Kỹ thuật viên](./screens/spa_staff_pow_tab.png)
*Hình: `spa_staff_pow_tab.png` — Tab *Bảo Chứng PoW On-Chain* liệt kê các nhật ký duy tu do kỹ thuật viên đã ký duyệt kèm mã giao dịch `TX` trạng thái `CONFIRMED`.*

![Modal Ghi nhận Nhật ký Chăm sóc Thực địa](./screens/spa_care_form_modal.png)
*Hình: `spa_care_form_modal.png` — Modal Ghi nhận Nhật ký Chăm sóc Thực địa (`CareFormModal.tsx`) yêu cầu ảnh hiện trường và băm SHA-256.*

---

## 6.6. Nhóm màn hình dành cho Kiểm toán viên Blockchain (`Verifier`)

![Cổng Kiểm toán Blockchain Độc lập localhost:5001/verifier](./screens/portal_verifier.png)
*Hình: `portal_verifier.png` — Cổng Kiểm toán Blockchain độc lập (`localhost:5001/verifier`) với trạng thái Node Hardhat, A19 và Sổ cái A18.*

![Sổ cái và Xác minh Tính Toàn vẹn Blockchain trên Web SPA](./screens/spa_blockchain_verifier.png)
*Hình: `spa_blockchain_verifier.png` — Toàn cảnh Kiểm toán Blockchain (`BlockchainVerifyView.tsx`) gồm bao phủ neo 100%, A19, Tamper Lab, Canonical JSON v1 và A18.*

---

## 6.7. Trung tâm Thông báo, Chuyển đổi Vai trò & Ma trận Phân quyền (RBAC)

![Trung tâm Thông báo và Cảnh báo Đa vai trò](./screens/spa_notifications.png)
*Hình: `spa_notifications.png` — Trung tâm Thông báo & Cảnh báo (`NotificationsView.tsx`) với bộ lọc đa tiêu chí.*

![Menu chuyển đổi vai trò và phân quyền trên Header](./screens/spa_role_dropdown.png)
*Hình: `spa_role_dropdown.png` — Menu Hồ sơ & Đổi nhanh vai trò trên `Header.tsx` hỗ trợ chuyển ngữ cảnh giữa `ADMIN`, `STAFF`, `CITIZEN`.*

| Vai trò (`Role`) | Không gian giao diện được phép truy cập | Bộ quyền nghiệp vụ chi tiết (`PermissionKey`) |
| :--- | :--- | :--- |
| **`CITIZEN`** *(Người dân)* | `TRANG CHỦ`, `BẢN ĐỒ SỐ`, `PHẢN ÁNH SỰ CỐ`, `HỒ SƠ CỦA TÔI`, Thông báo, Quét QR, `/citizen` | Xem hồ sơ công khai, quét QR đối chiếu On-chain, gửi phản ánh không cần đăng nhập và tra cứu ticket. |
| **`STAFF`** *(Kỹ thuật viên)* | `BÀN LÀM VIỆC` (5 tab), `LỆNH CÔNG TÁC`, `BẢN ĐỒ`, `SỰ CỐ`, Thông báo, Quét QR thực địa | Mặc định có `CARE_WRITE` và `INCIDENT_RESOLVE`; các quyền khác do Admin cấp. |
| **`ADMIN`** *(Quản trị / Kiểm toán)* | Toàn bộ 5 workspace (`TỔNG QUAN`, `TÀI SẢN CÂY`, `ĐIỀU HÀNH & XE`, `SỰ CỐ`, `KIỂM TOÁN`), Nhân sự, `/admin`, `/verifier` | Mặc định sở hữu đủ 5 quyền: `CARE_WRITE`, `INCIDENT_RESOLVE`, `TREE_FELL_APPROVE`, `EXPORT_REPORT`, `STAFF_MANAGE`. |

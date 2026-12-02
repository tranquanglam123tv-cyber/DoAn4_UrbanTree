# CHƯƠNG 6. MÔ TẢ CHI TIẾT GIAO DIỆN NGƯỜI DÙNG (UI)

> **Dự án:** UrbanTree — Hệ thống Quản lý Cây xanh Đô thị tích hợp QR Code & Blockchain (`DoAn4_UrbanTree`)  
> **Bộ ảnh chụp đính kèm:** 49 hình ảnh (`Hình 10.` – `Hình 58.` trong `DO AN 4.docx` / `tailieu/screens/`).


---

## 6.1. Tổng quan giao diện chung & Trải nghiệm Mobile


### Hình 10. Giao diện Web SPA trên màn hình di động (390x844) với thanh điều hướng bám đáy Bottom Nav Bar

Màn hình trang chủ Web SPA trên thiết bị di động (Mobile UI, kích thước 390×844 pixel) thuộc cổng localhost:3000 giúp Người dân (CITIZEN) thao tác một tay nhanh chóng khi tiếp cận hệ thống từ điện thoại. Chi tiết giao diện được minh họa tại Hình 10.

- **Thanh điều hướng & Đầu trang (Header):** Đầu trang (Header) giữ lại logo URBANTREE bên trái cùng cụm nút biểu tượng Quét QR, chuyển chế độ Sáng/Tối, Chuông thông báo và huy hiệu vai trò "N CITIZEN" bên phải; ngay bên dưới là dải cảnh báo chiến dịch màu cam nhạt "SẮP HOÀN THÀNH" kèm nút "Xử lý ngay".
- **Khu vực nội dung trung tâm (Main Workspace):** Khu vực nội dung chính (Main Workspace) sắp xếp theo một cột dọc gồm nhãn "CỔNG THÔNG TIN CÂY XANH ĐÔ THỊ THÔNG MINH TP. CẦN THƠ", tiêu đề lớn "SỐ HÓA CÂY XANH KIẾN TẠO ĐÔ THỊ XANH BỀN VỮNG", nút chính "Khám Phá Bản Đồ", cặp nút "Phản Ánh Sự Cố Cây" và "Quét Mã QR", cùng thẻ xem trước "RADAR GPS ĐANG KẾT NỐI TRỰC TIẾP" hiển thị số liệu "20 Cây đang theo dõi" (65% sinh trưởng tốt, "13 Khỏe mạnh", "3 Cần xử lý"). Cạnh dưới màn hình cố định thanh điều hướng Bottom Navigation Bar gồm 5 nút: "Trang chủ", "Bản đồ", nút quét QR nổi bật ở trung tâm, "Báo sự cố" và "Của tôi".
- **Chức năng & Luồng thao tác:** Người dân nhấn trực tiếp vào nút Quét QR trung tâm hoặc cụm nút "Khám Phá Bản Đồ", "Phản Ánh Sự Cố Cây" để chuyển thẳng sang bản đồ GIS hoặc biểu mẫu báo sự cố không cần đăng nhập.

![Hình 10. Giao diện Web SPA trên màn hình di động (390x844) với thanh điều hướng bám đáy Bottom Nav Bar](./screens/spa_mobile_citizen.png)
*Hình 10. Giao diện Web SPA trên màn hình di động (390x844) với thanh điều hướng bám đáy Bottom Nav Bar* (`spa_mobile_citizen.png`)


---

## 6.2. Sơ đồ luồng chuyển màn hình (Screen Flow)


### Hình 11. Sơ đồ luồng điều hướng tổng thể giữa các màn hình theo phân quyền vai trò

Hình 11 mô tả kiến trúc điều hướng (Screen Flow Diagram) giữa hai lớp giao diện của hệ thống: 3 cổng tác nghiệp trực tiếp trên Backend (:5001) và toàn bộ hệ thống màn hình, modal, drawer trên ứng dụng Web SPA (:3000) theo từng vai trò người dùng.

- **Diễn giải tuần tự:** Từ điểm bắt đầu "Truy cập UrbanTree", nút quyết định "Điểm truy cập" rẽ sang cổng :5001 (/citizen -> Modal Vé Cứu Hộ SLA 60p P03 -> /admin -> Modal TxHash & Block -> /verifier) và cổng Web SPA :3000 tại "Trang chủ Công cộng (HomeLandingView)". Từ Trang chủ, người dùng có thể mở thẳng "Modal Quét QR (QRScannerModal)", "Bản đồ Số GIS (MapView)", "Sự cố & Tra cứu (IncidentsView)", hoặc đi qua "LoginModal / Header Role Switcher" để rẽ theo 3 phân hệ vai trò: CITIZEN mở "CitizenPortalView"; STAFF mở "StaffWorkstationView" nối tới "IncidentsView", "WorkOrderCenterView", "MapView"; ADMIN mở "DashboardView" liên thông tới "TreeListView", "TreeFormModal", "StaffManagementModal", "BlockchainVerifyView" và mở "Drawer Chi tiết Cây (TreeDetailModal)".

![Hình 11. Sơ đồ luồng điều hướng tổng thể giữa các màn hình theo phân quyền vai trò](./screens/diagram_screen_flow.png)
*Hình 11. Sơ đồ luồng điều hướng tổng thể giữa các màn hình theo phân quyền vai trò* (`diagram_screen_flow.png`)


### Hình 12. Sơ đồ tuần tự nghiệp vụ khép kín Người dân – Quản trị – Blockchain – Kiểm toán viên

Như thể hiện ở Hình 12, sơ đồ tuần tự (Sequence Diagram) chuẩn hóa luồng tương tác khép kín giữa 5 thực thể tham gia: Người dân (/citizen), Ban Quản trị (/admin), Backend API & SQLite, Smart Contract (EVM) và Kiểm toán viên (/verifier).

- **Diễn giải tuần tự:** Quy trình gồm 5 bước tuần tự: (1) Người dân quét mã QR gửi yêu cầu GET /api/trees/:code tới Backend API & SQLite và nhận hồ sơ P01 kèm mã băm SHA-256; (2) Người dân gửi phản ánh sự cố qua POST /api/incidents để được cấp vé INC-ID kèm đồng hồ đếm ngược SLA 60 phút (P03); (3) Ban Quản trị kiểm tra danh sách sự cố A14 và nhấn "Điều phối xe" để Backend cập nhật trạng thái "Đang xử lý"; (4) Ban Quản trị bấm "Nghiệm thu On-chain" gọi POST /api/blockchain/anchor lên Smart Contract (EVM) và nhận về TxHash cùng BlockNumber (Modal A15); (5) Kiểm toán viên nhập Record ID hoặc bấm "Kiểm toán" (GET /api/blockchain/verify/:id) để đối chiếu mã băm SHA-256 từ Smart Contract, trả về kết quả VERIFIED VALID hoặc HASH MISMATCH.

![Hình 12. Sơ đồ tuần tự nghiệp vụ khép kín Người dân – Quản trị – Blockchain – Kiểm toán viên](./screens/diagram_sequence_flow.png)
*Hình 12. Sơ đồ tuần tự nghiệp vụ khép kín Người dân – Quản trị – Blockchain – Kiểm toán viên* (`diagram_sequence_flow.png`)


---

## 6.3. Nhóm màn hình dành cho Người dân (Citizen)


### Hình 13. Giao diện Cổng Người dân (localhost:5001/citizen) hiển thị hồ sơ cây TREE-001, bảo chứng On-chain và form P02

Cổng Người dân tại địa chỉ localhost:5001/citizen (thuộc Backend Portal :5001) được thiết kế theo kích thước Mobile-first cho phép Người dân xem lý lịch cây công khai và gửi phản ánh tức thì khi quét mã QR tại hiện trường. Giao diện thực tế được thể hiện tại Hình 13.

- **Thanh điều hướng & Đầu trang (Header):** Thanh đầu trang màu xanh rừng cố định hiển thị biểu tượng cây, tiêu đề "HỒ SƠ CÂY XANH ĐÔ THỊ", trạng thái "Định danh QR • Blockchain EVM" và nút điều hướng góc phải "Cổng Xác Minh".
- **Khu vực nội dung trung tâm (Main Workspace):** Khu vực nội dung chính chia làm 3 phần theo chiều dọc: Thẻ thông tin cây P01 hiển thị mã "TREE-001", huy hiệu sức khỏe "Tốt", tên "Cây Bàng Đài Loan", địa điểm "Công viên 23/9, Q.1, TP.HCM", "Năm trồng: 2023-01-15", "Lượng hấp thụ CO₂: ~22 kg/năm", "Tọa độ GPS: 10.7684, 106.6934" và khối nền tối "Bảo Chứng Smart Contract" gắn nhãn "ON-CHAIN" cùng mã băm SHA-256 "c27c5cf9..." (chuẩn SHA-256 Canonical, liên kết "Đối soát tính toàn vẹn ->"); bên dưới là dải 3 nút chọn mẫu "Cây 001", "Cây 002", "Cây 003" và biểu mẫu "Phản Ánh Sự Cố Cây Xanh (P02)" gồm các trường "Họ tên người phản ánh", "Số điện thoại tiếp nhận cứu hộ", danh sách chọn "Mức độ nguy hiểm / khẩn cấp" và ô mô tả hiện trạng.
- **Chức năng & Luồng thao tác:** Người dùng có thể chuyển nhanh giữa 3 cây mẫu để kiểm tra dữ liệu động hoặc nhấn nút đỏ "Gửi Báo Cáo Cứu Hộ Ngay" để khởi tạo ticket sự cố và bật modal vé cứu hộ.

![Hình 13. Giao diện Cổng Người dân (localhost:5001/citizen) hiển thị hồ sơ cây TREE-001, bảo chứng On-chain và form P02](./screens/portal_citizen.png)
*Hình 13. Giao diện Cổng Người dân (localhost:5001/citizen) hiển thị hồ sơ cây TREE-001, bảo chứng On-chain và form P02* (`portal_citizen.png`)


### Hình 14. Modal Vé Tiếp Nhận Cứu Hộ Đô Thị P03 (#INC-3) hiển thị đồng hồ đếm ngược SLA 60 phút

Hộp thoại Vé Tiếp Nhận Cứu Hộ Đô Thị (Modal P03) bật lên phủ trên giao diện cổng Người dân (localhost:5001/citizen) ngay sau khi biểu mẫu P02 gửi báo cáo thành công, như minh họa tại Hình 14.

- **Cấu trúc thông tin & Thao tác xử lý:** Hộp thoại tạo hình theo kiểu thẻ vé có khuyết cạnh, phần đầu màu xanh chuyển sắc ghi nhãn "VÉ TIẾP NHẬN CỨU HỘ ĐÔ THỊ (P03)", mã vé nổi bật "#INC-3" và tên đơn vị "Đội Cơ Động Ứng Cứu Khẩn Cấp UrbanTree". Phần thân hiển thị khung cảnh báo "MỤC TIÊU TIẾP CẬN HIỆN TRƯỜNG" với đồng hồ đếm ngược "00:59:59" và nhãn "Ưu tiên: Khẩn cấp", kèm các thông tin đối chiếu "Mã cây định vị: TREE-001", "Thời gian gửi: 21:48", "Người báo & SĐT: Nguyễn Văn An (0912345678)" và dải mã vạch "UT-DISPATCH-VERIFIED-HASH". Chân hộp thoại bố trí 2 nút điều khiển "Đóng" và "Xem Admin".

![Hình 14. Modal Vé Tiếp Nhận Cứu Hộ Đô Thị P03 (#INC-3) hiển thị đồng hồ đếm ngược SLA 60 phút](./screens/portal_citizen_ticket.png)
*Hình 14. Modal Vé Tiếp Nhận Cứu Hộ Đô Thị P03 (#INC-3) hiển thị đồng hồ đếm ngược SLA 60 phút* (`portal_citizen_ticket.png`)


### Hình 15. Toàn cảnh Trang chủ Công cộng Web SPA (HomeLandingView) với Radar GPS 3D, SOP 4 bước, FAQ và Sổ cái A19

Màn hình HomeLandingView là trang đích công cộng mặc định của ứng dụng Web SPA (localhost:3000) dành cho Người dân và khách vãng lai nhằm tra cứu thông tin vận hành, hướng dẫn báo cáo và theo dõi sổ cái minh bạch. Toàn cảnh màn hình được thể hiện tại Hình 15.

- **Thanh điều hướng & Đầu trang (Header):** Thanh điều hướng phía trên hiển thị 4 nút chính ("TRANG CHỦ" đang kích hoạt, "BẢN ĐỒ SỐ", "PHẢN ÁNH SỰ CỐ", "HỒ SƠ CỦA TÔI"), cụm nút QR/Sáng-Tối/Chuông, menu vai trò "CITIZEN" và dải cảnh báo chiến dịch phía dưới.
- **Khu vực nội dung trung tâm (Main Workspace):** Nội dung trung tâm trải dài gồm: vùng Hero với 3 nút tác vụ và mô hình trực quan 3D "RADAR GPS ĐANG KẾT NỐI TRỰC TIẾP"; dải banner tối màu "Hướng Dẫn Gửi Phản Ánh Cây Nguy Hiểm" (không cần đăng nhập); thẻ thông tin đơn vị "Ban Quản Lý Công Viên & Cây Xanh Đô Thị TP. Cần Thơ"; khối 4 thẻ quy trình "Hệ Thống Hoạt Động Như Thế Nào?" (01 Bản Đồ Vị Trí Từng Cây, 02 Mã QR Gắn Trên Thân Cây, 03 Phân Tích Ảnh Thông Minh, 04 Lưu Trữ Minh Bạch, An Toàn); khối "Quy Trình Xử Lý & Cắt Tỉa Kỹ Thuật Thực Địa"; 5 mục accordion "Câu Hỏi Thường Gặp Của Người Dân"; và khối "Sổ Cái Minh Chứng Blockchain A19 Mới Nhất" hiển thị mã hợp đồng "0x71C8...12C8" cùng danh sách giao dịch "TREE_PROFILE" kèm mã TX. Đáy trang là Footer hiển thị chuẩn "SHA-256 Canonical v1".
- **Chức năng & Luồng thao tác:** Người dùng tương tác qua các nút "Khám Phá Bản Đồ", "Phản Ánh Sự Cố Cây", "Quét Mã QR", "Xem hướng dẫn", "Gửi Phản Ánh Ngay" và mở rộng từng câu hỏi FAQ.

![Hình 15. Toàn cảnh Trang chủ Công cộng Web SPA (HomeLandingView) với Radar GPS 3D, SOP 4 bước, FAQ và Sổ cái A19](./screens/spa_home_citizen.png)
*Hình 15. Toàn cảnh Trang chủ Công cộng Web SPA (HomeLandingView) với Radar GPS 3D, SOP 4 bước, FAQ và Sổ cái A19* (`spa_home_citizen.png`)


### Hình 16. Modal Quét mã QR cây xanh (QRScannerModal) hỗ trợ camera trực tiếp, tải ảnh QR và nhập mã công khai

Hộp thoại QRScannerModal xuất hiện khi người dùng nhấn nút biểu tượng QR trên Header, trên Bottom Bar di động hoặc nút "Quét Mã QR" tại Trang chủ Web SPA (:3000), như thể hiện ở Hình 16.

- **Cấu trúc thông tin & Thao tác xử lý:** Đầu hộp thoại hiển thị tiêu đề "Quét Mã QR Cây xanh" kèm nhãn ngữ cảnh "Đang quét với tư cách: Người dân (CITIZEN)" và nút đóng (X). Phần nội dung gồm khung ngắm camera nền tối kèm đường quét xanh lục (nút "Thử lại máy ảnh" khi camera chưa sẵn sàng), nút "Chụp / Chọn ảnh mã QR", khung lưu ý màu vàng nhạt, ô nhập "Hoặc nhập mã công khai" (gợi ý "VÍ DỤ: TREE-001") đi kèm nút "Mở cây" và 4 nút truy cập nhanh trong cụm "Chọn nhanh cây mẫu thử nghiệm" ("TREE-001", "TREE-HB-02", "TREE-HB-03", "TREE-HB-04").

![Hình 16. Modal Quét mã QR cây xanh (QRScannerModal) hỗ trợ camera trực tiếp, tải ảnh QR và nhập mã công khai](./screens/spa_qr_scanner_modal.png)
*Hình 16. Modal Quét mã QR cây xanh (QRScannerModal) hỗ trợ camera trực tiếp, tải ảnh QR và nhập mã công khai* (`spa_qr_scanner_modal.png`)


### Hình 17. Modal Lý lịch cây xanh công cộng (PublicTreeModal) khi quét mã #tree-TREE-001 kèm trạng thái Blockchain VERIFIED

Hộp thoại PublicTreeModal mở ra khi người dân quét mã QR cây xanh (ví dụ đường dẫn #tree-TREE-001) hoặc chọn cây mẫu trong modal quét QR trên Web SPA (:3000), như minh họa tại Hình 17.

- **Cấu trúc thông tin & Thao tác xử lý:** Tiêu đề hộp thoại nền xanh đậm ghi "CỔNG TRA CỨU CÂY XANH CÔNG CỘNG — Cây Bàng Đài Loan #01 [HB-01]" kèm nút đóng (X). Bên trong gồm thanh 2 tab ("Thông tin sinh thái" đang chọn và "Biển số nhôm vật lý"), ảnh minh họa gắn nhãn loài "Bàng Đài Loan", khung địa chỉ "Trước số 12 Đại lộ Hòa Bình" cùng tọa độ "10.036829, 105.782541", 3 ô thông số ("Năm trồng: 2021", "Đường kính: 28 cm", "Chiều cao: 7.5 m"), khối mô tả sinh học ("Tên khoa học: Terminalia mantaly"), thẻ xanh "Bảo chứng Toàn vẹn Blockchain" hiển thị chuỗi Hash và huy hiệu "VERIFIED". Chân hộp thoại có nút hành động đỏ "Báo cáo sự cố hoặc hư hại về cây này".

![Hình 17. Modal Lý lịch cây xanh công cộng (PublicTreeModal) khi quét mã #tree-TREE-001 kèm trạng thái Blockchain VERIFIED](./screens/spa_public_tree_modal.png)
*Hình 17. Modal Lý lịch cây xanh công cộng (PublicTreeModal) khi quét mã #tree-TREE-001 kèm trạng thái Blockchain VERIFIED* (`spa_public_tree_modal.png`)


### Hình 18. Giao diện Gửi Phản ánh Sự cố cây xanh không cần đăng nhập (IncidentsView – chế độ Người dân)

Phân hệ IncidentsView (cổng Web SPA :3000) ở chế độ Người dân cung cấp kênh tiếp nhận phản ánh sự cố cây xanh công cộng 24/7 mà không yêu cầu tạo tài khoản. Chi tiết màn hình được minh họa tại Hình 18.

- **Thanh điều hướng & Đầu trang (Header):** Thanh điều hướng trên cùng đánh dấu tab "PHẢN ÁNH SỰ CỐ" màu đỏ nổi bật; tiêu đề phân hệ "Cổng Tiếp nhận & Tra cứu Sự cố Cây xanh" đi kèm nút chuyển 2 chế độ bên phải ("Cổng Phản ánh Người dân" đang chọn và "Tra cứu theo Mã").
- **Khu vực nội dung trung tâm (Main Workspace):** Chính giữa trang là thẻ biểu mẫu "Gửi Phản ánh Sự cố Cây xanh" (nhãn "Cổng Dịch vụ Đô thị · Tiếp nhận 24/7") gồm các trường: dropdown "Chọn cây xanh liên quan (Nếu có quét mã QR trên cây)", danh sách chọn "Mức độ khẩn cấp *", ô "Mô tả chi tiết sự cố *", ô "Địa chỉ hiện trường *", khung tải lên "Ảnh chụp thực tế hiện trường sự cố", cùng 2 ô "Họ tên người báo (Tùy chọn)" và "Số điện thoại (Nhận tin nhắn)".
- **Chức năng & Luồng thao tác:** Người dùng điền thông tin sự cố và nhấn nút "Gửi phản ánh ngay" màu xanh đậm ở đáy biểu mẫu để hệ thống ghi nhận và cấp mã tra cứu.

![Hình 18. Giao diện Gửi Phản ánh Sự cố cây xanh không cần đăng nhập (IncidentsView – chế độ Người dân)](./screens/spa_incidents_citizen_report.png)
*Hình 18. Giao diện Gửi Phản ánh Sự cố cây xanh không cần đăng nhập (IncidentsView – chế độ Người dân)* (`spa_incidents_citizen_report.png`)


### Hình 19. Giao diện Tra cứu Tiến trình Xử lý Sự cố theo Mã vé INC-XXXXX cho Người dân

Chế độ tra cứu trên phân hệ IncidentsView (Web SPA :3000) cho phép Người dân theo dõi trực tiếp trạng thái xử lý của phản ánh đã gửi thông qua mã vé. Hình 19 thể hiện trạng thái màn hình tra cứu này.

- **Thanh điều hướng & Đầu trang (Header):** Khung tiêu đề "Cổng Tiếp nhận & Tra cứu Sự cố Cây xanh" giữ nguyên bố cục từ tab trước với nút chuyển góc phải đang chọn sang "Tra cứu theo Mã".
- **Khu vực nội dung trung tâm (Main Workspace):** Khu vực trung tâm hiển thị một thẻ duy nhất "Tra cứu Tiến trình Xử lý Sự cố theo Mã" kèm hướng dẫn nhập mã gợi ý (ví dụ INC-84920 hoặc INC-53219), ô nhập liệu định dạng "INC-XXXXX" và nút xác nhận bên cạnh.
- **Chức năng & Luồng thao tác:** Người dùng nhập mã vé vào ô tìm kiếm hoặc nhấn vào các mã gợi ý rồi bấm nút "Tra cứu" để xem tiến trình xử lý sự cố từ cơ quan chức năng.

![Hình 19. Giao diện Tra cứu Tiến trình Xử lý Sự cố theo Mã vé INC-XXXXX cho Người dân](./screens/spa_incidents_citizen_lookup.png)
*Hình 19. Giao diện Tra cứu Tiến trình Xử lý Sự cố theo Mã vé INC-XXXXX cho Người dân* (`spa_incidents_citizen_lookup.png`)


### Hình 20. Giao diện Hồ sơ Công dân Xanh (CitizenPortalView) với thẻ Smart Eco-Pass và tab Lịch sử phản ánh

Phân hệ CitizenPortalView (tab "HỒ SƠ CỦA TÔI" trên Web SPA :3000) quản lý hồ sơ đóng góp sinh thái cá nhân và lịch sử phản ánh của Người dân. Màn hình chính tại tab đầu tiên được minh họa ở Hình 20.

- **Thanh điều hướng & Đầu trang (Header):** Đầu trang đánh dấu tab "HỒ SƠ CỦA TÔI"; thanh breadcrumb "Cổng Dịch Vụ Đô Thị Số / Công Dân Sinh Thái Tây Đô / Hồ Sơ & Phản Ánh Của Tôi" đi kèm 2 nút góc phải "Thẻ QR Công Dân" và "+ Báo Sự Cố Cây".
- **Khu vực nội dung trung tâm (Main Workspace):** Khối thẻ lớn "NFC · SMART ECO-PASS" hiển thị mã định danh "CT-ECO-2026-NGUO", tên "Người dân (Công cộng)", cấp bậc "Cộng Tác Viên Khởi Động", 4 ô chỉ số KPI ("0 ĐIỂM ECO-KARMA", "0 PHẢN ÁNH ĐÃ GỬI", "0 CÂY ĐANG BẢO TRỢ", "0.0 kg CO₂ GIẢM THIỂU") và thanh tiến trình "Mục tiêu tiếp theo: Mầm Xanh Tiên Phong (Hạng Đồng)". Bên dưới bố trí 4 sub-tab (đang chọn "Lịch Sử Phản Ánh Của Tôi"), dải chip lọc trạng thái ("Tất cả (0)", "Đang xử lý (0)", "Đã giải quyết (0)", "Cần làm lại (0)"), ô tìm theo mã INC- và vùng danh sách hiển thị nút "+ Gửi phản ánh sự cố ngay" khi chưa có bản ghi.
- **Chức năng & Luồng thao tác:** Người dân chuyển qua lại giữa 4 sub-tab, lọc lịch sử phản ánh theo trạng thái hoặc mở nhanh Thẻ QR Công Dân.

![Hình 20. Giao diện Hồ sơ Công dân Xanh (CitizenPortalView) với thẻ Smart Eco-Pass và tab Lịch sử phản ánh](./screens/spa_citizen_portal.png)
*Hình 20. Giao diện Hồ sơ Công dân Xanh (CitizenPortalView) với thẻ Smart Eco-Pass và tab Lịch sử phản ánh* (`spa_citizen_portal.png`)


### Hình 21. Modal Thẻ QR Công Dân (CT-ECO-2026-NGUO) dùng để quét điểm danh Ngày hội Trồng cây và đổi quà

Hộp thoại Thẻ QR Công Dân mở ra phủ lên nền màn hình CitizenPortalView (:3000) khi người dân nhấn vào nút "Thẻ QR Công Dân" ở góc trên bên phải phân hệ, như thể hiện ở Hình 21.

- **Cấu trúc thông tin & Thao tác xử lý:** Hộp thoại có nhãn đầu "THẺ CÔNG DÂN XANH TÂY ĐÔ", tên tài khoản "Người dân (Công cộng)", mã định danh "CT-ECO-2026-NGUO" và nút đóng (X). Phần giữa hiển thị mã QR cá nhân màu xanh ngọc trên nền tối viền xanh, kèm dòng chú thích hướng dẫn xuất trình khi tham gia Ngày Hội Trồng Cây Cần Thơ hoặc đổi quà sinh thái tại đối tác xanh, và nút "Đóng thẻ" ở chân hộp thoại.

![Hình 21. Modal Thẻ QR Công Dân (CT-ECO-2026-NGUO) dùng để quét điểm danh Ngày hội Trồng cây và đổi quà](./screens/spa_citizen_qr_modal.png)
*Hình 21. Modal Thẻ QR Công Dân (CT-ECO-2026-NGUO) dùng để quét điểm danh Ngày hội Trồng cây và đổi quà* (`spa_citizen_qr_modal.png`)


### Hình 22. Sub-tab Cây Tôi Đang Theo Dõi trong CitizenPortalView kết nối Bản đồ GIS chọn cây bảo trợ

Trong CitizenPortalView (Web SPA :3000), sub-tab thứ hai giúp Người dân quản lý danh sách các cây xanh quanh khu vực sinh sống đã được đánh dấu theo dõi hoặc bảo trợ. Chi tiết giao diện được trình bày tại Hình 22.

- **Thanh điều hướng & Đầu trang (Header):** Thẻ Smart Eco-Pass và thanh điều hướng 4 sub-tab giữ nguyên phía trên với nút "Cây Tôi Đang Theo Dõi" đang được viền nổi bật.
- **Khu vực nội dung trung tâm (Main Workspace):** Nội dung bên dưới hiển thị khung "Cây Xanh Quanh Nhà Bạn (0)" mang nhãn "CÂY XANH ĐƯỢC BẢO TRỢ BỞI CÔNG DÂN" kèm nút góc phải "Khám phá thêm trên Bản đồ GIS"; khu vực trống hiển thị thông báo hướng dẫn người dân đánh dấu cây để theo dõi lịch tưới nước, tỉa cành và bóng mát.
- **Chức năng & Luồng thao tác:** Người dùng nhấn nút "Khám phá thêm trên Bản đồ GIS" hoặc nút trung tâm "Mở Bản đồ GIS để chọn cây quan tâm" để chuyển tới bản đồ số.

![Hình 22. Sub-tab Cây Tôi Đang Theo Dõi trong CitizenPortalView kết nối Bản đồ GIS chọn cây bảo trợ](./screens/spa_citizen_trees_tab.png)
*Hình 22. Sub-tab Cây Tôi Đang Theo Dõi trong CitizenPortalView kết nối Bản đồ GIS chọn cây bảo trợ* (`spa_citizen_trees_tab.png`)


### Hình 23. Sub-tab Huy Hiệu & Đổi Quà Sinh Thái với bộ 6 danh hiệu cộng đồng và gian hàng đổi Eco-Points

Sub-tab "Huy Hiệu & Đổi Quà Sinh Thái" thuộc CitizenPortalView (Web SPA :3000) trình bày hệ thống gamification khuyến khích Người dân tham gia giám sát và bảo vệ cây xanh đô thị, như thể hiện ở Hình 23.

- **Thanh điều hướng & Đầu trang (Header):** Thanh 4 sub-tab đánh dấu viền vàng cam tại mục "Huy Hiệu & Đổi Quà Sinh Thái (4 Đã mở)" nằm ngay dưới thẻ Smart Eco-Pass.
- **Khu vực nội dung trung tâm (Main Workspace):** Khu vực chính gồm hai khối lớn: khối trên "HỆ THỐNG DANH HIỆU SINH THÁI TÂY ĐÔ — Bộ Sưu Tập Huy Hiệu Của Bạn" trưng bày lưới 6 thẻ huy hiệu kèm điều kiện và điểm thưởng ("Mầm Xanh Tiên Phong" +100, "Vệ Binh Rừng Phố" +250, "Đại Sứ Môi Trường Tây Đô" +500, "Bàn Tay Xanh Nghĩa Tình" +150, "Mắt Thần Mùa Mưa Bão" +300, "Công Dân Web3 Tiên Phong" +100); khối dưới nền xanh tối "GIAN HÀNG ĐỔI QUÀ CÔNG DÂN XANH — Đổi Điểm Eco-Points Lấy Quà Tặng Sinh Thái" hiển thị số dư hiện tại ("0 Eco-Points") và 3 thẻ phần quà ("Gói Hạt Giống Hoa Chuông Vàng Mini" 150 điểm, "Thẻ Xe Buýt Điện Cần Thơ 1 Tháng" 300 điểm, "Bằng Khen Công Dân Xanh Danh Dự" 500 điểm).
- **Chức năng & Luồng thao tác:** Người dùng theo dõi tiến độ từng huy hiệu và bấm nút "Đổi quà" (hoặc "Cần thêm điểm" khi chưa đủ điều kiện) tương ứng với số dư điểm Eco-Points.

![Hình 23. Sub-tab Huy Hiệu & Đổi Quà Sinh Thái với bộ 6 danh hiệu cộng đồng và gian hàng đổi Eco-Points](./screens/spa_citizen_badges_tab.png)
*Hình 23. Sub-tab Huy Hiệu & Đổi Quà Sinh Thái với bộ 6 danh hiệu cộng đồng và gian hàng đổi Eco-Points* (`spa_citizen_badges_tab.png`)


### Hình 24. Sub-tab Minh Bạch Blockchain giải thích 3 cam kết On-chain phục vụ dân sinh

Sub-tab thứ tư "Minh Bạch Blockchain" trong CitizenPortalView (Web SPA :3000) cung cấp thông tin giải thích cơ chế chống tẩy xóa dữ liệu bằng Smart Contract cho Người dân. Nội dung giao diện được thể hiện tại Hình 24.

- **Thanh điều hướng & Đầu trang (Header):** Thanh 4 sub-tab đang kích hoạt tab "Minh Bạch Blockchain" với viền xanh ngọc nổi bật.
- **Khu vực nội dung trung tâm (Main Workspace):** Khu vực trung tâm hiển thị khối "CÔNG NGHỆ CHUỖI KHỐI PHỤC VỤ DÂN SINH — Tại Sao Phản Ánh Của Bạn Cần Được Lưu On-Chain?" gồm 3 thẻ cam kết ngang hàng ("Tuyệt Đối Không Thể Xóa Vé", "Thời Gian Thực Khách Quan", "Minh Bạch Ngân Sách Duy Tu") và dải thông tin phía dưới hiển thị địa chỉ hợp đồng thông minh "0x71C829e04812a99182C89E901F29b80" kèm nhãn "EVM Compatible · SHA-256 v1.0".
- **Chức năng & Luồng thao tác:** Người dùng xem các cam kết minh bạch và đối chiếu địa chỉ hợp đồng thông minh đã triển khai của hệ thống.

![Hình 24. Sub-tab Minh Bạch Blockchain giải thích 3 cam kết On-chain phục vụ dân sinh](./screens/spa_citizen_transparency_tab.png)
*Hình 24. Sub-tab Minh Bạch Blockchain giải thích 3 cam kết On-chain phục vụ dân sinh* (`spa_citizen_transparency_tab.png`)


---

## 6.4. Nhóm màn hình dành cho Ban Quản trị (Admin)


### Hình 25. Giao diện Cổng Điều phối Sự cố & Cứu hộ Ban Quản trị (localhost:5001/admin) với 4 KPI và bảng sự cố A14

Cổng Điều phối Ban Quản trị tại localhost:5001/admin (Backend Portal) hỗ trợ Quản trị viên tiếp nhận danh sách sự cố hiện trường theo thời gian thực, điều phối xe cơ giới và thực hiện nghiệm thu On-chain. Chi tiết giao diện được minh họa tại Hình 25.

- **Thanh điều hướng & Đầu trang (Header):** Thanh điều hướng nền xanh đậm hiển thị tiêu đề "TRUNG TÂM ĐIỀU PHỐI CÂY XANH (A14)", huy hiệu "DISPATCH LIVE" và 2 nút chuyển nhanh góc phải gồm "Cổng Người Dân (P01)" và "Cổng Đối Soát (A19)".
- **Khu vực nội dung trung tâm (Main Workspace):** Khu vực trung tâm gồm 4 thẻ KPI xếp hàng ngang ("TỔNG SỐ PHẢN ÁNH: 3", "CHỜ XỬ LÝ: 3", "ĐANG ĐIỀU PHỐI: 0", "NGHIỆM THU ON-CHAIN: 0") và bảng "Danh Sách Sự Cố Cần Điều Phối Hiện Trường (A14)" gồm 7 cột: "MÃ VÉ", "MÃ CÂY", "NGƯỜI BÁO", "MÔ TẢ HIỆN TRẠNG", "MỨC ĐỘ", "TRẠNG THÁI", "THAO TÁC ADMIN". Các dòng #INC-3, #INC-2, #INC-1 hiển thị mã cây "TREE-001", thông tin người báo đã che một phần SĐT, mức độ "Khẩn cấp" / "Cao" và trạng thái "Chờ xử lý".
- **Chức năng & Luồng thao tác:** Quản trị viên bấm nút "Làm mới danh sách" để cập nhật dữ liệu mới hoặc bấm "Điều phối xe" tại cột thao tác để chuyển trạng thái xử lý.

![Hình 25. Giao diện Cổng Điều phối Sự cố & Cứu hộ Ban Quản trị (localhost:5001/admin) với 4 KPI và bảng sự cố A14](./screens/portal_admin.png)
*Hình 25. Giao diện Cổng Điều phối Sự cố & Cứu hộ Ban Quản trị (localhost:5001/admin) với 4 KPI và bảng sự cố A14* (`portal_admin.png`)


### Hình 26. Modal Nghiệm thu & Bảo chứng Blockchain On-chain (#modal-onchain) trên cổng Admin với 4 bước xác nhận TxHash

Hộp thoại Nghiệm Thu & Bảo Chứng Blockchain bật lên phủ mờ trên giao diện Cổng Điều phối (localhost:5001/admin) khi Quản trị viên thực hiện nghiệm thu On-chain hoặc xem lại mã giao dịch một sự cố, như thể hiện ở Hình 26.

- **Cấu trúc thông tin & Thao tác xử lý:** Tiêu đề hộp thoại ghi "Nghiệm Thu & Bảo Chứng Blockchain" kèm nút đóng (X). Phần nội dung liệt kê 4 bước đã xác nhận hoàn tất: "1. Chuẩn hóa Canonical JSON: INCIDENT_REPORT", "2. Tính toán dấu SHA-256: Matched 100%", "3. Ký số ví Quản trị viên: 0xf39Fd6e...92266", và dải nền xanh "4. Trạng thái giao dịch: CONFIRMED (Block #2)". Bên dưới là khung nền tối "MÃ GIAO DỊCH (TRANSACTION HASH)" hiển thị chuỗi TxHash kèm nút sao chép; chân hộp thoại gồm 2 nút "Đóng" và "Sang Cổng Đối Soát (A19)".

![Hình 26. Modal Nghiệm thu & Bảo chứng Blockchain On-chain (#modal-onchain) trên cổng Admin với 4 bước xác nhận TxHash](./screens/portal_admin_onchain_modal.png)
*Hình 26. Modal Nghiệm thu & Bảo chứng Blockchain On-chain (#modal-onchain) trên cổng Admin với 4 bước xác nhận TxHash* (`portal_admin_onchain_modal.png`)


### Hình 27. Giao diện Dashboard thống kê vĩ mô Admin (DashboardView) với 5 thẻ KPI drill-down và biểu đồ sức khỏe

Màn hình DashboardView (tab "TỔNG QUAN" trên Web SPA :3000) là bảng điều khiển trung tâm dành cho Quản trị viên (ADMIN) để giám sát tổng thể hệ sinh thái cây xanh và truy vết nhanh các vấn đề cần xử lý. Giao diện được thể hiện tại Hình 27.

- **Thanh điều hướng & Đầu trang (Header):** Header hiển thị 5 tab điều hướng của Admin ("TỔNG QUAN" đang chọn, "TÀI SẢN CÂY", "ĐIỀU HÀNH & XE", "SỰ CỐ", "KIỂM TOÁN") và hồ sơ tài khoản "Đặng Thế Thuận · ADMIN".
- **Khu vực nội dung trung tâm (Main Workspace):** Vùng nội dung gồm Banner xanh đậm "Hệ thống Giám sát & Quản lý Cây xanh" chứa 4 nút tác vụ nhanh ("+ Thêm cây mới", "Ghi chăm sóc", nút xuất báo cáo A4 và nút quản lý nhân sự); hàng 5 thẻ KPI drill-down ("Tổng cây xanh: 20", "Tỷ lệ xanh tốt: 65%", "Cây cần chăm sóc: 3", "Sự cố đang xử lý: 3", "Bản ghi Blockchain: 20"); lưới 2 cột gồm khối "Hiện trạng Sức khỏe" ("Tốt: 13 cây", "Bình thường: 4 cây", "Kém: 2 cây", "Nguy cấp: 1 cây", liên kết "QĐ 1999/QĐ-UBND" và "Xem trên bản đồ") bên cạnh khối "Sự cố & Phản ánh" (liệt kê "INC-29811", "INC-61757", "INC-84261" với nút "Xử lý"); khối "Cây Xanh Đô Thị Nổi Bật" và 3 khối thu gọn ở cuối trang.
- **Chức năng & Luồng thao tác:** Quản trị viên bấm trực tiếp vào từng thẻ KPI hoặc nút "Xử lý", "Xem danh sách ->" để điều hướng có lọc sẵn tới danh mục cây hoặc sự cố.

![Hình 27. Giao diện Dashboard thống kê vĩ mô Admin (DashboardView) với 5 thẻ KPI drill-down và biểu đồ sức khỏe](./screens/spa_admin_dashboard.png)
*Hình 27. Giao diện Dashboard thống kê vĩ mô Admin (DashboardView) với 5 thẻ KPI drill-down và biểu đồ sức khỏe* (`spa_admin_dashboard.png`)


### Hình 28. Các khối biểu đồ mở rộng Phân Loại Cây & Lợi Ích Môi Trường và Biểu Đồ Chăm Sóc 7 Ngày trên DashboardView

Khi mở rộng các khối phân tích chuyên sâu ở phần dưới màn hình DashboardView (Web SPA :3000), Quản trị viên theo dõi được cơ cấu độ tuổi cây và giá trị môi trường ước tính. Hình 28 minh họa hai khối biểu đồ khi đã mở rộng.

- **Thanh điều hướng & Đầu trang (Header):** Màn hình giữ nguyên khung thanh điều hướng Admin phía trên và vị trí cuộn tới phần cuối của DashboardView.
- **Khu vực nội dung trung tâm (Main Workspace):** Khối thứ nhất "Phân Loại Cây & Lợi Ích Môi Trường" chia 2 phần rõ rệt: "PHÂN LOẠI THEO KÍCH THƯỚC" gồm 3 thẻ ("0 Cây cổ thụ", "3 Trưởng thành", "0 Mới trồng") và "ƯỚC TÍNH GIÁ TRỊ SINH THÁI HÀNG NĂM" gồm 3 thẻ ("0.72 tấn Tổng sinh khối", "0.06 tấn CO₂ hấp thụ", "0.04 tấn Oxy tạo ra"). Khối thứ hai bên dưới là "Biểu Đồ Chăm Sóc 7 Ngày Qua" có 2 nút chuyển chế độ xem ("Theo ngày", "Theo công việc") và liên kết góc phải "Xem sổ chăm sóc".
- **Chức năng & Luồng thao tác:** Quản trị viên thu gọn/mở rộng từng khối accordion, chuyển đổi chế độ xem biểu đồ theo ngày hoặc loại công việc.

![Hình 28. Các khối biểu đồ mở rộng Phân Loại Cây & Lợi Ích Môi Trường và Biểu Đồ Chăm Sóc 7 Ngày trên DashboardView](./screens/spa_dashboard_charts.png)
*Hình 28. Các khối biểu đồ mở rộng Phân Loại Cây & Lợi Ích Môi Trường và Biểu Đồ Chăm Sóc 7 Ngày trên DashboardView* (`spa_dashboard_charts.png`)


### Hình 29. Modal Bản in Báo cáo Hành chính khổ A4 trình Sở Xây Dựng TP. Cần Thơ tổng hợp cây xanh và môi trường

Hộp thoại xem trước Bản in Báo cáo Hành chính khổ A4 bật lên trên nền DashboardView (:3000) khi Quản trị viên nhấn nút biểu tượng tài liệu ở Banner trên cùng, như thể hiện ở Hình 29.

- **Cấu trúc thông tin & Thao tác xử lý:** Đầu modal hiển thị tiêu đề "Bản In Báo Cáo Sở Xây Dựng TP. Cần Thơ" (ghi chú "Khổ chuẩn A4"), nút xanh dương "In / Lưu PDF" và nút đóng (X). Thân bản in trình bày theo thể thức văn bản hành chính gồm Quốc hiệu Tiêu ngữ, đơn vị "ỦY BAN NHÂN DÂN TP. CẦN THƠ / SỞ XÂY DỰNG TP. CẦN THƠ", ngày lập "Cần Thơ, ngày 1 tháng 12 năm 2026", tiêu đề "BÁO CÁO TỔNG HỢP QUẢN LÝ CÂY XANH ĐÔ THỊ & SỰ CỐ HIỆN TRƯỜNG" và 3 mục số liệu: "I. PHÂN LOẠI CÂY XANH (TỔNG: 20 CÂY)" (Mới trồng: 0, Trưởng thành: 11, Cổ thụ: 9), "II. XỬ LÝ SỰ CỐ" (Tổng: 3, Khẩn cấp: 2, Đúng hạn: 0%, Đã xong: 0) và "III. GIÁ TRỊ MÔI TRƯỜNG ƯỚC TÍNH" (Khối lượng gỗ: 26.64 tấn, CO₂ hấp thụ: 2.20 tấn/năm, Oxy tạo ra: 1.60 tấn/năm).

![Hình 29. Modal Bản in Báo cáo Hành chính khổ A4 trình Sở Xây Dựng TP. Cần Thơ tổng hợp cây xanh và môi trường](./screens/spa_admin_report_a4.png)
*Hình 29. Modal Bản in Báo cáo Hành chính khổ A4 trình Sở Xây Dựng TP. Cần Thơ tổng hợp cây xanh và môi trường* (`spa_admin_report_a4.png`)


### Hình 30. Modal Quản lý Nhân sự & Phân quyền Kỹ thuật viên (StaffManagementModal) theo địa bàn và tổ đội

Hộp thoại StaffManagementModal xuất hiện đè lên nền DashboardView (:3000) khi Quản trị viên nhấn nút biểu tượng nhóm nhân sự tại Banner Dashboard hoặc trong Menu Profile, như minh họa tại Hình 30.

- **Cấu trúc thông tin & Thao tác xử lý:** Đầu hộp thoại hiển thị "Quản Lý Nhân Sự & Phân Quyền KTV" gắn nhãn "ADMIN ONLY", 4 thẻ đếm nhân sự ("Kỹ thuật viên: 2 ca trực", "Đang hiện trường: 1 KTV", "Quản trị viên: 1", "Cư dân & CTV: 0"), thanh 2 tab ("Danh Sách & Điều Hành (3)", "Nhập File Excel / CSV") và nút xanh "+ Thêm Nhân Viên Mới". Bên dưới gồm ô tìm kiếm, bộ lọc chip vai trò ("Tất cả (3)", "KTV (2)", "Admin (1)", "Cư dân (0)"), 4 dropdown lọc địa bàn/tổ đội/trạng thái và bảng danh sách 6 cột ("HỌ TÊN & TÀI KHOẢN", "VAI TRÒ", "ĐỊA BÀN PHỤ TRÁCH", "PHÒNG BAN & TỔ ĐỘI", "TRẠNG THÁI CÔNG TÁC", "ĐIỀU PHỐI & THAO TÁC") kèm nút "Đóng Cửa Sổ" ở chân hộp thoại.

![Hình 30. Modal Quản lý Nhân sự & Phân quyền Kỹ thuật viên (StaffManagementModal) theo địa bàn và tổ đội](./screens/spa_staff_management.png)
*Hình 30. Modal Quản lý Nhân sự & Phân quyền Kỹ thuật viên (StaffManagementModal) theo địa bàn và tổ đội* (`spa_staff_management.png`)


### Hình 31. Giao diện Quản lý Danh mục Cây xanh (TreeListView) ở chế độ Lưới thẻ kèm bộ lọc kỹ thuật lâm sinh và ISA TRAQ

Phân hệ TreeListView (tab "TÀI SẢN CÂY" trên Web SPA :3000) hỗ trợ Quản trị viên quản lý toàn bộ hồ sơ cây xanh đô thị, được thể hiện ở chế độ Lưới thẻ tại Hình 31.

- **Thanh điều hướng & Đầu trang (Header):** Trên thanh điều hướng, tab "TÀI SẢN CÂY" được kích hoạt cùng cặp nút chuyển "BẢNG | BẢN ĐỒ" (đang chọn BẢNG). Tiêu đề khu vực "Hồ Sơ Cây Xanh & Quản Lý Tuyến Phố" đi kèm nút "Radar GPS Cây Gần Nhất", cụm chuyển 3 chế độ (Tuyến Phố, Lưới thẻ đang chọn, Bảng dữ liệu) và nút "+ Thêm cây".
- **Khu vực nội dung trung tâm (Main Workspace):** Khối bộ lọc gồm 3 hàng: ô tìm kiếm theo mã tuyến [HB-01]/số nhà/đường phố và 3 dropdown (Toàn quốc, Tất cả địa phương (5), Tất cả tuyến đường (11)); hàng bộ lọc lâm sinh (loài cây, chiều cao, đường kính, sức khỏe, kỳ cắt tỉa); hàng bộ lọc rủi ro ("Rủi ro ISA TRAQ", "Góc nghiêng thân", "Rỗng thân Arbotom") cùng bộ đếm "20/20 cây". Phía dưới là lưới thẻ 3 cột hiển thị từng cây với mã tuyến [HB-01], mã QR TREE-001, badge trạng thái (GOOD/FAIR/POOR/CRITICAL), địa chỉ cột mốc, Đường kính, Chiều cao và Kỳ cắt tỉa.
- **Chức năng & Luồng thao tác:** Quản trị viên bấm nút "Biển số nhôm" hoặc biểu tượng chăm sóc/chỉnh sửa ở góc thẻ, hoặc nhấn trực tiếp vào thẻ để mở Drawer Chi tiết cây.

![Hình 31. Giao diện Quản lý Danh mục Cây xanh (TreeListView) ở chế độ Lưới thẻ kèm bộ lọc kỹ thuật lâm sinh và ISA TRAQ](./screens/spa_admin_trees.png)
*Hình 31. Giao diện Quản lý Danh mục Cây xanh (TreeListView) ở chế độ Lưới thẻ kèm bộ lọc kỹ thuật lâm sinh và ISA TRAQ* (`spa_admin_trees.png`)


### Hình 32. Giao diện Quản lý Cây xanh theo Tuyến Phố (Corridor Grouping) với cột mốc số nhà và xuất Bảng Kê Tuyến A4

Chế độ Tuyến Phố trên màn hình TreeListView (:3000) nhóm các cây xanh theo từng trục đường đô thị để Ban Quản trị theo dõi đồng bộ theo dãy cây. Chi tiết bố cục được minh họa ở Hình 32.

- **Thanh điều hướng & Đầu trang (Header):** Cụm chuyển chế độ góc phải khu vực tiêu đề đang chọn nút "Tuyến Phố" nền trắng viền nổi bật.
- **Khu vực nội dung trung tâm (Main Workspace):** Nội dung bên dưới tổ chức thành từng khung tuyến đường riêng biệt (như "Công viên Tao Đàn", "Phố đi bộ Nguyễn Huệ"), mỗi khung tuyến hiển thị phạm vi mã tuyến, số lượng cây (badge "1 Cây Trên Dãy"), nút xanh "Bảng Kê Tuyến (A4)" và các thẻ chi tiết từng cây bên trong ("[TREE-003] Cây Lim Xẹt #3 FAIR", cột mốc số nhà, tọa độ GPS, Đk/Cao/Trồng, kỳ cắt tỉa, độ nghiêng, độ rỗng và chỉ số "ISA: LOW").
- **Chức năng & Luồng thao tác:** Người quản lý bấm "Bảng Kê Tuyến (A4)" để in bảng kê theo từng tuyến hoặc nhấn nút "Biển số nhôm" và "Chăm sóc" trên từng thẻ cây.

![Hình 32. Giao diện Quản lý Cây xanh theo Tuyến Phố (Corridor Grouping) với cột mốc số nhà và xuất Bảng Kê Tuyến A4](./screens/spa_trees_corridor.png)
*Hình 32. Giao diện Quản lý Cây xanh theo Tuyến Phố (Corridor Grouping) với cột mốc số nhà và xuất Bảng Kê Tuyến A4* (`spa_trees_corridor.png`)


### Hình 33. Giao diện Quản lý Cây xanh ở chế độ Bảng dữ liệu mật độ cao (table) hiển thị trạng thái On-chain CONFIRMED

Chế độ Bảng dữ liệu (Table View) của TreeListView (Web SPA :3000) phục vụ rà soát nhanh hàng loạt cây xanh trên một màn hình mật độ cao. Hình 33 thể hiện cấu trúc bảng dữ liệu thực tế.

- **Thanh điều hướng & Đầu trang (Header):** Trên cụm chuyển đổi chế độ bên phải nút "Radar GPS Cây Gần Nhất", biểu tượng danh sách bảng ngoài cùng bên phải đang ở trạng thái kích hoạt.
- **Khu vực nội dung trung tâm (Main Workspace):** Bên dưới khối bộ lọc 3 hàng là bảng dữ liệu gồm 7 cột: "MÃ TUYẾN & QR", "TÊN & LOÀI CÂY", "CỘT MỐC SỐ NHÀ (TUYẾN PHỐ)", "SỨC KHỎE", "KÍCH THƯỚC", "ON-CHAIN", và "THAO TÁC". Các dòng hiển thị mã thẻ tối màu ([TREE-003], [TREE-002], [TREE-001]), trạng thái sức khỏe ("FAIR", "GOOD"), thông số Đk/Cao kèm lịch cắt tỉa và cột On-chain hiển thị màu xanh "CONFIRMED".
- **Chức năng & Luồng thao tác:** Người dùng nhấn nút "Xem" hoặc "Chăm sóc" ở cột Thao tác (hoặc nhấp vào dòng) để mở ngăn trượt chi tiết hay ghi nhận nhật ký chăm sóc.

![Hình 33. Giao diện Quản lý Cây xanh ở chế độ Bảng dữ liệu mật độ cao (table) hiển thị trạng thái On-chain CONFIRMED](./screens/spa_trees_table.png)
*Hình 33. Giao diện Quản lý Cây xanh ở chế độ Bảng dữ liệu mật độ cao (table) hiển thị trạng thái On-chain CONFIRMED* (`spa_trees_table.png`)


### Hình 34. Modal Thêm Cây Mới & Chuẩn hóa Thực địa (TreeFormModal) tích hợp Radar GPS Auto-Detect và Thông tư 20/2020

Hộp thoại TreeFormModal xuất hiện trên màn hình Quản trị (DashboardView hoặc TreeListView) khi Quản trị viên nhấn nút "+ Thêm cây mới" / "+ Thêm cây", như thể hiện ở Hình 34.

- **Cấu trúc thông tin & Thao tác xử lý:** Tiêu đề hộp thoại ghi "Thêm Cây Mới & Chuẩn Hóa Thực Địa" (nhãn "Smart GIS 4.0") với 2 tab chuyển: "Thêm Đơn Lẻ & Khớp GPS Thực Địa (10s/cây)" và "Nhập Hàng Loạt Từ Tuyến Phố / Excel (Bulk Import)". Khối trên cùng là khung xanh Radar GPS có nút "Lấy vị trí GPS của tôi". Biểu mẫu nhập liệu gồm các trường: "1. Chọn Tuyến Phố / Corridor *", "2. Mã Tuyến Phố (Street Code) *" tự gợi ý "HB-06", "3. Loài cây *", checkbox cây phát sinh xen kẽ, "Tên hiển thị cây *", "Cột mốc số nhà *", "Địa chỉ hành chính *", cặp tọa độ "Vĩ độ (Latitude)" / "Kinh độ (Longitude)" kèm 5 nút chọn nhanh địa điểm Cần Thơ, "Hiện trạng", "Đường kính (cm)", "Chiều cao (m)" và khối phân cấp tự động theo "Thông tư 20/2020/TT-BXD" hiển thị "CÂY LOẠI 2 (TRƯỞNG THÀNH)".

![Hình 34. Modal Thêm Cây Mới & Chuẩn hóa Thực địa (TreeFormModal) tích hợp Radar GPS Auto-Detect và Thông tư 20/2020](./screens/spa_tree_form_modal.png)
*Hình 34. Modal Thêm Cây Mới & Chuẩn hóa Thực địa (TreeFormModal) tích hợp Radar GPS Auto-Detect và Thông tư 20/2020* (`spa_tree_form_modal.png`)


### Hình 35. Drawer Chi tiết Cây xanh (TreeDetailModal) tab Thông tin thực địa hiển thị đánh giá rủi ro ISA TRAQ và chuẩn RPZ BS 5837

Ngăn trượt cạnh phải TreeDetailModal (Slide-over Drawer) mở ra đè lên nửa phải màn hình TreeListView khi Quản trị viên chọn một cây (trong ảnh là "[HB-01] Cây Bàng Đài Loan #01 GOOD"), như minh họa tại Hình 35.

- **Cấu trúc thông tin & Thao tác xử lý:** Đầu ngăn trượt hiển thị mã "[HB-01]", tên cây, trạng thái "GOOD", địa chỉ, nút QR/Sửa/Đóng (X) và dải 5 tab: "Thông tin thực địa" (đang chọn), "Biển số nhôm", "Nhật ký chăm sóc (1)", "Sự cố (0)" và "Xác minh Blockchain". Tab đầu hiển thị ảnh cây, vị trí & tọa độ ("10.036829, 105.782541"), thông số "Đường kính: 28 cm", "Chiều cao: 7.5 m", "Năm trồng: 2021-03-15", ghi chú sinh học, khối liên kết "Biển Số Nhôm Đóng Thân Cây (Mở biển ->)" và khung "Đánh Giá Rủi Ro ISA TRAQ Quốc Tế" ("Điểm rủi ro: 3/12 LOW" chia 3 chỉ số "Góc nghiêng thân 0° An toàn", "Rỗng thân Arbotom 0% Thân đặc", "Tổn thương bộ rễ BS 5837"). Chân ngăn trượt có nút "Xem giao diện người dân khi quét QR", "Ghi chăm sóc" và "Thẻ QR".

![Hình 35. Drawer Chi tiết Cây xanh (TreeDetailModal) tab Thông tin thực địa hiển thị đánh giá rủi ro ISA TRAQ và chuẩn RPZ BS 5837](./screens/spa_tree_detail.png)
*Hình 35. Drawer Chi tiết Cây xanh (TreeDetailModal) tab Thông tin thực địa hiển thị đánh giá rủi ro ISA TRAQ và chuẩn RPZ BS 5837* (`spa_tree_detail.png`)


### Hình 36. Tab Mô phỏng Biển số nhôm đóng thân cây (DigitalAlloyTag) trong Drawer Chi tiết Cây đối chiếu tọa độ GNSS RTK

Nội dung tab "Biển số nhôm" bên trong ngăn trượt TreeDetailModal xuất hiện khi người dùng nhấn chọn tab thứ hai của cây "[TREE-003] Cây Lim Xẹt #3 FAIR", như thể hiện tại Hình 36.

- **Cấu trúc thông tin & Thao tác xử lý:** Phía trên hiển thị hộp thông báo màu vàng nhạt giải thích "Mô phỏng Biển Nhôm Đóng Thân Cây Thực Tế" giúp đối chiếu số hiệu, mã QR và cột mốc ngoài hiện trường. Chính giữa là bản mô phỏng tấm biển kim loại 4 đinh tán góc ghi "UBND THÀNH PHỐ CẦN THƠ / SỞ XÂY DỰNG · CHI CỤC CÂY XANH", huy hiệu "ON-CHAIN", mã hiệu "[TREE-003]", tên "Cây Lim Xẹt #3 #TREE-003", nhãn "Cây Trưởng Thành Loại 2", mã QR vuông bên phải, "CỘT MỐC THỰC ĐỊA: Công viên Tao Đàn", "TỌA ĐỘ GNSS: 10.775800° N, 106.691200° E (RTK < 0.05m)" và chân biển ghi "NĂM: 2021 | Đ.KÍNH: 38cm | CAO: 8m | TRẠNG THÁI: FAIR". Bên dưới có 2 nút điều khiển "Sao chép mã" và "In biển nhôm (10x15cm)".

![Hình 36. Tab Mô phỏng Biển số nhôm đóng thân cây (DigitalAlloyTag) trong Drawer Chi tiết Cây đối chiếu tọa độ GNSS RTK](./screens/spa_tree_alloy_tag.png)
*Hình 36. Tab Mô phỏng Biển số nhôm đóng thân cây (DigitalAlloyTag) trong Drawer Chi tiết Cây đối chiếu tọa độ GNSS RTK* (`spa_tree_alloy_tag.png`)


### Hình 37. Tab Nhật ký chăm sóc trong Drawer Chi tiết Cây (TREE-001) hiển thị lượt cắt tỉa, xe thang và vật tư sử dụng

Nội dung tab "Nhật ký chăm sóc (1)" bên trong ngăn trượt TreeDetailModal khi chọn cây "[TREE-001] Cây Bàng Đài Loan #1 GOOD", như minh họa ở Hình 37.

- **Cấu trúc thông tin & Thao tác xử lý:** Phần đầu vùng tab hiển thị tiêu đề "Lịch sử chăm sóc thực tế" cùng nút xanh "+ Ghi chăm sóc mới" bên phải. Bên dưới liệt kê thẻ bản ghi "PRUNING" thực hiện ngày "15/10/2026" gồm nội dung "Đã cắt tỉa cành khô sà thấp, tạo thông thoáng tán lá đón mùa mưa bão.", khung chi tiết ghi nhận "Cơ giới: Xe thang tự hành 18m & Cưa xích Stihl MS-194T trên cao", "Vật tư: Keo liền sẹo cây Tree Seal & Sơn vôi sát trùng gốc", tên "Nhân viên: Trần Quang Lâm" và nhãn thay đổi trạng thái "FAIR -> GOOD".

![Hình 37. Tab Nhật ký chăm sóc trong Drawer Chi tiết Cây (TREE-001) hiển thị lượt cắt tỉa, xe thang và vật tư sử dụng](./screens/spa_tree_care_tab.png)
*Hình 37. Tab Nhật ký chăm sóc trong Drawer Chi tiết Cây (TREE-001) hiển thị lượt cắt tỉa, xe thang và vật tư sử dụng* (`spa_tree_care_tab.png`)


### Hình 38. Tab Sự cố trong Drawer Chi tiết Cây theo dõi các phản ánh liên quan trực tiếp tới gốc cây

Nội dung tab "Sự cố (0)" bên trong ngăn trượt TreeDetailModal khi kiểm tra các ticket phản ánh gắn trực tiếp với gốc cây "[TREE-001] Cây Bàng Đài Loan #1", như thể hiện tại Hình 38.

- **Cấu trúc thông tin & Thao tác xử lý:** Vùng tab được đánh dấu viền xanh tại mục "Sự cố (0)", hiển thị tiêu đề "Sự cố liên quan cây này" và thông báo trạng thái "Không có sự cố nào được ghi nhận." khi gốc cây không tồn tại phản ánh đang gắn mã cây.

![Hình 38. Tab Sự cố trong Drawer Chi tiết Cây theo dõi các phản ánh liên quan trực tiếp tới gốc cây](./screens/spa_tree_incidents_tab.png)
*Hình 38. Tab Sự cố trong Drawer Chi tiết Cây theo dõi các phản ánh liên quan trực tiếp tới gốc cây* (`spa_tree_incidents_tab.png`)


### Hình 39. Tab Xác minh Blockchain trong Drawer Chi tiết Cây tích hợp kịch bản Diễn tập Tamper Simulation

Nội dung tab thứ năm "Xác minh Blockchain" bên trong ngăn trượt TreeDetailModal (hồ sơ "[TREE-003] Cây Lim Xẹt #3 FAIR"), như minh họa tại Hình 39.

- **Cấu trúc thông tin & Thao tác xử lý:** Bên trên là khối "Bảo chứng Toàn vẹn Dữ liệu" gắn nhãn "EVM Local Contract", hiển thị chuỗi "Data Hash (SHA-256): c27c5cf9b764e51e6ee1c7b5faad054317efd44e92fa91b0be3f75e533901b70", "Tx Hash: Chưa ghi nhận" và nút xanh "Kiểm tra tính toàn vẹn". Bên dưới là hộp màu vàng nhạt "Kịch bản Diễn tập Bảo vệ Đồ án (Tamper Simulation)" hướng dẫn thử nghiệm sửa dữ liệu DB không qua giao dịch Blockchain kèm 2 nút "Thử nghiệm sửa trộm DB" và "Khôi phục dữ liệu gốc".

![Hình 39. Tab Xác minh Blockchain trong Drawer Chi tiết Cây tích hợp kịch bản Diễn tập Tamper Simulation](./screens/spa_tree_blockchain_tab.png)
*Hình 39. Tab Xác minh Blockchain trong Drawer Chi tiết Cây tích hợp kịch bản Diễn tập Tamper Simulation* (`spa_tree_blockchain_tab.png`)


### Hình 40. Modal Định danh Biển số & Mã QR (TreeQrModal) ở tab Biển Nhôm Đóng Thân Cây hỗ trợ in ấn và tải PNG

Hộp thoại TreeQrModal mở ra giữa màn hình TreeListView (:3000) khi người dùng bấm nút "Biển số nhôm" trên thẻ cây hoặc nút "Thẻ QR" trong Drawer Chi tiết cây, như thể hiện tại Hình 40.

- **Cấu trúc thông tin & Thao tác xử lý:** Đầu hộp thoại hiển thị tiêu đề "Định Danh Biển Số & Mã QR Cây ([HB-01] · TREE-001)" kèm nút đóng (X) và 2 nút tab chuyển đổi ("Biển Nhôm Đóng Thân Cây" đang chọn, "Thẻ In Giấy / Decal QR"). Thân hộp thoại hiển thị tấm biển nhôm định danh của cây [HB-01] kèm mã QR, bên dưới có ô đường dẫn công khai "http://localhost:3000/#tree-TREE-001" với nút "Sao chép", và chân hộp thoại gồm 3 nút điều khiển "Mở web", "In biển số" và "Tải PNG".

![Hình 40. Modal Định danh Biển số & Mã QR (TreeQrModal) ở tab Biển Nhôm Đóng Thân Cây hỗ trợ in ấn và tải PNG](./screens/spa_tree_qr_modal.png)
*Hình 40. Modal Định danh Biển số & Mã QR (TreeQrModal) ở tab Biển Nhôm Đóng Thân Cây hỗ trợ in ấn và tải PNG* (`spa_tree_qr_modal.png`)


### Hình 41. Modal Định danh Biển số & Mã QR (TreeQrModal) ở tab Thẻ In Giấy / Decal QR kèm liên kết tra cứu

Trạng thái thứ hai bên trong hộp thoại TreeQrModal (hồ sơ "[TREE-003] · TREE-003") khi chuyển sang tab "Thẻ In Giấy / Decal QR", như minh họa tại Hình 41.

- **Cấu trúc thông tin & Thao tác xử lý:** Khung trung tâm đổi từ mẫu biển kim loại sang mẫu khung nét đứt in nhãn giấy/decal "UBND TP. CẦN THƠ · QUẢN LÝ CÂY XANH ĐÔ THỊ" chứa mã QR độ tương phản cao, dòng mã "[TREE-003]", tên "Cây Lim Xẹt #3", vị trí "Công viên Tao Đàn" và ghi chú hướng dẫn quét mã, cùng cụm nút chân hộp thoại "Sao chép", "Mở web", "In biển số" và "Tải PNG".

![Hình 41. Modal Định danh Biển số & Mã QR (TreeQrModal) ở tab Thẻ In Giấy / Decal QR kèm liên kết tra cứu](./screens/spa_tree_decal_tab.png)
*Hình 41. Modal Định danh Biển số & Mã QR (TreeQrModal) ở tab Thẻ In Giấy / Decal QR kèm liên kết tra cứu* (`spa_tree_decal_tab.png`)


### Hình 42. Giao diện Bản đồ Số Cây xanh & Không gian GIS Leaflet (MapView) tại TP. Cần Thơ với lớp cây, sự cố và vùng rễ RPZ

Phân hệ MapView (tab "BẢN ĐỒ" trên Web SPA :3000) cung cấp giao diện bản đồ số không gian GIS trực quan trên nền OpenStreetMap để định vị, lọc và kiểm tra vùng bảo vệ rễ cây xanh toàn thành phố. Giao diện được thể hiện ở Hình 42.

- **Thanh điều hướng & Đầu trang (Header):** Header kích hoạt chế độ "BẢN ĐỒ" cạnh "TÀI SẢN CÂY"; khối điều khiển GIS phía trên hiển thị nhãn "Bản đồ Số Cây Xanh & Không Gian GIS (ADMIN)", cặp nút "Vị trí của tôi" và "Ghim thêm cây", 4 dropdown lọc ("TP. Cần Thơ", "Toàn thành phố (20)", "Tất cả tuyến", "Địa điểm nổi tiếng"), ô tìm số nhà/vị trí, 3 checkbox bật/tắt lớp ("Cây xanh (20)", "Sự cố (3)", "Vùng rễ (RPZ)"), bộ lọc "Sức khỏe" và thống kê nhanh "Cây trong vùng: 20 cây · Khỏe mạnh: 65%".
- **Khu vực nội dung trung tâm (Main Workspace):** Toàn bộ không gian bên dưới là khung bản đồ tương tác Leaflet hiển thị lưới đường phố TP. Cần Thơ (Ninh Kiều, Cái Khế, Bình Thủy, Cồn Ấu), các marker chấm tròn màu theo tình trạng sinh trưởng và biểu tượng tam giác cam cảnh báo điểm nóng sự cố; góc dưới bên trái bố trí hộp "CHÚ GIẢI GIS" phân màu 4 mức sức khỏe và điểm nóng sự cố.
- **Chức năng & Luồng thao tác:** Người dùng phóng to/thu nhỏ bản đồ, bật tắt từng lớp GIS, chọn địa điểm nổi tiếng để di chuyển góc nhìn hoặc bấm "Ghim thêm cây" ngay trên bản đồ.

![Hình 42. Giao diện Bản đồ Số Cây xanh & Không gian GIS Leaflet (MapView) tại TP. Cần Thơ với lớp cây, sự cố và vùng rễ RPZ](./screens/spa_map_gis.png)
*Hình 42. Giao diện Bản đồ Số Cây xanh & Không gian GIS Leaflet (MapView) tại TP. Cần Thơ với lớp cây, sự cố và vùng rễ RPZ* (`spa_map_gis.png`)


### Hình 43. Tab Báo Cáo Điều Xe Ca Trực trong Trung tâm Điều hành (WorkOrderCenterView) quản lý 5 tổ xe cơ giới

Phân hệ WorkOrderCenterView (tab "ĐIỀU HÀNH & XE" trên Web SPA :3000) giúp Ban Quản trị điều phối phương tiện cơ giới và ca trực của 5 tổ đội hiện trường. Hình 43 minh họa tab đầu tiên của phân hệ này.

- **Thanh điều hướng & Đầu trang (Header):** Tab "ĐIỀU HÀNH & XE" nổi bật màu hổ phách trên Header; phần đầu phân hệ gồm tiêu đề "TRUNG TÂM ĐIỀU HÀNH & VẬN HÀNH HIỆN TRƯỜNG" (badge "0/5 TỔ ĐANG TÁC CHIẾN"), cụm 4 nút tác vụ ("Kích Hoạt Chiến Dịch Bão", "Auto-Scheduler Tuyến", "Xuất Báo Cáo", "Dọn Sạch Lệnh Cũ") và thanh 4 sub-tab (đang chọn "Báo Cáo Điều Xe Ca Trực").
- **Khu vực nội dung trung tâm (Main Workspace):** Phía dưới là 4 thẻ KPI ("Tổ Đang Tác Chiến: 0/5 tổ", "Lệnh Đang Thi Công: 0 lệnh mở", "Độ Tuân Thủ SLA: 100%", "Đã Hoàn Tất & Neo Chuỗi: 0 lệnh") và "Bảng Tổng Hợp Điều Xe & Trực Ban Ca Trực" gồm 7 cột: "TỔ / ĐỘI HIỆN TRƯỜNG", "ĐỘI TRƯỞNG & SĐT", "XE CƠ GIỚI BIÊN CHẾ", "TÌNH TRẠNG ĐIỀU XE", "TUYẾN ĐƯỜNG & LỆNH CÔNG TÁC", "TIẾN ĐỘ CÂY", "THAO TÁC" (hiển thị 5 tổ xe cơ giới từ TEAM-PRUNE-01 đến TEAM-AUDIT-01 ở trạng thái "Trực bãi").
- **Chức năng & Luồng thao tác:** Quản trị viên nhấn "+ Giao lệnh" ở dòng tổ đội tương ứng hoặc kích hoạt "Auto-Scheduler Tuyến" để tự động tạo lệnh công tác.

![Hình 43. Tab Báo Cáo Điều Xe Ca Trực trong Trung tâm Điều hành (WorkOrderCenterView) quản lý 5 tổ xe cơ giới](./screens/spa_work_orders.png)
*Hình 43. Tab Báo Cáo Điều Xe Ca Trực trong Trung tâm Điều hành (WorkOrderCenterView) quản lý 5 tổ xe cơ giới* (`spa_work_orders.png`)


### Hình 44. Tab Hàng Đợi Lệnh Công Tác mùa bão theo tuyến đường đã giao xe cơ giới trong WorkOrderCenterView

Sub-tab "Hàng Đợi Lệnh Công Tác" thuộc WorkOrderCenterView (:3000) hiển thị toàn bộ các lệnh cắt tỉa và bảo dưỡng theo tuyến đang lưu hành để điều phối viên theo dõi tiến độ. Chi tiết được thể hiện tại Hình 44.

- **Thanh điều hướng & Đầu trang (Header):** Thanh 4 sub-tab đang kích hoạt tab "Hàng Đợi Lệnh Công Tác (4)" màu xanh lá đậm.
- **Khu vực nội dung trung tâm (Main Workspace):** Khu vực chính gồm thanh tìm kiếm mã lệnh (ví dụ WO-HB-01), 2 dropdown lọc khu vực/trạng thái, dải 5 chip đếm trạng thái ("Tất Cả Lệnh (4)", "Chờ Nghiệm Thu (0)", "Khẩn Cấp Mùa Bão (4)", "Đang Tác Chiến (4)", "Đã Nghiệm Thu (0)") và lưới thẻ lệnh công tác ("WO-STORM-CMT8-3629", "WO-STORM-VVK-3631", "WO-STORM-HB-2559", "WO-STORM-304-2561"). Mỗi thẻ hiển thị badge "ĐÃ GIAO XE", nhãn "KHẨN CẤP", Tổ phụ trách, biển số "Xe Cơ Giới: 65A-0892" và thanh tiến độ "0/2 cây (0%)".
- **Chức năng & Luồng thao tác:** Người điều hành bấm "Đổi Tổ" để thay đổi đơn vị thực hiện hoặc nhấn "Soi Cây (0/2) >" để mở ngăn trượt kiểm tra từng gốc cây trong lệnh.

![Hình 44. Tab Hàng Đợi Lệnh Công Tác mùa bão theo tuyến đường đã giao xe cơ giới trong WorkOrderCenterView](./screens/spa_work_orders_queue.png)
*Hình 44. Tab Hàng Đợi Lệnh Công Tác mùa bão theo tuyến đường đã giao xe cơ giới trong WorkOrderCenterView* (`spa_work_orders_queue.png`)


### Hình 45. Tab Biên Chế Tổ Đội & Xe Cơ Giới trình bày cơ cấu 4 Ban chuyên trách và phương tiện trực chiến

Sub-tab thứ ba "Biên Chế Tổ Đội & Xe Cơ Giới" trong WorkOrderCenterView (:3000) quản lý cơ cấu tổ chức phân ban và trang thiết bị cơ giới chuyên dụng. Giao diện được minh họa ở Hình 45.

- **Thanh điều hướng & Đầu trang (Header):** Sub-tab "Biên Chế Tổ Đội & Xe Cơ Giới (5)" được tô nền xanh lá ở hàng điều hướng phân hệ.
- **Khu vực nội dung trung tâm (Main Workspace):** Phía trên là khối nền tối "Cơ Cấu 4 Ban Chuyên Trách Quản Lý Cây Xanh Đô Thị (Mô Hình Phân Ban Cần Thơ)" gồm 4 ô phân ban: "BAN-CG: Ban Cắt Tỉa & Hạ Tán Cơ Giới (2 Tổ Đội)", "BAN-LS: Ban Chăm Sóc & Bảo Dưỡng Lâm Sinh (1 Tổ Đội)", "BAN-PUN: Ban Phản Ứng Nhanh Sự Cố & Thiên Tai (1 Tổ Đội)" và "BAN-GD: Ban Kiểm Định & Giám Định Kỹ Thuật (1 Tổ Đội)". Phía dưới là lưới 5 thẻ tổ đội ("TEAM-PRUNE-01", "TEAM-PRUNE-02", "TEAM-CARE-01", "TEAM-RAPID-01", "TEAM-AUDIT-01") liệt kê Đội trưởng, SĐT, phương tiện/thiết bị như Xe Thang 18m/22m, Xe Bồn 8m³, Xe Cẩu 15m, Máy Arbotom 3D và các thẻ kỹ năng nghiệp vụ.
- **Chức năng & Luồng thao tác:** Quản trị viên tra cứu tình trạng trực bãi hoặc đang tác chiến, phương tiện biên chế và năng lực chuyên môn của từng tổ đội.

![Hình 45. Tab Biên Chế Tổ Đội & Xe Cơ Giới trình bày cơ cấu 4 Ban chuyên trách và phương tiện trực chiến](./screens/spa_work_orders_fleet.png)
*Hình 45. Tab Biên Chế Tổ Đội & Xe Cơ Giới trình bày cơ cấu 4 Ban chuyên trách và phương tiện trực chiến* (`spa_work_orders_fleet.png`)


### Hình 46. Tab Quy Tắc Bảo Dưỡng Tuyến (Maintenance Rules Engine) thiết lập quy tắc TIME_BASED và CONDITION_BASED

Sub-tab thứ tư "Quy Tắc Bảo Dưỡng Tuyến" trong WorkOrderCenterView (:3000) cung cấp giao diện quản trị bộ quy tắc tự động sinh lệnh công tác định kỳ hoặc theo ngưỡng rủi ro. Màn hình được trình bày tại Hình 46.

- **Thanh điều hướng & Đầu trang (Header):** Thanh sub-tab đánh dấu active ở mục "Quy Tắc Bảo Dưỡng Tuyến (3)".
- **Khu vực nội dung trung tâm (Main Workspace):** Dải đầu mục "BỘ QUY TẮC VẬN HÀNH ĐÔ THỊ (MAINTENANCE RULES ENGINE)" tích hợp nút cam "Kích Hoạt Quét Toàn Bộ Tuyến"; bên dưới là lưới 3 thẻ quy tắc gồm: "TIME_BASED · HIGH" (Hạ Tán Đón Bão Định Kỳ Cây Cao Tuyến Đại Lộ — "PRUNING"), "TIME_BASED · MEDIUM" (Tưới Nước & Kích Rễ Vi Sinh Trục 30 Tháng 4 — "WATERING") và "CONDITION_BASED · CRITICAL" (Kiểm Định Siêu Âm Rễ Cây Xà Cừ Cổ Thụ Nguy Hiểm — "INSPECTION").
- **Chức năng & Luồng thao tác:** Điều phối viên kiểm tra điều kiện kích hoạt từng tuyến áp dụng và bấm "Kích Hoạt Quét Toàn Bộ Tuyến" để bộ máy quy tắc tự rà soát sinh lệnh mới.

![Hình 46. Tab Quy Tắc Bảo Dưỡng Tuyến (Maintenance Rules Engine) thiết lập quy tắc TIME_BASED và CONDITION_BASED](./screens/spa_work_orders_rules.png)
*Hình 46. Tab Quy Tắc Bảo Dưỡng Tuyến (Maintenance Rules Engine) thiết lập quy tắc TIME_BASED và CONDITION_BASED* (`spa_work_orders_rules.png`)


### Hình 47. Drawer Bảng Nghiệm Thu Giám Sát Tuyến (CorridorWorkOrderModal) kiểm tra từng cây và duyệt hoàn tất 1-chạm

Ngăn trượt cạnh phải CorridorWorkOrderModal bật lên đè lên màn hình Hàng Đợi Lệnh Công Tác (:3000) khi Quản trị viên nhấn nút "Soi Cây (0/2) >" trên thẻ lệnh, như thể hiện ở Hình 47.

- **Cấu trúc thông tin & Thao tác xử lý:** Phần đầu ngăn trượt hiển thị mã lệnh "WO-STORM-CMT8-3629", các huy hiệu "ĐÃ GIAO XE" / "KHẨN CẤP", tên tổ, Đội trưởng KTV. Trần Minh Bình và tuyến "Đường Cách Mạng Tháng 8". Khối nền tối "BẢNG NGHIỆM THU GIÁM SÁT TUYẾN · 0/2 Cây (0%)" bố trí 2 nút phê duyệt "Phê Duyệt Nhanh Toàn Tuyến (1-Chạm)" và "Hoàn Tất 100% Cây". Bên dưới là "DANH SÁCH KIỂM TRA & THỰC THI TỪNG CÂY (2 CÂY)" có chip lọc trạng thái, ô tìm kiếm và từng dòng cây ("TREE-003 Cây Lim Xẹt", "TREE-002 Cây Giáng Hương") gắn nút "Xong" và "Bỏ Qua".

![Hình 47. Drawer Bảng Nghiệm Thu Giám Sát Tuyến (CorridorWorkOrderModal) kiểm tra từng cây và duyệt hoàn tất 1-chạm](./screens/spa_corridor_work_order_modal.png)
*Hình 47. Drawer Bảng Nghiệm Thu Giám Sát Tuyến (CorridorWorkOrderModal) kiểm tra từng cây và duyệt hoàn tất 1-chạm* (`spa_corridor_work_order_modal.png`)


### Hình 48. Giao diện Quản lý Tiếp nhận & Điều phối Sự cố (IncidentsView – chế độ Admin) cảnh báo quá hạn SLA và phân công KTV

Phân hệ IncidentsView ở vai trò Quản trị viên (tab "SỰ CỐ" trên Web SPA :3000) cung cấp bàn điều phối 2 cột để giám sát vi phạm SLA và bàn giao nhiệm vụ cho Kỹ thuật viên. Giao diện thực tế được minh họa tại Hình 48.

- **Thanh điều hướng & Đầu trang (Header):** Trên thanh điều hướng, tab "SỰ CỐ" tô màu đỏ nổi bật; tiêu đề "Quản lý Tiếp nhận & Điều phối Sự cố Cây xanh" hiển thị nhóm nút chuyển chế độ góc phải ("Điều Phối Sự Cố (Admin)", "Cổng Phản ánh Người dân", "Tra cứu theo Mã").
- **Khu vực nội dung trung tâm (Main Workspace):** Cột trái gồm ô tìm mã sự cố/mô tả, dropdown lọc trạng thái và danh sách các vé sự cố kèm cảnh báo đỏ ("INC-29811 CRITICAL RECEIVED", "INC-61757 CRITICAL RECEIVED", "INC-84261 HIGH RECEIVED" cùng đồng hồ quá hạn SLA). Cột phải hiển thị chi tiết vé "INC-29811" gồm người gửi "Nguyễn Văn An (0912345678)", mô tả hiện trường, khung "Cam kết SLA: 30 phút" ("VI PHẠM SLA: Quá hạn 6 giờ 31 phút!"), khối "Điều Phối Cơ Giới & Công Tác Tuyến" (nút "Khởi Tạo Lệnh Công Tác Xử Lý Sự Cố"), biểu mẫu "ĐIỀU PHỐI & PHÂN CÔNG NHIỆM VỤ" (chọn lệnh phân công ASSIGNED, chọn KTV phụ trách, nhập lưu ý điều phối) và mục "LỊCH SỬ DIỄN BIẾN (BẤT BIẾN)".
- **Chức năng & Luồng thao tác:** Quản trị viên chọn một sự cố từ cột trái, khởi tạo lệnh công tác hoặc chọn Kỹ thuật viên rồi nhấn "Lưu Lệnh Điều Phối & Bàn Giao KTV".

![Hình 48. Giao diện Quản lý Tiếp nhận & Điều phối Sự cố (IncidentsView – chế độ Admin) cảnh báo quá hạn SLA và phân công KTV](./screens/spa_incidents.png)
*Hình 48. Giao diện Quản lý Tiếp nhận & Điều phối Sự cố (IncidentsView – chế độ Admin) cảnh báo quá hạn SLA và phân công KTV* (`spa_incidents.png`)


---

## 6.5. Nhóm màn hình dành cho Kỹ thuật viên Thực địa (Staff)


### Hình 49. Giao diện Bàn làm việc Thực địa (StaffWorkstationView) tab Lệnh Tuyến Của Đội với ca trực GPS và 4 nút tác vụ nhanh

Màn hình StaffWorkstationView (cổng Web SPA :3000) là không gian tác nghiệp mặc định khi người dùng chuyển sang vai trò Kỹ thuật viên (STAFF). Tab đầu tiên được thể hiện tại Hình 49.

- **Thanh điều hướng & Đầu trang (Header):** Header hiển thị 4 tab gọn cho kỹ thuật viên ("BÀN LÀM VIỆC" đang kích hoạt, "LỆNH CÔNG TÁC", "BẢN ĐỒ", "SỰ CỐ") và hồ sơ "Trần Minh Bình · STAFF".
- **Khu vực nội dung trung tâm (Main Workspace):** Thẻ thông tin ca trực phía trên ghi "CA TRỰC THỰC ĐỊA HOẠT ĐỘNG (07:00 - 17:00)", tọa độ GPS Q. Ninh Kiều, tổ "TỔ XE CƠ ĐỘNG #01", phương tiện "XE THANG 14M" cùng 4 ô KPI ("0 SỰ CỐ CẦN XỬ LÝ", "0 DÂN KHIẾU NẠI", "5 CÂY TRÊN TUYẾN", "3 CHỨNG CHỈ ON-CHAIN"). Tiếp theo là dải 4 nút tác vụ màu lớn ("Duy Tu Hàng Loạt", "Radar GPS Cây Gần", "Quét QR Trước Mặt", "Ghi Âm Giọng Nói") và thanh 5 sub-tab đang chọn "Lệnh Tuyến Của Đội (0)" kèm dải chip lọc trạng thái lệnh từ "Tất Cả" đến "Đã Hoàn Thành".
- **Chức năng & Luồng thao tác:** Kỹ thuật viên sử dụng 4 nút tác vụ nhanh tại hiện trường hoặc chuyển qua 5 sub-tab để xử lý công việc theo phân công.

![Hình 49. Giao diện Bàn làm việc Thực địa (StaffWorkstationView) tab Lệnh Tuyến Của Đội với ca trực GPS và 4 nút tác vụ nhanh](./screens/spa_staff_workstation.png)
*Hình 49. Giao diện Bàn làm việc Thực địa (StaffWorkstationView) tab Lệnh Tuyến Của Đội với ca trực GPS và 4 nút tác vụ nhanh* (`spa_staff_workstation.png`)


### Hình 50. Tab Sự Cố Được Giao trên StaffWorkstationView liệt kê sự cố CRITICAL/HIGH kèm nút Nghiệm Thu & Ký Sổ Cái On-Chain

Sub-tab thứ hai "Sự Cố Được Giao" trên màn hình StaffWorkstationView (:3000) liệt kê các ticket sự cố đã phân công để Kỹ thuật viên nghiệm thu trực tiếp ngoài hiện trường. Chi tiết được minh họa ở Hình 50.

- **Thanh điều hướng & Đầu trang (Header):** Thanh 5 sub-tab đánh dấu nút "Sự Cố Được Giao (3)" với biểu tượng tam giác cảnh báo.
- **Khu vực nội dung trung tâm (Main Workspace):** Khu vực danh sách hiển thị 3 thẻ sự cố theo chiều dọc ("INC-29811 CRITICAL", "INC-61757 CRITICAL", "INC-84261 HIGH") đều ở trạng thái "ĐÃ ĐIỀU PHỐI VÉ", trình bày thời điểm tiếp nhận, mô tả sự cố, địa điểm, khung "ẢNH CHỤP HIỆN TRƯỜNG" bên phải và mã tham chiếu EVM đang "Chờ nghiệm thu".
- **Chức năng & Luồng thao tác:** Sau khi xử lý thực địa, Kỹ thuật viên bấm nút xanh "2. Nghiệm Thu & Ký Sổ Cái On-Chain" ở chân mỗi thẻ sự cố.

![Hình 50. Tab Sự Cố Được Giao trên StaffWorkstationView liệt kê sự cố CRITICAL/HIGH kèm nút Nghiệm Thu & Ký Sổ Cái On-Chain](./screens/spa_staff_incidents_tab.png)
*Hình 50. Tab Sự Cố Được Giao trên StaffWorkstationView liệt kê sự cố CRITICAL/HIGH kèm nút Nghiệm Thu & Ký Sổ Cái On-Chain* (`spa_staff_incidents_tab.png`)


### Hình 51. Tab Duy Tu Hàng Loạt Tuyến Phố 1-Click trên StaffWorkstationView cho phép kỹ thuật viên ký nhận toàn dãy cây

Sub-tab "Duy Tu Hàng Loạt Tuyến Phố" trên StaffWorkstationView (:3000) cho phép Kỹ thuật viên vận hành xe bồn hoặc xe thang ký nhận chăm sóc đồng loạt cho nhiều cây trên cùng một tuyến đường. Hình 51 thể hiện giao diện này.

- **Thanh điều hướng & Đầu trang (Header):** Sub-tab ở vị trí giữa đang kích hoạt mục "Duy Tu Hàng Loạt Tuyến Phố" ngay dưới 4 nút tác vụ nhanh.
- **Khu vực nội dung trung tâm (Main Workspace):** Khung nội dung gắn nhãn "CHẾ ĐỘ DUY TU TOÀN TUYẾN 1-CLICK — Bảo Dưỡng Hàng Loạt Theo Tuyến Phố" gồm hai danh sách chọn: "1. Chọn tuyến phố thực hiện duy tu" (đang chọn "Đại Lộ Hòa Bình (Q. Ninh Kiều)") và "2. Loại công việc thực hiện cho cả tuyến" (đang chọn "Tưới nước dưỡng ẩm định kỳ (WATERING)"); phía dưới là lưới "3. Danh sách cây trên tuyến (0/5 cây đã chọn)" liệt kê các thẻ chọn cây ([HB-011], [HB-021], [HB-031]...).
- **Chức năng & Luồng thao tác:** Kỹ thuật viên chọn tuyến đường, chọn loại công việc duy tu, tích chọn từng cây hoặc toàn tuyến rồi xác nhận ghi nhật ký hàng loạt.

![Hình 51. Tab Duy Tu Hàng Loạt Tuyến Phố 1-Click trên StaffWorkstationView cho phép kỹ thuật viên ký nhận toàn dãy cây](./screens/spa_bulk_care_modal.png)
*Hình 51. Tab Duy Tu Hàng Loạt Tuyến Phố 1-Click trên StaffWorkstationView cho phép kỹ thuật viên ký nhận toàn dãy cây* (`spa_bulk_care_modal.png`)


### Hình 52. Tab Danh Mục Cây Tuyến Phố trên StaffWorkstationView lọc theo trục đường Cần Thơ và xem nhanh Biển nhôm

Sub-tab thứ tư "Danh Mục Cây Tuyến Phố" trong StaffWorkstationView (:3000) hỗ trợ Kỹ thuật viên tra cứu nhanh thứ tự cây dọc đường phố theo địa bàn phụ trách. Giao diện được trình bày tại Hình 52.

- **Thanh điều hướng & Đầu trang (Header):** Thanh 5 sub-tab đang chọn "Danh Mục Cây Tuyến Phố" viền xanh nổi bật.
- **Khu vực nội dung trung tâm (Main Workspace):** Khung "QUẢN LÝ THỨ TỰ CÂY DỌC ĐƯỜNG PHỐ — Cụm Cây & Tuyến Phố Tại Cần Thơ" bố trí nút "Mở Bản Đồ Tuyến Đường GIS" ở góc phải, thanh lọc gồm dropdown "Tuyến phố: Tất cả tuyến phố (3 cây)" và ô tìm "Tìm mã [HB-01], số nhà, loài...". Bên dưới là lưới 3 thẻ cây ("[TREE-003] Cây Lim Xẹt #3 FAIR", "[TREE-002] Cây Giáng Hương #2 GOOD", "[TREE-001] Cây Bàng Đài Loan #1 GOOD") kèm chiều cao, đường kính và nhãn "EVM v1".
- **Chức năng & Luồng thao tác:** Kỹ thuật viên bấm nút "Xem Biển Nhôm & Hồ Sơ ->" trên từng thẻ cây để đối chiếu định danh ngoài thực tế hoặc mở bản đồ GIS.

![Hình 52. Tab Danh Mục Cây Tuyến Phố trên StaffWorkstationView lọc theo trục đường Cần Thơ và xem nhanh Biển nhôm](./screens/spa_staff_corridors_tab.png)
*Hình 52. Tab Danh Mục Cây Tuyến Phố trên StaffWorkstationView lọc theo trục đường Cần Thơ và xem nhanh Biển nhôm* (`spa_staff_corridors_tab.png`)


### Hình 53. Tab Bảo Chứng PoW On-Chain trên StaffWorkstationView hiển thị các nhật ký duy tu đã ký kèm TX CONFIRMED

Sub-tab thứ năm "Bảo Chứng PoW On-Chain" trong StaffWorkstationView (:3000) lưu vết lịch sử chứng thực thực địa (Proof of Work) mà Kỹ thuật viên đã ký duyệt lên Smart Contract. Giao diện được minh họa ở Hình 53.

- **Thanh điều hướng & Đầu trang (Header):** Thanh 5 sub-tab đang chọn mục cuối "Bảo Chứng PoW On-Chain (3)".
- **Khu vực nội dung trung tâm (Main Workspace):** Khung "CHỨNG THỰC CÔNG KHAI BẰNG CHỨNG THỰC ĐỊA (POW) — Nhật Ký Duy Tu Do Bạn Đã Ký Duyệt" liệt kê 3 thẻ lịch sử theo thứ tự thời gian: "PRUNING [TREE-001] Cây Bàng Đài Loan #1" (15/10/2026), "PEST_CONTROL [TREE-002] Cây Giáng Hương #2" (22/10/2026) và "FERTILIZING [CÂY ĐÔ THỊ]" (28/10/2026). Mỗi dòng hiển thị mô tả công việc, nhãn xanh "Xác thực On-chain: CONFIRMED" và mã giao dịch "TX: 0x..." tương ứng.
- **Chức năng & Luồng thao tác:** Kỹ thuật viên tra cứu và đối chiếu lại các giao dịch duy tu đã được xác thực bất biến trên sổ cái EVM.

![Hình 53. Tab Bảo Chứng PoW On-Chain trên StaffWorkstationView hiển thị các nhật ký duy tu đã ký kèm TX CONFIRMED](./screens/spa_staff_pow_tab.png)
*Hình 53. Tab Bảo Chứng PoW On-Chain trên StaffWorkstationView hiển thị các nhật ký duy tu đã ký kèm TX CONFIRMED* (`spa_staff_pow_tab.png`)


### Hình 54. Modal Ghi nhận Nhật ký Chăm sóc Thực địa (CareFormModal) yêu cầu ảnh hiện trường và băm SHA-256 On-chain

Hộp thoại CareFormModal mở ra giữa màn hình Quản trị (hoặc từ nút "Ghi chăm sóc" trên DashboardView / TreeListView / TreeDetailModal trên Web SPA :3000), như thể hiện tại Hình 54.

- **Cấu trúc thông tin & Thao tác xử lý:** Đầu hộp thoại hiển thị tiêu đề "Ghi nhận Nhật ký Chăm sóc Thực địa" ("Người thực hiện: Đặng Thế Thuận") và nút đóng (X). Biểu mẫu gồm các trường: dropdown "Cây xanh được chăm sóc *" (đang chọn "[TREE-001] Cây Bàng Đài Loan #01 Tốt"), "Loại công việc chăm sóc *" ("Cắt tỉa cành (PRUNING)"), cặp chọn "Sức khỏe trước chăm sóc" và "Sức khỏe sau chăm sóc", "Thiết bị cơ giới huy động", "Vật tư & Hóa chất lâm sinh", ô "Mô tả công việc & vật tư sử dụng *", khung "Hình ảnh hiện trường thực địa *" (nhãn "Bắt buộc để lưu bằng chứng Blockchain") và thông báo băm Canonical JSON v1 lên Smart Contract. Chân hộp thoại có 2 nút "Hủy" và "Xác nhận & Ghi Blockchain".

![Hình 54. Modal Ghi nhận Nhật ký Chăm sóc Thực địa (CareFormModal) yêu cầu ảnh hiện trường và băm SHA-256 On-chain](./screens/spa_care_form_modal.png)
*Hình 54. Modal Ghi nhận Nhật ký Chăm sóc Thực địa (CareFormModal) yêu cầu ảnh hiện trường và băm SHA-256 On-chain* (`spa_care_form_modal.png`)


---

## 6.6. Nhóm màn hình dành cho Kiểm toán viên Blockchain (Verifier)


### Hình 55. Giao diện Cổng Kiểm toán Blockchain độc lập (localhost:5001/verifier) với trạng thái Node Hardhat, A19 và A18

Cổng Kiểm toán Blockchain tại localhost:5001/verifier (Backend Portal :5001) cho phép Kiểm toán viên hoặc thanh tra độc lập đối soát trực tiếp dấu vân tay SHA-256 giữa CSDL Off-chain và Smart Contract EVM. Giao diện thực tế được minh họa tại Hình 55.

- **Thanh điều hướng & Đầu trang (Header):** Đầu trang màu xanh đậm ghi "CỔNG KIỂM TOÁN BLOCKCHAIN (A18/A19)" (nhãn "EVM SMART CONTRACT"), huy hiệu kết nối trực tiếp "Block #4 • Smart Contract Ready" và 2 nút chuyển nhanh sang "Admin" và "Citizen".
- **Khu vực nội dung trung tâm (Main Workspace):** Nội dung gồm 2 phân hệ xếp dọc: Khối trên "A19 — Kiểm Toán Đối Soát Mã Băm (Zero Mismatch Verifier)" chứa 2 ô nhập "Mã bản ghi (Record ID)" (mặc định "TREE-001") và "Mã băm hiện thời cần đối soát"; khối dưới "A18 — Blockchain Activity Explorer" kèm bảng 6 cột ("MÃ BẢN GHI", "PHÂN LOẠI", "MÃ BĂM SHA-256 (ON-CHAIN)", "THỜI ĐIỂM GHI", "VÍ KÝ SỐ (RECORDER)", "THAO TÁC") liệt kê 3 bản ghi TREE_PROFILE của TREE-001, TREE-002 và TREE-003.
- **Chức năng & Luồng thao tác:** Kiểm toán viên bấm "Làm mới sổ cái", nhấn nút "Kiểm toán" ở từng dòng A18 hoặc nhập dữ liệu tại A19 rồi bấm "Thực Hiện Xác Minh On-chain".

![Hình 55. Giao diện Cổng Kiểm toán Blockchain độc lập (localhost:5001/verifier) với trạng thái Node Hardhat, A19 và A18](./screens/portal_verifier.png)
*Hình 55. Giao diện Cổng Kiểm toán Blockchain độc lập (localhost:5001/verifier) với trạng thái Node Hardhat, A19 và A18* (`portal_verifier.png`)


### Hình 56. Toàn cảnh Giao diện Sổ cái & Xác minh Tính Toàn vẹn Blockchain (BlockchainVerifyView) với Tamper Lab và A18

Phân hệ BlockchainVerifyView (tab "KIỂM TOÁN" trên Web SPA :3000) mở rộng công cụ kiểm toán và mô phỏng tấn công sửa dữ liệu toàn diện cho Quản trị viên và Kiểm toán viên. Toàn cảnh trang được thể hiện tại Hình 56.

- **Thanh điều hướng & Đầu trang (Header):** Header đánh dấu tab "KIỂM TOÁN"; khối đầu phân hệ hiển thị thẻ trạng thái "Trạng thái Node EVM: ONLINE (127.0.0.1:8545)" (Chain ID: 31337 Local Hardhat, Block mới nhất: #104300, nút "Ngắt kết nối Node").
- **Khu vực nội dung trung tâm (Main Workspace):** Dải trên gồm 4 thẻ KPI ("Bao phủ Cây xanh: 100% 20/20 cây đã neo", "Cây chưa neo On-chain: 0", "Nhật ký chăm sóc: 0/3", "Sự cố & Nghiệm thu: 0/3") cùng 3 nút batch ("Neo hàng loạt (0 cây)", "Neo 3 nhật ký chăm sóc", "Kiểm toán toàn bộ (20 cây)"). Hàng giữa chia 2 cột: bên trái là khối "A19 — Công cụ Kiểm tra Tính toàn vẹn (Live Verifier)" đang hiển thị hộp xác nhận xanh "XÁC THỰC THÀNH CÔNG: VALID (HỢP LỆ)" đối chiếu 2 chuỗi SHA-256 trùng khớp; bên phải gồm "Phòng Thí Nghiệm Giả Lập Gian Lận (Tamper Lab)" và khung mã "Chuẩn hóa Canonical JSON v1 (UTF-8 NFC)". Phía dưới là bảng "A18 — Sổ cái Hoạt động Blockchain" (6 cột, lọc & phân trang 20 dòng) và "Bảng Đối Soát & Kiểm Tra Tình Trạng Neo" 5 cột.
- **Chức năng & Luồng thao tác:** Kiểm toán viên thực hiện đối soát đơn lẻ hoặc toàn bộ 20 cây, bấm "Giả lập sửa trộm dữ liệu cây" trên Tamper Lab rồi đối chiếu lại hoặc nhấn "Khôi phục dữ liệu gốc từ Blockchain".

![Hình 56. Toàn cảnh Giao diện Sổ cái & Xác minh Tính Toàn vẹn Blockchain (BlockchainVerifyView) với Tamper Lab và A18](./screens/spa_blockchain_verifier.png)
*Hình 56. Toàn cảnh Giao diện Sổ cái & Xác minh Tính Toàn vẹn Blockchain (BlockchainVerifyView) với Tamper Lab và A18* (`spa_blockchain_verifier.png`)


---

## 6.7. Trung tâm Thông báo, Chuyển đổi Vai trò & Phân quyền (RBAC)


### Hình 57. Giao diện Trung tâm Thông báo & Cảnh báo Đa vai trò (NotificationsView) hiển thị sự cố khẩn cấp và bộ lọc

Màn hình NotificationsView (Web SPA :3000) tập hợp toàn bộ thông báo cảnh báo giông bão, sự cố khẩn cấp và tiến độ xử lý phân theo từng vai trò trong hệ thống. Giao diện được minh họa tại Hình 57.

- **Thanh điều hướng & Đầu trang (Header):** Người dùng mở phân hệ qua nút biểu tượng Chuông góc phải trên Header; banner "Trung Tâm Thông Báo & Cảnh Báo" bố trí 2 nút thao tác nhanh "Đánh dấu đã đọc" và "Dọn dẹp đã đọc".
- **Khu vực nội dung trung tâm (Main Workspace):** Phía dưới là 4 thẻ thống kê ("Dành cho vai trò của bạn: 3 ADMIN", "Tin chưa đọc: 3", "Khẩn cấp / Bão lũ: 2", "Tổng thông báo hệ thống: 3"), thanh tìm kiếm cùng 4 dropdown lọc ("Kênh tiếp nhận (Vai trò)", "Phân loại sự vụ", "Trạng thái đọc", "Mức độ khẩn cấp"), dòng đếm "Đang hiển thị 3 / 3 thông báo" và danh sách 3 thẻ cảnh báo "Phản ánh sự cố mới" gắn nhãn "CRITICAL" hoặc "WARNING".
- **Chức năng & Luồng thao tác:** Người dùng lọc thông báo theo vai trò/mức độ, nhấn "Đánh dấu đã đọc" hoặc xóa từng mục và dùng nút "Khôi phục mặc định" để đặt lại bộ lọc.

![Hình 57. Giao diện Trung tâm Thông báo & Cảnh báo Đa vai trò (NotificationsView) hiển thị sự cố khẩn cấp và bộ lọc](./screens/spa_notifications.png)
*Hình 57. Giao diện Trung tâm Thông báo & Cảnh báo Đa vai trò (NotificationsView) hiển thị sự cố khẩn cấp và bộ lọc* (`spa_notifications.png`)


### Hình 58. Giao diện Menu Hồ sơ & Đổi nhanh Vai trò phân quyền RBAC trên Header (ADMIN, STAFF, CITIZEN)

Menu bật xuống (Profile & Role Switcher Dropdown) mở ra ở góc trên bên phải trên Web SPA (:3000) khi người dùng nhấp vào nút hồ sơ tài khoản trên Header, như thể hiện tại Hình 58.

- **Cấu trúc thông tin & Thao tác xử lý:** Menu hiển thị thông tin tài khoản hiện tại ("Người dân (Công cộng) — nguoidan@urbantree.vn"), nhóm "ĐỔI NHANH VAI TRÒ" với 3 lựa chọn phân quyền ("Quản trị viên (ADMIN)", "Kỹ thuật viên (STAFF)", "Công dân (CITIZEN)" đang được tô nổi bật) và mục chân menu "Khôi phục dữ liệu gốc" dùng để khôi phục trạng thái mẫu ban đầu.

![Hình 58. Giao diện Menu Hồ sơ & Đổi nhanh Vai trò phân quyền RBAC trên Header (ADMIN, STAFF, CITIZEN)](./screens/spa_role_dropdown.png)
*Hình 58. Giao diện Menu Hồ sơ & Đổi nhanh Vai trò phân quyền RBAC trên Header (ADMIN, STAFF, CITIZEN)* (`spa_role_dropdown.png`)

# Đặc tả Chi tiết 24 Bảng Cơ sở Dữ liệu UrbanTree (SQLite 3)

Tài liệu mô tả đầy đủ cấu trúc 24 bảng trong cơ sở dữ liệu SQLite 3 (`backend/src/config/db.js`), đồng bộ 100% với sơ đồ `UML_OVERVIEW_03_ERD.png`.

---

### Bảng 5.1: Bảng `users`

| Tên cột | Kiểu dữ liệu | Ràng buộc | Có null | Mô tả |
| :--- | :--- | :--- | :---: | :--- |
| `id` | `INTEGER` | PK, AUTOINCREMENT | Không | Mã định danh người dùng |
| `username` | `TEXT` | UNIQUE | Không | Tên đăng nhập hệ thống |
| `email` | `TEXT` | UNIQUE | Không | Địa chỉ email đăng nhập |
| `password_hash` | `TEXT` | | Có | Mật khẩu người dùng đã mã hóa (bcrypt) |
| `full_name` | `TEXT` | | Không | Họ và tên đầy đủ của người dùng |
| `phone` | `TEXT` | | Có | Số điện thoại liên hệ |
| `role` | `TEXT` | CHECK (`ADMIN`, `STAFF`, `CITIZEN`) | Không | Vai trò phân quyền của người dùng |
| `status` | `TEXT` | DEFAULT `'ACTIVE'`, CHECK | Có | Trạng thái hoạt động tài khoản (`ACTIVE`/`INACTIVE`) |
| `google_id` | `TEXT` | | Có | Mã định danh tài khoản Google OAuth 2.0 |
| `avatar_url` | `TEXT` | | Có | Đường dẫn ảnh đại diện |
| `created_at` | `DATETIME` | DEFAULT `CURRENT_TIMESTAMP` | Có | Thời điểm tạo tài khoản |
| `updated_at` | `DATETIME` | DEFAULT `CURRENT_TIMESTAMP` | Có | Thời điểm cập nhật tài khoản gần nhất |

---

### Bảng 5.2: Bảng `tree_types`

| Tên cột | Kiểu dữ liệu | Ràng buộc | Có null | Mô tả |
| :--- | :--- | :--- | :---: | :--- |
| `id` | `INTEGER` | PK, AUTOINCREMENT | Không | Mã định danh loại cây |
| `name` | `TEXT` | | Không | Tên thường gọi của loài cây |
| `scientific_name` | `TEXT` | | Có | Tên khoa học của loài cây |
| `description` | `TEXT` | | Có | Mô tả đặc điểm sinh học loài cây |
| `care_guide` | `TEXT` | | Có | Hướng dẫn kỹ thuật chăm sóc loài cây |
| `status` | `TEXT` | DEFAULT `'ACTIVE'`, CHECK | Có | Trạng thái sử dụng (`ACTIVE`/`INACTIVE`) |
| `created_at` | `DATETIME` | DEFAULT `CURRENT_TIMESTAMP` | Có | Thời điểm tạo danh mục loài cây |

---

### Bảng 5.3: Bảng `trees`

| Tên cột | Kiểu dữ liệu | Ràng buộc | Có null | Mô tả |
| :--- | :--- | :--- | :---: | :--- |
| `id` | `INTEGER` | PK, AUTOINCREMENT | Không | Mã định danh nội bộ của cây xanh |
| `tree_code` | `TEXT` | UNIQUE, IDX | Không | Mã định danh công khai của cây (VD: `TREE-001`) |
| `tree_type_id` | `INTEGER` | FK (`tree_types.id`, SET NULL) | Có | Mã loại cây tham chiếu bảng `tree_types` |
| `species` | `TEXT` | | Không | Tên loài cây |
| `location_name` | `TEXT` | | Không | Tên khu vực / tuyến đường trồng cây |
| `address` | `TEXT` | | Có | Địa chỉ chi tiết vị trí cây |
| `latitude` | `REAL` | | Không | Vĩ độ tọa độ GPS (WGS-84) |
| `longitude` | `REAL` | | Không | Kinh độ tọa độ GPS (WGS-84) |
| `planted_date` | `TEXT` | | Không | Ngày trồng cây |
| `height_meter` | `REAL` | | Có | Chiều cao cây (mét) |
| `diameter_cm` | `REAL` | | Có | Đường kính thân cây (cm) |
| `health_status` | `TEXT` | DEFAULT `'Tốt'`, CHECK | Có | Tình trạng sức khỏe hiện tại của cây |
| `status` | `TEXT` | DEFAULT `'ACTIVE'`, CHECK | Có | Trạng thái quản lý (`ACTIVE`, `INACTIVE`, `REMOVED`) |
| `qr_code_url` | `TEXT` | | Có | Dữ liệu ảnh mã QR (DataURL Base64) |
| `image_url` | `TEXT` | | Có | Đường dẫn hình ảnh thực tế của cây |
| `data_hash` | `TEXT` | | Có | Mã băm SHA-256 hồ sơ cây để đối chiếu Blockchain |
| `felling_permit_no` | `TEXT` | | Có | Số giấy phép đốn hạ / giải tỏa cây |
| `felling_reason` | `TEXT` | | Có | Lý do đốn hạ / giải tỏa cây |
| `approved_by` | `TEXT` | | Có | Người phê duyệt đốn hạ |
| `felled_at` | `DATETIME` | | Có | Thời điểm thực hiện đốn hạ |
| `version` | `INTEGER` | DEFAULT `1` | Có | Phiên bản bản ghi (OCC) |
| `created_at` | `DATETIME` | DEFAULT `CURRENT_TIMESTAMP` | Có | Thời điểm tạo hồ sơ cây |
| `updated_at` | `DATETIME` | DEFAULT `CURRENT_TIMESTAMP` | Có | Thời điểm cập nhật hồ sơ cây gần nhất |

---

### Bảng 5.4: Bảng `care_records`

| Tên cột | Kiểu dữ liệu | Ràng buộc | Có null | Mô tả |
| :--- | :--- | :--- | :---: | :--- |
| `id` | `INTEGER` | PK, AUTOINCREMENT | Không | Mã định danh nhật ký chăm sóc |
| `care_code` | `TEXT` | UNIQUE | Có | Mã nghiệp vụ bản ghi chăm sóc (VD: `CARE-0001`) |
| `tree_id` | `INTEGER` | FK (`trees.id`, CASCADE) | Không | Mã cây được chăm sóc |
| `staff_id` | `INTEGER` | FK (`users.id`, SET NULL) | Có | Mã nhân viên thực hiện chăm sóc |
| `caretaker_name` | `TEXT` | | Không | Tên người thực hiện chăm sóc |
| `action_type` | `TEXT` | CHECK | Không | Loại công việc (`Tưới nước`, `Bón phân`, `Cắt tỉa`, `Trị sâu bệnh`, `Gia cố cọc`) |
| `health_before` | `TEXT` | | Có | Tình trạng sức khỏe trước khi chăm sóc |
| `health_after` | `TEXT` | | Có | Tình trạng sức khỏe sau khi chăm sóc |
| `notes` | `TEXT` | | Có | Ghi chú kỹ thuật hiện trường |
| `image_before_url` | `TEXT` | | Có | Ảnh hiện trạng trước khi chăm sóc |
| `image_after_url` | `TEXT` | | Có | Ảnh nghiệm thu sau khi chăm sóc |
| `data_hash` | `TEXT` | | Có | Mã băm SHA-256 bản ghi chăm sóc |
| `anchor_status` | `TEXT` | DEFAULT `'PENDING'`, CHECK | Có | Trạng thái neo Blockchain (`PENDING`/`CONFIRMED`/`FAILED`) |
| `action_date` | `DATETIME` | DEFAULT `CURRENT_TIMESTAMP` | Có | Thời điểm thực hiện chăm sóc |
| `created_at` | `DATETIME` | DEFAULT `CURRENT_TIMESTAMP` | Có | Thời điểm ghi nhận vào hệ thống |
| `supersedes_record_id` | `INTEGER` | LOGICAL (`care_records.id`) | Có | Mã bản ghi cũ bị đính chính (Correction Chain) |
| `correction_reason` | `TEXT` | | Có | Lý do đính chính bản ghi |
| `is_superseded` | `INTEGER` | DEFAULT `0` | Có | Cờ đánh dấu bản ghi đã được thay thế (`0`/`1`) |
| `tree_code` | `TEXT` | | Có | Mã công khai của cây |
| `work_order_id` | `TEXT` | LOGICAL (`work_orders.id`) | Có | Mã lệnh công tác liên quan |
| `work_order_code` | `TEXT` | | Có | Mã code lệnh công tác liên quan |

---

### Bảng 5.5: Bảng `incidents`

| Tên cột | Kiểu dữ liệu | Ràng buộc | Có null | Mô tả |
| :--- | :--- | :--- | :---: | :--- |
| `id` | `INTEGER` | PK, AUTOINCREMENT | Không | Mã định danh sự cố |
| `tracking_code` | `TEXT` | UNIQUE | Có | Mã theo dõi công khai (VD: `INC-12345`) |
| `tree_id` | `INTEGER` | FK (`trees.id`, SET NULL) | Có | Mã cây liên quan (nếu xác định được) |
| `reporter_name` | `TEXT` | | Không | Họ tên người phản ánh sự cố |
| `reporter_phone` | `TEXT` | | Không | Số điện thoại người phản ánh |
| `reporter_email` | `TEXT` | | Có | Email người phản ánh |
| `description` | `TEXT` | | Không | Mô tả chi tiết tình trạng sự cố |
| `address` | `TEXT` | | Có | Địa chỉ xảy ra sự cố |
| `latitude` | `REAL` | | Có | Vĩ độ vị trí sự cố |
| `longitude` | `REAL` | | Có | Kinh độ vị trí sự cố |
| `image_url` | `TEXT` | | Có | Hình ảnh hiện trường đính kèm |
| `severity` | `TEXT` | DEFAULT `'Trung bình'`, CHECK | Có | Mức độ nghiêm trọng (`Thấp`/`Trung bình`/`Cao`/`Khẩn cấp`) |
| `status` | `TEXT` | DEFAULT `'Chờ xử lý'`, CHECK | Có | Trạng thái xử lý sự cố |
| `assigned_staff_id` | `INTEGER` | FK (`users.id`, SET NULL) | Có | Mã nhân viên được phân công xử lý |
| `reported_at` | `DATETIME` | DEFAULT `CURRENT_TIMESTAMP` | Có | Thời điểm tiếp nhận phản ánh |
| `resolved_at` | `DATETIME` | | Có | Thời điểm hoàn tất xử lý |
| `updated_at` | `DATETIME` | DEFAULT `CURRENT_TIMESTAMP` | Có | Thời điểm cập nhật gần nhất |
| `duplicate_count` | `INTEGER` | DEFAULT `0` | Có | Số lượng phản ánh trùng lặp đã gộp |
| `master_incident_id` | `INTEGER` | LOGICAL (`incidents.id`) | Có | Mã sự cố gốc nếu bản ghi này bị gộp trùng |
| `work_order_id` | `TEXT` | LOGICAL (`work_orders.id`), IDX | Có | Mã lệnh công tác điều phối xử lý sự cố |

---

### Bảng 5.6: Bảng `incident_updates`

| Tên cột | Kiểu dữ liệu | Ràng buộc | Có null | Mô tả |
| :--- | :--- | :--- | :---: | :--- |
| `id` | `INTEGER` | PK, AUTOINCREMENT | Không | Mã định danh mốc cập nhật sự cố |
| `incident_id` | `INTEGER` | FK (`incidents.id`, CASCADE) | Không | Mã sự cố được cập nhật |
| `actor_id` | `INTEGER` | FK (`users.id`, SET NULL) | Có | Mã người dùng thực hiện cập nhật |
| `old_status` | `TEXT` | | Có | Trạng thái trước khi chuyển đổi |
| `new_status` | `TEXT` | | Không | Trạng thái mới sau khi cập nhật |
| `notes` | `TEXT` | | Có | Ghi chú tiến độ xử lý |
| `image_url` | `TEXT` | | Có | Hình ảnh minh chứng cập nhật |
| `created_at` | `DATETIME` | DEFAULT `CURRENT_TIMESTAMP` | Có | Thời điểm ghi nhận cập nhật |

---

### Bảng 5.7: Bảng `incident_duplicate_reports`

| Tên cột | Kiểu dữ liệu | Ràng buộc | Có null | Mô tả |
| :--- | :--- | :--- | :---: | :--- |
| `id` | `INTEGER` | PK, AUTOINCREMENT | Không | Mã định danh phản ánh trùng lặp |
| `master_incident_id` | `INTEGER` | FK (`incidents.id`, CASCADE) | Không | Mã sự cố gốc được gộp vào |
| `reporter_name` | `TEXT` | | Có | Tên người gửi phản ánh bổ sung |
| `reporter_phone` | `TEXT` | | Có | Số điện thoại người gửi phản ánh bổ sung |
| `description` | `TEXT` | | Có | Nội dung mô tả bổ sung |
| `image_url` | `TEXT` | | Có | Ảnh hiện trường đính kèm |
| `distance_meters` | `REAL` | | Có | Khoảng cách (mét) tới sự cố gốc (<= 25m) |
| `submitted_at` | `DATETIME` | DEFAULT `CURRENT_TIMESTAMP` | Có | Thời điểm gửi phản ánh trùng |

---

### Bảng 5.8: Bảng `blockchain_audits`

| Tên cột | Kiểu dữ liệu | Ràng buộc | Có null | Mô tả |
| :--- | :--- | :--- | :---: | :--- |
| `id` | `INTEGER` | PK, AUTOINCREMENT | Không | Mã định danh bản ghi kiểm toán Blockchain |
| `record_type` | `TEXT` | CHECK, IDX | Không | Loại bản ghi (`TREE_PROFILE`, `CARE_LOG`, `INCIDENT_REPORT`, `AI_ASSESSMENT`) |
| `record_id` | `TEXT` | LOGICAL, IDX | Không | Mã bản ghi nghiệp vụ được neo |
| `data_hash` | `TEXT` | | Không | Chuỗi băm SHA-256 (64 ký tự hex) |
| `tx_hash` | `TEXT` | | Có | Mã giao dịch trên mạng Blockchain EVM |
| `block_number` | `INTEGER` | | Có | Số thứ tự khối chứa giao dịch |
| `chain_id` | `INTEGER` | DEFAULT `31337` | Có | Mã chuỗi EVM (Hardhat local = 31337) |
| `contract_address` | `TEXT` | | Có | Địa chỉ Smart Contract `UrbanTreeRegistry` |
| `recorder_address` | `TEXT` | | Có | Địa chỉ ví thực hiện giao dịch |
| `status` | `TEXT` | DEFAULT `'PENDING'`, CHECK | Có | Trạng thái neo (`PENDING`/`CONFIRMED`/`FAILED`) |
| `retry_count` | `INTEGER` | DEFAULT `0` | Có | Số lần đã thử gửi lại giao dịch |
| `last_error` | `TEXT` | | Có | Thông báo lỗi gần nhất (nếu có) |
| `confirmed_at` | `DATETIME` | | Có | Thời điểm xác nhận đóng khối |
| `created_at` | `DATETIME` | DEFAULT `CURRENT_TIMESTAMP` | Có | Thời điểm khởi tạo bản ghi kiểm toán |

---

### Bảng 5.9: Bảng `blockchain_anchor_jobs`

| Tên cột | Kiểu dữ liệu | Ràng buộc | Có null | Mô tả |
| :--- | :--- | :--- | :---: | :--- |
| `id` | `INTEGER` | PK, AUTOINCREMENT | Không | Mã định danh công việc neo bất đồng bộ |
| `entity_type` | `TEXT` | | Không | Loại thực thể cần neo |
| `entity_id` | `TEXT` | LOGICAL | Không | Mã thực thể cần neo |
| `payload_hash` | `TEXT` | | Không | Mã băm SHA-256 của dữ liệu |
| `status` | `TEXT` | DEFAULT `'PENDING'`, CHECK | Không | Trạng thái xử lý (`PENDING`, `PROCESSING`, `RETRYING`, `CONFIRMED`, `FAILED_FINAL`) |
| `retry_count` | `INTEGER` | DEFAULT `0` | Có | Số lần thử lại |
| `last_error` | `TEXT` | | Có | Lỗi gần nhất khi gọi EVM |
| `next_retry_at` | `DATETIME` | DEFAULT `CURRENT_TIMESTAMP` | Có | Thời điểm dự kiến thử lại tiếp theo |
| `tx_hash` | `TEXT` | | Có | Mã giao dịch sau khi neo thành công |
| `created_at` | `DATETIME` | DEFAULT `CURRENT_TIMESTAMP` | Có | Thời điểm tạo job |
| `started_at` | `DATETIME` | | Có | Thời điểm worker bắt đầu xử lý |
| `completed_at` | `DATETIME` | | Có | Thời điểm hoàn tất job |

---

### Bảng 5.10: Bảng `blockchain_anchor_queue` *(Legacy / Unused trong runtime)*

| Tên cột | Kiểu dữ liệu | Ràng buộc | Có null | Mô tả |
| :--- | :--- | :--- | :---: | :--- |
| `id` | `TEXT` | PK | Không | Mã định danh mục hàng đợi cũ |
| `payload_type` | `TEXT` | | Không | Loại dữ liệu neo |
| `payload_id` | `TEXT` | | Không | Mã đối tượng neo |
| `payload_hash` | `TEXT` | | Không | Mã băm SHA-256 |
| `canonical_json` | `TEXT` | | Có | Chuỗi JSON đã chuẩn hóa |
| `status` | `TEXT` | DEFAULT `'PENDING'`, IDX | Có | Trạng thái xử lý |
| `retry_count` | `INTEGER` | DEFAULT `0` | Có | Số lần đã thử lại |
| `max_retries` | `INTEGER` | DEFAULT `5` | Có | Số lần thử lại tối đa |
| `last_error` | `TEXT` | | Có | Lỗi gần nhất |
| `last_attempt_at` | `DATETIME` | | Có | Thời điểm thử gần nhất |
| `next_retry_at` | `DATETIME` | IDX | Có | Thời điểm thử lại kế tiếp |
| `tx_hash` | `TEXT` | | Có | Mã giao dịch Blockchain |
| `block_number` | `INTEGER` | | Có | Số thứ tự block |
| `created_at` | `DATETIME` | | Có | Thời điểm tạo bản ghi |
| `updated_at` | `DATETIME` | | Có | Thời điểm cập nhật bản ghi |

---

### Bảng 5.11: Bảng `otp_codes`

| Tên cột | Kiểu dữ liệu | Ràng buộc | Có null | Mô tả |
| :--- | :--- | :--- | :---: | :--- |
| `id` | `INTEGER` | PK, AUTOINCREMENT | Không | Mã định danh mã OTP |
| `email` | `TEXT` | IDX | Không | Địa chỉ email nhận mã OTP |
| `code` | `TEXT` | | Không | Mã xác thực OTP 6 chữ số |
| `type` | `TEXT` | DEFAULT `'LOGIN'`, CHECK | Có | Mục đích OTP (`LOGIN`, `REGISTER`, `RESET_PASSWORD`) |
| `expires_at` | `DATETIME` | | Không | Thời điểm hết hạn mã OTP |
| `is_used` | `INTEGER` | DEFAULT `0` | Có | Trạng thái đã sử dụng (`0`: chưa, `1`: đã dùng) |
| `created_at` | `DATETIME` | DEFAULT `CURRENT_TIMESTAMP` | Có | Thời điểm tạo mã OTP |

---

### Bảng 5.12: Bảng `ai_assessments`

| Tên cột | Kiểu dữ liệu | Ràng buộc | Có null | Mô tả |
| :--- | :--- | :--- | :---: | :--- |
| `id` | `INTEGER` | PK, AUTOINCREMENT | Không | Mã định danh kết quả đánh giá AI |
| `tree_id` | `INTEGER` | FK (`trees.id`, CASCADE), IDX | Có | Mã cây được Gemini AI đánh giá |
| `assessment_type` | `TEXT` | CHECK, IDX | Không | Loại đánh giá (`HEALTH`, `CLIMATE_MATCH`, `RISK`, `CARE_PLAN`) |
| `score` | `REAL` | | Có | Điểm số đánh giá |
| `grade` | `TEXT` | | Có | Xếp hạng sức khỏe |
| `risk_level` | `TEXT` | CHECK | Có | Mức độ rủi ro dự báo |
| `summary` | `TEXT` | | Có | Tóm tắt kết quả phân tích AI |
| `details` | `TEXT` | | Có | Chi tiết khuyến nghị (JSON/Text) |
| `data_hash` | `TEXT` | | Có | Mã băm SHA-256 của kết quả AI |
| `tx_hash` | `TEXT` | | Có | Mã giao dịch Blockchain (nếu đã neo) |
| `anchor_status` | `TEXT` | DEFAULT `'NOT_ANCHORED'`, CHECK | Có | Trạng thái neo Blockchain |
| `created_at` | `DATETIME` | DEFAULT `CURRENT_TIMESTAMP` | Có | Thời điểm thực hiện đánh giá |

---

### Bảng 5.13: Bảng `notifications`

| Tên cột | Kiểu dữ liệu | Ràng buộc | Có null | Mô tả |
| :--- | :--- | :--- | :---: | :--- |
| `id` | `TEXT` | PK | Không | Mã định danh thông báo |
| `user_id` | `INTEGER` | FK (`users.id`, CASCADE), IDX | Có | Mã người nhận cụ thể (nếu gửi đích danh) |
| `target_role` | `TEXT` | IDX | Có | Nhóm vai trò nhận thông báo (`ADMIN`, `STAFF`) |
| `title` | `TEXT` | | Không | Tiêu đề thông báo |
| `message` | `TEXT` | | Không | Nội dung thông báo |
| `type` | `TEXT` | | Không | Loại sự kiện thông báo |
| `severity` | `TEXT` | DEFAULT `'INFO'` | Không | Mức độ thông báo (`INFO`, `WARNING`, `CRITICAL`) |
| `entity_type` | `TEXT` | | Có | Loại đối tượng liên kết |
| `entity_id` | `TEXT` | | Có | Mã đối tượng liên kết |
| `link_tab` | `TEXT` | | Có | Tab điều hướng trên giao diện |
| `link_id` | `TEXT` | | Có | ID đối tượng điều hướng |
| `is_read` | `INTEGER` | DEFAULT `0`, IDX | Không | Trạng thái đã đọc (`0`/`1`) |
| `created_at` | `DATETIME` | DEFAULT `CURRENT_TIMESTAMP`, IDX | Không | Thời điểm tạo thông báo |
| `read_at` | `DATETIME` | | Có | Thời điểm người dùng đọc thông báo |

---

### Bảng 5.14: Bảng `idempotency_keys`

| Tên cột | Kiểu dữ liệu | Ràng buộc | Có null | Mô tả |
| :--- | :--- | :--- | :---: | :--- |
| `key` | `TEXT` | PK | Không | Giá trị `X-Idempotency-Key` từ client |
| `method` | `TEXT` | | Không | Phương thức HTTP (`POST`, `PATCH`, ...) |
| `path` | `TEXT` | | Không | Đường dẫn API được gọi |
| `user_id` | `TEXT` | | Có | Mã người dùng gửi request |
| `request_hash` | `TEXT` | | Có | Mã băm SHA-256 Canonical JSON của payload |
| `status` | `TEXT` | DEFAULT `'COMPLETED'` | Có | Trạng thái khóa (`IN_PROGRESS`/`COMPLETED`) |
| `status_code` | `INTEGER` | | Không | Mã HTTP response đã lưu để replay |
| `response_json` | `TEXT` | | Không | Nội dung JSON response đã lưu |
| `created_at` | `DATETIME` | DEFAULT `CURRENT_TIMESTAMP` | Có | Thời điểm tạo khóa idempotency |

---

### Bảng 5.15: Bảng `departments`

| Tên cột | Kiểu dữ liệu | Ràng buộc | Có null | Mô tả |
| :--- | :--- | :--- | :---: | :--- |
| `id` | `TEXT` | PK | Không | Mã định danh ban chuyên trách |
| `code` | `TEXT` | UNIQUE | Không | Mã nghiệp vụ ban chuyên trách |
| `name` | `TEXT` | | Không | Tên ban chuyên trách |
| `description` | `TEXT` | | Có | Mô tả chức năng nhiệm vụ |
| `status` | `TEXT` | DEFAULT `'ACTIVE'` | Có | Trạng thái hoạt động |
| `created_at` | `DATETIME` | DEFAULT `CURRENT_TIMESTAMP` | Có | Thời điểm tạo bản ghi |

---

### Bảng 5.16: Bảng `operational_zones`

| Tên cột | Kiểu dữ liệu | Ràng buộc | Có null | Mô tả |
| :--- | :--- | :--- | :---: | :--- |
| `id` | `TEXT` | PK | Không | Mã định danh địa bàn vận hành |
| `code` | `TEXT` | UNIQUE | Không | Mã địa bàn (quận/khu vực) |
| `name` | `TEXT` | | Không | Tên địa bàn vận hành |
| `district` | `TEXT` | | Có | Tên quận/huyện |
| `description` | `TEXT` | | Có | Mô tả phạm vi địa bàn |
| `boundary_geometry` | `TEXT` | | Có | Dữ liệu ranh giới địa lý GeoJSON |
| `status` | `TEXT` | DEFAULT `'ACTIVE'` | Có | Trạng thái hoạt động |
| `created_at` | `DATETIME` | DEFAULT `CURRENT_TIMESTAMP` | Có | Thời điểm tạo bản ghi |

---

### Bảng 5.17: Bảng `routes`

| Tên cột | Kiểu dữ liệu | Ràng buộc | Có null | Mô tả |
| :--- | :--- | :--- | :---: | :--- |
| `id` | `TEXT` | PK | Không | Mã định danh tuyến đường |
| `zone_id` | `TEXT` | FK (`operational_zones.id`, SET NULL) | Có | Mã địa bàn chứa tuyến đường |
| `code` | `TEXT` | UNIQUE | Không | Mã tuyến đường |
| `name` | `TEXT` | | Không | Tên tuyến đường |
| `description` | `TEXT` | | Có | Mô tả tuyến đường |
| `start_point` | `TEXT` | | Có | Điểm đầu tuyến |
| `end_point` | `TEXT` | | Có | Điểm cuối tuyến |
| `total_trees_count` | `INTEGER` | DEFAULT `0` | Có | Tổng số cây trên tuyến |
| `status` | `TEXT` | DEFAULT `'ACTIVE'` | Có | Trạng thái tuyến đường |
| `created_at` | `DATETIME` | DEFAULT `CURRENT_TIMESTAMP` | Có | Thời điểm tạo bản ghi |

---

### Bảng 5.18: Bảng `teams`

| Tên cột | Kiểu dữ liệu | Ràng buộc | Có null | Mô tả |
| :--- | :--- | :--- | :---: | :--- |
| `id` | `TEXT` | PK | Không | Mã định danh tổ đội hiện trường |
| `department_id` | `TEXT` | FK (`departments.id`, SET NULL) | Có | Mã ban chuyên trách quản lý tổ đội |
| `code` | `TEXT` | UNIQUE | Không | Mã tổ đội |
| `name` | `TEXT` | | Không | Tên tổ đội |
| `leader_user_id` | `TEXT` | | Có | Mã tài khoản tổ trưởng |
| `leader_name` | `TEXT` | | Có | Họ tên tổ trưởng |
| `leader_phone` | `TEXT` | | Có | Số điện thoại tổ trưởng |
| `member_user_ids` | `TEXT` | | Có | Danh sách ID thành viên (JSON) |
| `capabilities` | `TEXT` | | Có | Năng lực chuyên môn của tổ đội (JSON) |
| `assigned_equipment_ids` | `TEXT` | | Có | Danh sách thiết bị được biên chế (JSON) |
| `status` | `TEXT` | DEFAULT `'AVAILABLE'` | Có | Trạng thái hành chính của tổ đội |
| `current_status` | `TEXT` | DEFAULT `'AVAILABLE'` | Có | Trạng thái sẵn sàng tác nghiệp hiện tại |
| `assigned_zone_id` | `TEXT` | | Có | Địa bàn phụ trách mặc định |
| `active_work_orders_count` | `INTEGER` | DEFAULT `0` | Có | Số lệnh công tác đang thực hiện |
| `created_at` | `DATETIME` | DEFAULT `CURRENT_TIMESTAMP` | Có | Thời điểm tạo bản ghi |
| `updated_at` | `DATETIME` | DEFAULT `CURRENT_TIMESTAMP` | Có | Thời điểm cập nhật gần nhất |

---

### Bảng 5.19: Bảng `equipment`

| Tên cột | Kiểu dữ liệu | Ràng buộc | Có null | Mô tả |
| :--- | :--- | :--- | :---: | :--- |
| `id` | `TEXT` | PK | Không | Mã định danh xe cơ giới / thiết bị |
| `code` | `TEXT` | UNIQUE | Không | Mã thiết bị |
| `name` | `TEXT` | | Không | Tên xe / thiết bị chuyên dụng |
| `type` | `TEXT` | | Không | Loại thiết bị (xe thang, xe cẩu, máy cưa...) |
| `plate_number` | `TEXT` | | Có | Biển số xe (nếu là phương tiện) |
| `status` | `TEXT` | DEFAULT `'AVAILABLE'` | Có | Trạng thái thiết bị (`AVAILABLE`, `IN_USE`, `MAINTENANCE`) |
| `capabilities` | `TEXT` | | Có | Nhóm năng lực đáp ứng (JSON) |
| `assigned_team_id` | `TEXT` | LOGICAL (`teams.id`) | Có | Mã tổ đội đang được giao thiết bị |
| `current_work_order_id` | `TEXT` | LOGICAL (`work_orders.id`) | Có | Mã lệnh công tác đang sử dụng thiết bị |
| `maintenance_note` | `TEXT` | | Có | Ghi chú bảo trì thiết bị |
| `created_at` | `DATETIME` | DEFAULT `CURRENT_TIMESTAMP` | Có | Thời điểm tạo bản ghi |
| `updated_at` | `DATETIME` | DEFAULT `CURRENT_TIMESTAMP` | Có | Thời điểm cập nhật gần nhất |

---

### Bảng 5.20: Bảng `work_orders`

| Tên cột | Kiểu dữ liệu | Ràng buộc | Có null | Mô tả |
| :--- | :--- | :--- | :---: | :--- |
| `id` | `TEXT` | PK | Không | Mã định danh lệnh công tác |
| `code` | `TEXT` | UNIQUE | Không | Mã lệnh công tác (VD: `WO-2026-001`) |
| `title` | `TEXT` | | Không | Tiêu đề lệnh công tác |
| `description` | `TEXT` | | Có | Mô tả chi tiết công việc |
| `type` | `TEXT` | | Không | Loại lệnh (`PLANNED_MAINTENANCE`, `INCIDENT_RESPONSE`, `EMERGENCY_RESPONSE`...) |
| `priority` | `TEXT` | | Không | Mức độ ưu tiên (`LOW`, `MEDIUM`, `HIGH`, `CRITICAL`) |
| `scope_type` | `TEXT` | | Không | Phạm vi thực hiện (tuyến, cây, sự cố) |
| `zone_id` | `TEXT` | LOGICAL (`operational_zones.id`) | Có | Mã địa bàn thực hiện |
| `route_id` | `TEXT` | LOGICAL (`routes.id`) | Có | Mã tuyến đường thực hiện |
| `route_corridor_name` | `TEXT` | | Có | Tên hành lang tuyến đường |
| `incident_id` | `TEXT` | LOGICAL (`incidents.id`) | Có | Mã sự cố nguồn (nếu là lệnh xử lý sự cố) |
| `campaign_id` | `TEXT` | LOGICAL (`campaigns.id`) | Có | Mã chiến dịch mùa bão liên kết |
| `status` | `TEXT` | | Không | Trạng thái tổng quát của lệnh |
| `workflow_status` | `TEXT` | | Không | Trạng thái quy trình (`DRAFT`, `PLANNED`, `ASSIGNED`, `IN_PROGRESS`, `VERIFIED`, `CLOSED`) |
| `sla_status` | `TEXT` | DEFAULT `'ON_TRACK'` | Có | Trạng thái tuân thủ hạn SLA |
| `scheduled_start` | `DATETIME` | | Có | Thời gian dự kiến bắt đầu |
| `scheduled_end` | `DATETIME` | | Có | Thời gian dự kiến kết thúc |
| `deadline` | `DATETIME` | | Có | Hạn chót hoàn thành SLA |
| `actual_start` | `DATETIME` | | Có | Thời gian bắt đầu thực tế |
| `actual_end` | `DATETIME` | | Có | Thời gian kết thúc thực tế |
| `hold_reason` | `TEXT` | | Có | Lý do tạm hoãn lệnh công tác |
| `held_by_user_id` | `TEXT` | | Có | Người thực hiện tạm hoãn |
| `held_at` | `DATETIME` | | Có | Thời điểm tạm hoãn |
| `required_capabilities` | `TEXT` | | Có | Yêu cầu năng lực tổ đội (JSON) |
| `required_equipment_ids` | `TEXT` | | Có | Yêu cầu thiết bị chuyên dụng (JSON) |
| `assigned_team_id` | `TEXT` | LOGICAL (`teams.id`) | Có | Mã tổ đội được phân công |
| `assigned_team_name` | `TEXT` | | Có | Tên tổ đội được phân công |
| `assigned_vehicle_name` | `TEXT` | | Có | Tên xe cơ giới được điều động |
| `assigned_vehicle_plate` | `TEXT` | | Có | Biển số xe điều động |
| `total_items` | `INTEGER` | DEFAULT `0` | Có | Tổng số cây trong checklist |
| `completed_items` | `INTEGER` | DEFAULT `0` | Có | Số cây đã hoàn thành |
| `skipped_items` | `INTEGER` | DEFAULT `0` | Có | Số cây bị bỏ qua |
| `failed_items` | `INTEGER` | DEFAULT `0` | Có | Số cây thực hiện thất bại |
| `progress_percent` | `INTEGER` | DEFAULT `0` | Có | Tỷ lệ phần trăm hoàn thành |
| `supervisor_user_id` | `TEXT` | | Có | Mã người giám sát / nghiệm thu |
| `supervisor_notes` | `TEXT` | | Có | Ghi chú nghiệm thu |
| `sla_target_minutes` | `INTEGER` | | Có | Thời lượng mục tiêu SLA (phút) |
| `is_overdue` | `INTEGER` | DEFAULT `0` | Có | Cờ quá hạn SLA (`0`/`1`) |
| `batch_index` | `INTEGER` | DEFAULT `1` | Có | Số thứ tự lô xử lý |
| `total_batches` | `INTEGER` | DEFAULT `1` | Có | Tổng số lô trong đợt |
| `backlog_trees_count` | `INTEGER` | DEFAULT `0` | Có | Số cây tồn đọng |
| `version` | `INTEGER` | DEFAULT `1` | Có | Phiên bản bản ghi (OCC) |
| `created_by_user_id` | `TEXT` | | Có | Mã người tạo lệnh công tác |
| `payload_hash` | `TEXT` | | Có | Mã băm SHA-256 lệnh công tác |
| `anchor_status` | `TEXT` | DEFAULT `'PENDING'` | Có | Trạng thái neo Blockchain |
| `retry_count` | `INTEGER` | DEFAULT `0` | Có | Số lần thử lại neo Blockchain |
| `last_error` | `TEXT` | | Có | Lỗi neo Blockchain gần nhất |
| `last_attempt_at` | `DATETIME` | | Có | Thời điểm thử neo gần nhất |
| `next_retry_at` | `DATETIME` | | Có | Thời điểm thử lại kế tiếp |
| `tx_hash` | `TEXT` | | Có | Mã giao dịch Blockchain |
| `created_at` | `DATETIME` | DEFAULT `CURRENT_TIMESTAMP` | Có | Thời điểm tạo lệnh công tác |
| `updated_at` | `DATETIME` | DEFAULT `CURRENT_TIMESTAMP` | Có | Thời điểm cập nhật gần nhất |

---

### Bảng 5.21: Bảng `work_order_items`

| Tên cột | Kiểu dữ liệu | Ràng buộc | Có null | Mô tả |
| :--- | :--- | :--- | :---: | :--- |
| `id` | `TEXT` | PK | Không | Mã định danh mục checklist cây |
| `work_order_id` | `TEXT` | FK (`work_orders.id`, CASCADE) | Không | Mã lệnh công tác chứa mục này |
| `tree_id` | `TEXT` | LOGICAL (`trees.id`) | Không | Mã cây cần thực hiện |
| `tree_street_code` | `TEXT` | | Có | Mã cây theo tuyến đường |
| `tree_display_name` | `TEXT` | | Có | Tên hiển thị của cây |
| `house_milestone` | `TEXT` | | Có | Số nhà / mốc vị trí cây |
| `sequence` | `INTEGER` | DEFAULT `1` | Có | Thứ tự thực hiện trên tuyến |
| `status` | `TEXT` | DEFAULT `'PENDING'` | Có | Trạng thái mục (`PENDING`, `COMPLETED`, `SKIPPED`, `FAILED`) |
| `result` | `TEXT` | | Có | Kết quả thực hiện chi tiết |
| `reason` | `TEXT` | | Có | Lý do thực hiện / ghi nhận |
| `skip_or_failure_reason` | `TEXT` | | Có | Lý do bỏ qua hoặc thất bại |
| `completed_at` | `DATETIME` | | Có | Thời điểm hoàn thành mục |
| `completed_by` | `TEXT` | | Có | Tên nhân viên hoàn thành |
| `completed_by_user_id` | `TEXT` | | Có | Mã tài khoản nhân viên hoàn thành |
| `evidence_before_image_url` | `TEXT` | | Có | Ảnh hiện trường trước khi xử lý |
| `evidence_after_image_url` | `TEXT` | | Có | Ảnh hiện trường sau khi xử lý |
| `notes` | `TEXT` | | Có | Ghi chú bổ sung |
| `version` | `INTEGER` | DEFAULT `1` | Có | Phiên bản chống xung đột ghi đồng thời (OCC) |
| `created_at` | `DATETIME` | DEFAULT `CURRENT_TIMESTAMP` | Có | Thời điểm tạo mục checklist |

---

### Bảng 5.22: Bảng `work_order_history`

| Tên cột | Kiểu dữ liệu | Ràng buộc | Có null | Mô tả |
| :--- | :--- | :--- | :---: | :--- |
| `id` | `TEXT` | PK | Không | Mã định danh dòng lịch sử lệnh công tác |
| `work_order_id` | `TEXT` | FK (`work_orders.id`, CASCADE) | Không | Mã lệnh công tác tương ứng |
| `actor_user_id` | `TEXT` | | Có | Mã người thực hiện thao tác |
| `actor_name` | `TEXT` | | Có | Tên người thực hiện thao tác |
| `previous_state` | `TEXT` | | Có | Trạng thái cũ (state) |
| `previous_status` | `TEXT` | | Có | Trạng thái cũ (status) |
| `newState` | `TEXT` | | Có | Trạng thái mới (state) |
| `new_status` | `TEXT` | | Có | Trạng thái mới (status) |
| `action` | `TEXT` | | Có | Hành động chuyển trạng thái |
| `reason` | `TEXT` | | Có | Lý do chuyển trạng thái |
| `previous_team_id` | `TEXT` | | Có | Mã tổ đội trước khi điều chuyển |
| `new_team_id` | `TEXT` | | Có | Mã tổ đội mới sau điều chuyển |
| `held_reason` | `TEXT` | | Có | Lý do tạm hoãn |
| `performed_by` | `TEXT` | | Có | Người thực hiện |
| `performed_at` | `DATETIME` | | Có | Thời điểm thực hiện |
| `created_at` | `DATETIME` | DEFAULT `CURRENT_TIMESTAMP` | Có | Thời điểm ghi nhận lịch sử |

---

### Bảng 5.23: Bảng `maintenance_rules`

| Tên cột | Kiểu dữ liệu | Ràng buộc | Có null | Mô tả |
| :--- | :--- | :--- | :---: | :--- |
| `id` | `TEXT` | PK | Không | Mã định danh quy tắc bảo dưỡng định kỳ |
| `code` | `TEXT` | UNIQUE | Không | Mã quy tắc |
| `name` | `TEXT` | | Không | Tên quy tắc bảo dưỡng |
| `scope_type` | `TEXT` | DEFAULT `'ROUTE'` | Có | Phạm vi áp dụng (`ROUTE`, ...) |
| `route_id` | `TEXT` | LOGICAL (`routes.id`), IDX | Có | Mã tuyến đường áp dụng quy tắc |
| `task_type` | `TEXT` | CHECK | Không | Loại công việc (`PRUNING`, `WATERING`, `FERTILIZATION`, `PEST_CONTROL`, `SURVEY`) |
| `priority` | `TEXT` | CHECK | Không | Mức độ ưu tiên mặc định |
| `interval_days` | `INTEGER` | DEFAULT `30` | Có | Chu kỳ lặp lại (ngày) |
| `required_capabilities` | `TEXT` | | Có | Năng lực yêu cầu để thực hiện |
| `is_active` | `INTEGER` | DEFAULT `1`, IDX | Có | Cờ kích hoạt quy tắc (`0`/`1`) |
| `created_at` | `DATETIME` | DEFAULT `CURRENT_TIMESTAMP` | Có | Thời điểm tạo quy tắc |
| `updated_at` | `DATETIME` | DEFAULT `CURRENT_TIMESTAMP` | Có | Thời điểm cập nhật quy tắc |

---

### Bảng 5.24: Bảng `campaigns`

| Tên cột | Kiểu dữ liệu | Ràng buộc | Có null | Mô tả |
| :--- | :--- | :--- | :---: | :--- |
| `id` | `TEXT` | PK | Không | Mã định danh chiến dịch |
| `code` | `TEXT` | UNIQUE | Không | Mã chiến dịch (VD: `CAMP-STORM-2026`) |
| `name` | `TEXT` | | Không | Tên chiến dịch mùa bão / hạ tán |
| `type` | `TEXT` | DEFAULT `'STORM_PREPARATION'`, IDX | Không | Loại chiến dịch |
| `status` | `TEXT` | DEFAULT `'ACTIVE'`, CHECK, IDX | Không | Trạng thái chiến dịch (`DETECTED`, `ACTIVE`, `IN_PROGRESS`, `NEAR_COMPLETION`, `RESOLVED`, `CLOSED`) |
| `target_corridor_ids` | `TEXT` | | Có | Danh sách mã tuyến trọng điểm (JSON) |
| `target_scope` | `TEXT` | DEFAULT `'ALL_CITY'` | Có | Phạm vi mục tiêu chiến dịch |
| `total_detected_trees` | `INTEGER` | DEFAULT `0` | Có | Tổng số cây phát hiện cần xử lý |
| `assigned_trees` | `INTEGER` | DEFAULT `0` | Có | Số cây đã được phân công |
| `in_progress_trees` | `INTEGER` | DEFAULT `0` | Có | Số cây đang xử lý |
| `field_completed_trees` | `INTEGER` | DEFAULT `0` | Có | Số cây đã xong tại hiện trường |
| `verified_trees` | `INTEGER` | DEFAULT `0` | Có | Số cây đã nghiệm thu |
| `resolved_trees` | `INTEGER` | DEFAULT `0` | Có | Số cây đã giải quyết xong |
| `remaining_trees` | `INTEGER` | DEFAULT `0` | Có | Số cây còn tồn đọng |
| `created_at` | `DATETIME` | DEFAULT `CURRENT_TIMESTAMP` | Có | Thời điểm tạo chiến dịch |
| `updated_at` | `DATETIME` | DEFAULT `CURRENT_TIMESTAMP` | Có | Thời điểm cập nhật chiến dịch |
| `resolved_at` | `DATETIME` | | Có | Thời điểm hoàn tất chiến dịch |
| `notes` | `TEXT` | | Có | Ghi chú điều hành chiến dịch |
| `history_json` | `TEXT` | | Có | Lịch sử chuyển trạng thái chiến dịch (JSON) |

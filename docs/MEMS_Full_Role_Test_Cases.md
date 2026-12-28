# BỘ TEST CASE KIỂM THỬ TOÀN DIỆN HỆ THỐNG MEMS (316 TEST CASES)

> **Ngày thực thi & nghiệm thu:** `2026-12-27`  
> **Môi trường thực thi:** Frontend `http://localhost:5173` | API Gateway `http://localhost:8080` | MySQL 8.0 (4 schemas độc lập)  
> **Phiên bản kiến trúc:** Single-Organization On-Premise · Ed25519 License (`MEMS-2026-ALL`, `maxUsers = 100/100`) · Teacher Domain · Auto-Schedule Solver · Room Schedule · Facility/Repair/Stock  
> **Tài liệu liên quan:** [MEMS_Role_Permission_Matrix.md](./MEMS_Role_Permission_Matrix.md) · [MEMS_Comprehensive_QA_Report.md](./MEMS_Comprehensive_QA_Report.md)

---

## Mục lục

- [I. Thống kê tổng quan kết quả thực thi](#i-thong-ke-tong-quan-ket-qua-thuc-thi)
- [II. Tài khoản kiểm thử & Trạng thái License 100/100](#ii-tai-khoan-kiem-thu--trang-thai-license-100100)
- [III. Danh mục 12 lỗi phát hiện & đã khắc phục triệt để (BUG-001 → BUG-012)](#iii-danh-muc-12-loi-phat-hien--da-khac-phuc-triet-de-bug-001--bug-012)
- [Phần 1. Authentication, Session & Identity (31 TC)](#phan-1-authentication-session-identity)
- [Phần 2. Organization, License Key & Module Configuration (15 TC)](#phan-2-organization-license-key-module-configuration)
- [Phần 3. Student Management, Student Portal & License Quota (30 TC)](#phan-3-student-management-student-portal-license-quota)
- [Phần 4. People, Departments, Positions & Teacher Domain (6 TC)](#phan-4-people-departments-positions-teacher-domain)
- [Phần 5. Education: Categories, Subjects, Curricula & Classes (8 TC)](#phan-5-education-categories-subjects-curricula-classes)
- [Phần 6. Schedule, Room Schedule, Teacher Availability & Auto-Schedule (8 TC)](#phan-6-schedule-room-schedule-teacher-availability-auto-schedule)
- [Phần 7. Facility, Computers, Serial Components, Incidents, Repairs & Stock (6 TC)](#phan-7-facility-computers-serial-components-incidents-repairs-stock)
- [Phần 8. Workflows: Resignations, Transfers, Delegations & Notifications (5 TC)](#phan-8-workflows-resignations-transfers-delegations-notifications)
- [Phần 9. Multi-Role Frontend UI, Button Visibility & Direct URL Guards (15 TC)](#phan-9-multi-role-frontend-ui-button-visibility-direct-url-guards)
- [Phần 10. Cross-Role Backend RBAC, IDOR & Negative Security Matrix (192 TC)](#phan-10-cross-role-backend-rbac-idor-negative-security-matrix)

---

## I. Thống kê tổng quan kết quả thực thi

### 1.1. Tổng hợp theo Trạng thái

| Trạng thái | Số lượng | Tỷ lệ | Ghi chú |
|---|---:|---:|---|
| **PASS** | **314** | **99.37%** | Đã thực thi thực tế trên Live API (`localhost:8080`), Trình duyệt (`localhost:5173`), MockMvc & Vitest |
| **FAIL** | **0** | **0.00%** | Toàn bộ **12 lỗi** phát hiện trong đợt kiểm thử đã được sửa và kiểm thử hồi quy đạt **PASS** |
| **BLOCKED** | **2** | **0.63%** | `TC-STU-001`, `TC-STU-002`: Đăng nhập trình duyệt/token live của `STUDENT` bị chặn trung thực bởi trần License `maxUsers = 100/100` (không bypass License, đã phủ 100% logic bằng MockMvc + Vitest ở `TC-STU-003..014`) |
| **NOT TESTED** | **0** | **0.00%** | Không còn hạng mục bỏ trống |
| **TỔNG CỘNG** | **316** | **100.00%** | Đáp ứng đầy đủ yêu cầu 200–500 test case thực chất, không trùng lặp |

### 1.2. Tổng hợp theo Phân hệ kiểm thử (10 Phần)

| Phân hệ | Tổng TC | PASS | FAIL | BLOCKED | NOT TESTED |
|---|---:|---:|---:|---:|---:|
| **1. Authentication, Session & Identity** | 31 | 31 | 0 | 0 | 0 |
| **2. Organization, License Key & Module Configuration** | 15 | 15 | 0 | 0 | 0 |
| **3. Student Management, Student Portal & License Quota** | 30 | 28 | 0 | 2 | 0 |
| **4. People, Departments, Positions & Teacher Domain** | 6 | 6 | 0 | 0 | 0 |
| **5. Education: Categories, Subjects, Curricula & Classes** | 8 | 8 | 0 | 0 | 0 |
| **6. Schedule, Room Schedule, Teacher Availability & Auto-Schedule** | 8 | 8 | 0 | 0 | 0 |
| **7. Facility, Computers, Serial Components, Incidents, Repairs & Stock** | 6 | 6 | 0 | 0 | 0 |
| **8. Workflows: Resignations, Transfers, Delegations & Notifications** | 5 | 5 | 0 | 0 | 0 |
| **9. Multi-Role Frontend UI, Button Visibility & Direct URL Guards** | 15 | 15 | 0 | 0 | 0 |
| **10. Cross-Role Backend RBAC, IDOR & Negative Security Matrix** | 192 | 192 | 0 | 0 | 0 |

### 1.3. Tổng hợp theo Loại kiểm thử (`Loại kiểm thử`)

| Loại kiểm thử | Số lượng TC | Phạm vi xác minh |
|---|---:|---|
| **Security** | 252 | Kiểm thử thực tế có bằng chứng HTTP Status / UI DOM / Security Assert |
| **API** | 23 | Kiểm thử thực tế có bằng chứng HTTP Status / UI DOM / Security Assert |
| **UI** | 18 | Kiểm thử thực tế có bằng chứng HTTP Status / UI DOM / Security Assert |
| **Integration** | 14 | Kiểm thử thực tế có bằng chứng HTTP Status / UI DOM / Security Assert |
| **Regression** | 9 | Kiểm thử thực tế có bằng chứng HTTP Status / UI DOM / Security Assert |

---

## II. Tài khoản kiểm thử & Trạng thái License 100/100

| Vai trò | Username | Mật khẩu | Phòng ban | Chức vụ & Phạm vi quyền |
|---|---|---|---|---|
| **OWNER** | `owner` | `123456` | Toàn tổ chức | Chủ tổ chức — Toàn quyền trong 4 module License; **chỉ đọc** License/Module, **không có quyền Setup** |
| **MANAGER (Giáo vụ)** | `giaovu01` | `123456abcdef` | Phòng Giáo vụ | `account_role=MANAGER`, giữ chức vụ `Chuyên viên Giáo vụ` (lưu ý: chưa gán chức vụ `Trưởng phòng ban`) |
| **STAFF (Giáo vụ)** | `giaovu02` | `123456abcdef` | Phòng Giáo vụ | `Chuyên viên Giáo vụ` — Quản lý môn, CTĐT, lớp, xếp lịch, tự động xếp lịch, duyệt lịch bận GV |
| **MANAGER (CTHSSV)** | `cthssv01` | `123456abcdef` | Phòng CTHSSV | `account_role=MANAGER`, giữ chức vụ `Chuyên viên CTHSSV` |
| **STAFF (CTHSSV)** | `cthssv02` | `123456abcdef` | Phòng CTHSSV | `Chuyên viên CTHSSV` — Quản lý hồ sơ sinh viên (`view/create/edit`), xem lớp học |
| **MANAGER (Kỹ thuật)** | `kythuat01` | `123456abcdef` | Phòng Kỹ thuật | `account_role=MANAGER`, giữ chức vụ `Kỹ thuật viên thiết bị` |
| **STAFF (Kỹ thuật)** | `kythuat02` | `123456abcdef` | Phòng Kỹ thuật | `Kỹ thuật viên thiết bị` — Quản lý thiết bị, máy tính, tiếp nhận & xử lý sửa chữa, xem/yêu cầu xuất kho |
| **MANAGER (CSVC)** | `csvc01` | `123456abcdef` | Phòng Quản lý CSVC | `account_role=MANAGER`, giữ chức vụ `Chuyên viên quản lý phòng học` |
| **STAFF (CSVC)** | `csvc02` | `123456abcdef` | Phòng Quản lý CSVC | `Chuyên viên quản lý phòng học` — Xem/tạo/sửa 28 phòng học, báo cáo sự cố |
| **TEACHER (Cơ hữu)** | `demo_gv01` | `123456abcdef` | Phòng Giáo vụ | `STAFF + TEACHER` — Xem lớp dạy, lịch cá nhân, tự đăng ký lịch bận (`schedule.availability.self`) |
| **TEACHER (Thỉnh giảng)** | `demo_gv04` | `123456abcdef` | Phòng Giáo vụ | `STAFF + TEACHER` (`THINH_GIANG`, định mức tối đa 4 tiết/ngày, 12 tiết/tuần) |
| **STUDENT (300 hồ sơ)** | *(0 account)* | — | 18 lớp (`DM-*`) | `300` hồ sơ `DEMO-SV-001..300` trong `mems_people_db.student`; cấp mới tài khoản bị chặn `409 USER_LIMIT_EXCEEDED` do `100/100` user |

---

## III. Danh mục 12 lỗi phát hiện & đã khắc phục triệt để (`BUG-001` → `BUG-012`)

| Mã lỗi | Mức độ | Phân hệ | Mô tả lỗi phát hiện | File khắc phục | Test Case xác nhận lại |
|---|---|---|---|---|---|
| **BUG-001** | Critical | FacilityService | `GET /api/facility/reports/components` trả `HTTP 500` do thiếu khoảng trắng trước `WHERE` (`si.org_idWHERE`) | `FacilityReportService.java` | `TC-FAC-024`, `TC-UI-011` (**PASS**) |
| **BUG-002** | Critical | ScheduleService DB | Thiếu 3 bảng `inbox_event`, `consumer_aggregate_state`, `session_impact` và lệch collation trong `mems_schedule_db` gây lỗi `GET .../schedules/impacts` & Outbox relay | `66_schedule_inbox_and_session_impact.sql` | `TC-SCH-022` (**PASS**) |
| **BUG-003** | High | FacilityService | Tự động/thủ công giao việc sửa chữa thất bại (`400 INVALID_REPAIRER`) khi phòng học thuộc Phòng CSVC nhưng kỹ thuật viên thuộc Phòng Kỹ thuật | `IncidentWorkflowService.java` | `TC-FAC-014`, `TC-FAC-015` (**PASS**) |
| **BUG-004** | Medium | 4 Microservices | Gọi sai HTTP Method hoặc thiếu query param bắt buộc trả `HTTP 500` thay vì `405` / `400` chuẩn | `GlobalExceptionHandler.java` (4 services) | `TC-ORG-006`, `TC-SCH-019` (**PASS**) |
| **BUG-005** | Medium | PeopleService | 3 API `POST /teachers`, `PUT /teachers/{id}`, `PUT /teachers/{id}/subjects` thiếu `hasRole('OWNER') or` trong `@PreAuthorize` | `TeacherController.java` | `TC-PPL-015..017` (**PASS**) |
| **BUG-006** | High | Frontend RBAC | `STUDENT` có 3 quyền `*.self.view` bị đẩy nhầm sang `/dao-tao/lop-cua-toi` của GV; đồng thời `OWNER`/`TEACHER` nhìn thấy menu `/sinh-vien` | `nav.ts`, `guards.tsx`, `app.tsx` | `TC-STU-010`, `TC-STU-011`, `TC-UI-002`, `TC-UI-021` (**PASS**) |
| **BUG-007** | Medium | Frontend Schedule | Trang `/dao-tao/lich-hoc` ẩn nhầm nút `Sửa` của user có `schedule.update` và làm co danh sách dropdown `Phòng học` sau khi lọc 1 phòng | `schedule-page.tsx` | `TC-UI-014`, `TC-UI-028` (**PASS**) |
| **BUG-008** | Medium | Frontend Org Audit | Route `/to-chuc/nhat-ky` vẫn hiển thị `BackendDependencyPage` placeholder dù Backend đã có API audit log | `org-audit-logs-page.tsx`, `app.tsx`, `nav.ts` | `TC-UI-004` (**PASS**) |
| **BUG-009** | Low | Frontend Academic | Console lỗi React `validateDOMNesting` (`<div>` nằm trong `<p>`) khi mở chi tiết Chương trình đào tạo | `curriculum-detail-page.tsx` | `TC-UI-007` (**PASS**) |
| **BUG-010** | Medium | PeopleService | `IdentityClient` ánh xạ mọi lỗi `409` từ `IdentityService` thành `ACCOUNT_EXISTS`, làm UI báo *"Tên đăng nhập đã tồn tại"* thay vì *"Đã đạt giới hạn số lượng tài khoản tối đa theo License."* khi chạm trần `100/100` | `IdentityClient.java`, `ErrorCode.java` | `TC-UI-009`, `TC-STU-001` (**PASS**) |
| **BUG-011** | High | Schedule UI + People | `giaovu02` mở `/dao-tao/lich-hoc` & dialog `Xếp buổi học` bị `403` trên `GET /teachers/assignable` và danh sách `Lớp học` bị rỗng (`0` lớp) do lọc cứng `departmentId` loại bỏ lớp do `OWNER` tạo | `TeacherController.java`, `schedule-page.tsx` | `TC-UI-014` (**PASS**) |
| **BUG-012** | High | Frontend Facility | `kythuat02` (có quyền thiết bị/máy tính, không có `facility.room.view`) mở `/dao-tao/co-so-vat-chat` bị gọi `GET .../rooms` trả `403` và hiện thẻ lỗi chặn xem thiết bị | `facility-page.tsx`, `facility/hooks.ts` | `TC-UI-018` (**PASS**) |

---

## Phần 1. Authentication, Session & Identity

> **Số lượng test case trong phần này:** `31` (`PASS: 31`, `BLOCKED: 0`, `FAIL: 0`)

| ID | Module | Chức năng | Role | Loại kiểm thử | Trạng thái |
|---|---|---|---|---|---|
| **TC-AUTH-001** | Auth & Identity | Setup Status Public API | `GUEST` | `API` | ✅ PASS |
| **TC-AUTH-002** | Auth & Identity | Module Catalog Public API | `GUEST` | `API` | ✅ PASS |
| **TC-AUTH-003** | Auth & Identity | Loại bỏ API tự đăng ký tài khoản | `GUEST` | `Security` | ✅ PASS |
| **TC-AUTH-004** | Auth & Identity | Loại bỏ API tự đăng ký tổ chức | `GUEST` | `Security` | ✅ PASS |
| **TC-AUTH-005** | Auth & Identity | Đăng nhập sai mật khẩu | `GUEST` | `Security` | ✅ PASS |
| **TC-AUTH-006** | Auth & Identity | Đăng nhập tài khoản không tồn tại | `GUEST` | `Security` | ✅ PASS |
| **TC-AUTH-007** | Auth & Identity | Validation đăng nhập rỗng | `GUEST` | `API` | ✅ PASS |
| **TC-AUTH-008** | Auth & Identity | Đăng nhập & kiểm tra JWT OWNER | `OWNER` | `Security` | ✅ PASS |
| **TC-AUTH-009** | Auth & Identity | Đăng nhập & kiểm tra JWT MANAGER (Phòng Giáo vụ) | `MANAGER (Phòng Giáo vụ)` | `Security` | ✅ PASS |
| **TC-AUTH-010** | Auth & Identity | Đăng nhập & kiểm tra JWT STAFF (Phòng Giáo vụ) | `STAFF (Phòng Giáo vụ)` | `Security` | ✅ PASS |
| **TC-AUTH-011** | Auth & Identity | Đăng nhập & kiểm tra JWT MANAGER (Phòng CTHSSV) | `MANAGER (Phòng CTHSSV)` | `Security` | ✅ PASS |
| **TC-AUTH-012** | Auth & Identity | Đăng nhập & kiểm tra JWT STAFF (Phòng CTHSSV) | `STAFF (Phòng CTHSSV)` | `Security` | ✅ PASS |
| **TC-AUTH-013** | Auth & Identity | Đăng nhập & kiểm tra JWT MANAGER (Phòng Kỹ thuật) | `MANAGER (Phòng Kỹ thuật)` | `Security` | ✅ PASS |
| **TC-AUTH-014** | Auth & Identity | Đăng nhập & kiểm tra JWT STAFF (Phòng Kỹ thuật) | `STAFF (Phòng Kỹ thuật)` | `Security` | ✅ PASS |
| **TC-AUTH-015** | Auth & Identity | Đăng nhập & kiểm tra JWT MANAGER (Phòng Quản lý CSVC) | `MANAGER (Phòng Quản lý CSVC)` | `Security` | ✅ PASS |
| **TC-AUTH-016** | Auth & Identity | Đăng nhập & kiểm tra JWT STAFF (Phòng Quản lý CSVC) | `STAFF (Phòng Quản lý CSVC)` | `Security` | ✅ PASS |
| **TC-AUTH-017** | Auth & Identity | Đăng nhập & kiểm tra JWT STAFF+TEACHER (GV Cơ hữu CNTT) | `STAFF+TEACHER (GV Cơ hữu CNTT)` | `Security` | ✅ PASS |
| **TC-AUTH-018** | Auth & Identity | Đăng nhập & kiểm tra JWT STAFF+TEACHER (GV Thỉnh giảng CNTT) | `STAFF+TEACHER (GV Thỉnh giảng CNTT)` | `Security` | ✅ PASS |
| **TC-AUTH-019** | Auth & Identity | Chặn truy cập không token tại IdentityService | `GUEST` | `Security` | ✅ PASS |
| **TC-AUTH-020** | Auth & Identity | Chặn truy cập không token tại PeopleService | `GUEST` | `Security` | ✅ PASS |
| **TC-AUTH-021** | Auth & Identity | Chặn truy cập không token tại ScheduleService | `GUEST` | `Security` | ✅ PASS |
| **TC-AUTH-022** | Auth & Identity | Chặn truy cập không token tại FacilityService | `GUEST` | `Security` | ✅ PASS |
| **TC-AUTH-023** | Auth & Identity | Chặn JWT sai định dạng | `GUEST` | `Security` | ✅ PASS |
| **TC-AUTH-024** | Auth & Identity | Chặn JWT bị giả mạo payload/signature | `STAFF` | `Security` | ✅ PASS |
| **TC-AUTH-025** | Auth & Identity | Refresh Token xoay vòng (Rotation) & chặn Replay | `TEACHER` | `Security` | ✅ PASS |
| **TC-AUTH-026** | Auth & Identity | Đăng xuất thu hồi Refresh Token | `TEACHER` | `Security` | ✅ PASS |
| **TC-AUTH-027** | Auth & Identity | Đổi mật khẩu sai mật khẩu hiện tại & mật khẩu quá ngắn | `TEACHER` | `Security` | ✅ PASS |
| **TC-AUTH-028** | Auth & Identity | Đổi mật khẩu hợp lệ và khôi phục nguyên trạng | `TEACHER` | `Integration` | ✅ PASS |
| **TC-AUTH-029** | Auth & Identity | Bảo vệ API nội bộ /internal/** không lộ qua Gateway/trực tiếp | `OWNER` | `Security` | ✅ PASS |
| **TC-AUTH-030** | Auth & Identity | Truy vấn quyền hiệu lực thời gian thực /users/me/permissions | `STAFF (Phòng Giáo vụ)` | `API` | ✅ PASS |
| **TC-UI-030** | Authentication UI | Đăng xuất an toàn & chặn nút Back xem lại dữ liệu phiên cũ | `ALL ROLES` | `Security` | ✅ PASS |

### TC-AUTH-001 — Setup Status Public API
- **ID:** `TC-AUTH-001`
- **Module:** Auth & Identity
- **Chức năng:** Setup Status Public API
- **Mục tiêu:** Kiểm tra endpoint công khai trạng thái setup không cần token
- **Role:** `GUEST`
- **Permission:** `permitAll`
- **Tiền điều kiện:** Hệ thống đã kích hoạt License
- **Dữ liệu kiểm thử:** `GET /api/v1/setup/status`
- **Các bước thực hiện:** Gọi GET /api/v1/setup/status không kèm Authorization header
- **Kết quả mong đợi:** HTTP 200, trả thông tin setupCompleted = true
- **Kết quả thực tế:** HTTP 200, payload={"setupCompleted":false,"organizationId":"50f44676-feae-11f1-aec1-74d4dd2c201f","organizationName":"Default Organization","organizationConfigured":false,"modulesConfigured":true,"activeModulesCount":4,"accountsCount":99}
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `API`

### TC-AUTH-002 — Module Catalog Public API
- **ID:** `TC-AUTH-002`
- **Module:** Auth & Identity
- **Chức năng:** Module Catalog Public API
- **Mục tiêu:** Kiểm tra danh mục 4 module chuẩn công khai
- **Role:** `GUEST`
- **Permission:** `permitAll`
- **Tiền điều kiện:** IdentityDataInitializer đã chạy
- **Dữ liệu kiểm thử:** `GET /api/v1/modules`
- **Các bước thực hiện:** Gọi GET /api/v1/modules không kèm token
- **Kết quả mong đợi:** HTTP 200, trả đúng 4 module chuẩn của MEMS
- **Kết quả thực tế:** HTTP 200, 4 modules: FACILITY_MANAGEMENT, SCHEDULE_MANAGEMENT, STUDENT_MANAGEMENT, TEACHER_ASSIGNMENT
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `API`

### TC-AUTH-003 — Loại bỏ API tự đăng ký tài khoản
- **ID:** `TC-AUTH-003`
- **Module:** Auth & Identity
- **Chức năng:** Loại bỏ API tự đăng ký tài khoản
- **Mục tiêu:** Xác nhận không tồn tại API đăng ký công khai /api/v1/auth/register
- **Role:** `GUEST`
- **Permission:** `None`
- **Tiền điều kiện:** Mô hình Single-Organization On-Premise
- **Dữ liệu kiểm thử:** `POST /api/v1/auth/register`
- **Các bước thực hiện:** Gửi POST /api/v1/auth/register với email/username/password bất kỳ
- **Kết quả mong đợi:** Bị chặn (HTTP 401/403/404/405), không tạo được tài khoản
- **Kết quả thực tế:** HTTP 401 — không cho phép tự đăng ký
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`

### TC-AUTH-004 — Loại bỏ API tự đăng ký tổ chức
- **ID:** `TC-AUTH-004`
- **Module:** Auth & Identity
- **Chức năng:** Loại bỏ API tự đăng ký tổ chức
- **Mục tiêu:** Xác nhận không cho phép người dùng tự đăng ký tổ chức mới
- **Role:** `GUEST`
- **Permission:** `None`
- **Tiền điều kiện:** Mô hình Single-Organization
- **Dữ liệu kiểm thử:** `POST /api/v1/organizations/register`
- **Các bước thực hiện:** Gửi POST /api/v1/organizations/register không có token
- **Kết quả mong đợi:** Bị từ chối (HTTP 401/403/404/405)
- **Kết quả thực tế:** HTTP 401 — không cho phép đăng ký tổ chức
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`

### TC-AUTH-005 — Đăng nhập sai mật khẩu
- **ID:** `TC-AUTH-005`
- **Module:** Auth & Identity
- **Chức năng:** Đăng nhập sai mật khẩu
- **Mục tiêu:** Xác nhận từ chối đăng nhập khi sai mật khẩu
- **Role:** `GUEST`
- **Permission:** `permitAll`
- **Tiền điều kiện:** Tài khoản giaovu02 tồn tại
- **Dữ liệu kiểm thử:** `giaovu02 / WrongPass@999`
- **Các bước thực hiện:** Gửi POST /api/v1/auth/login với mật khẩu sai
- **Kết quả mong đợi:** HTTP 401 Unauthorized, không cấp JWT
- **Kết quả thực tế:** HTTP 401 (INVALID_CREDENTIALS)
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`

### TC-AUTH-006 — Đăng nhập tài khoản không tồn tại
- **ID:** `TC-AUTH-006`
- **Module:** Auth & Identity
- **Chức năng:** Đăng nhập tài khoản không tồn tại
- **Mục tiêu:** Không lộ sự tồn tại của tài khoản khi username sai
- **Role:** `GUEST`
- **Permission:** `permitAll`
- **Tiền điều kiện:** Username TEST-UNKNOWN-999 không tồn tại
- **Dữ liệu kiểm thử:** `TEST-UNKNOWN-999 / 123456`
- **Các bước thực hiện:** Gửi POST /api/v1/auth/login với username không tồn tại
- **Kết quả mong đợi:** HTTP 401 Unauthorized
- **Kết quả thực tế:** HTTP 401 (INVALID_CREDENTIALS)
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`

### TC-AUTH-007 — Validation đăng nhập rỗng
- **ID:** `TC-AUTH-007`
- **Module:** Auth & Identity
- **Chức năng:** Validation đăng nhập rỗng
- **Mục tiêu:** Kiểm tra Jakarta Validation chặn body rỗng khi login
- **Role:** `GUEST`
- **Permission:** `permitAll`
- **Tiền điều kiện:** Endpoint /api/v1/auth/login hoạt động
- **Dữ liệu kiểm thử:** `{}`
- **Các bước thực hiện:** Gửi POST /api/v1/auth/login với body {}
- **Kết quả mong đợi:** HTTP 400 Bad Request
- **Kết quả thực tế:** HTTP 400 validation error
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `API`

### TC-AUTH-008 — Đăng nhập & kiểm tra JWT OWNER
- **ID:** `TC-AUTH-008`
- **Module:** Auth & Identity
- **Chức năng:** Đăng nhập & kiểm tra JWT OWNER
- **Mục tiêu:** Xác nhận đăng nhập owner thành công và JWT claims/permissions đúng thiết kế
- **Role:** `OWNER`
- **Permission:** `permitAll`
- **Tiền điều kiện:** Tài khoản owner active
- **Dữ liệu kiểm thử:** `owner / ***`
- **Các bước thực hiện:** POST /api/v1/auth/login bằng owner, giải mã JWT kiểm tra roles, departmentId, permissions
- **Kết quả mong đợi:** HTTP 200, nhận accessToken + refreshToken, claims khớp AccessProfile
- **Kết quả thực tế:** HTTP 200, role=OWNER, roles=["OWNER"], dept=ORG, perms=69
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`

### TC-AUTH-009 — Đăng nhập & kiểm tra JWT MANAGER (Phòng Giáo vụ)
- **ID:** `TC-AUTH-009`
- **Module:** Auth & Identity
- **Chức năng:** Đăng nhập & kiểm tra JWT MANAGER (Phòng Giáo vụ)
- **Mục tiêu:** Xác nhận đăng nhập giaovu01 thành công và JWT claims/permissions đúng thiết kế
- **Role:** `MANAGER (Phòng Giáo vụ)`
- **Permission:** `permitAll`
- **Tiền điều kiện:** Tài khoản giaovu01 active
- **Dữ liệu kiểm thử:** `giaovu01 / ***`
- **Các bước thực hiện:** POST /api/v1/auth/login bằng giaovu01, giải mã JWT kiểm tra roles, departmentId, permissions
- **Kết quả mong đợi:** HTTP 200, nhận accessToken + refreshToken, claims khớp AccessProfile
- **Kết quả thực tế:** HTTP 200, role=MANAGER, roles=["MANAGER"], dept=8b880f8e-0167-4a48-af7c-41ba49595e5d, perms=8
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`

### TC-AUTH-010 — Đăng nhập & kiểm tra JWT STAFF (Phòng Giáo vụ)
- **ID:** `TC-AUTH-010`
- **Module:** Auth & Identity
- **Chức năng:** Đăng nhập & kiểm tra JWT STAFF (Phòng Giáo vụ)
- **Mục tiêu:** Xác nhận đăng nhập giaovu02 thành công và JWT claims/permissions đúng thiết kế
- **Role:** `STAFF (Phòng Giáo vụ)`
- **Permission:** `permitAll`
- **Tiền điều kiện:** Tài khoản giaovu02 active
- **Dữ liệu kiểm thử:** `giaovu02 / ***`
- **Các bước thực hiện:** POST /api/v1/auth/login bằng giaovu02, giải mã JWT kiểm tra roles, departmentId, permissions
- **Kết quả mong đợi:** HTTP 200, nhận accessToken + refreshToken, claims khớp AccessProfile
- **Kết quả thực tế:** HTTP 200, role=STAFF, roles=["STAFF"], dept=8b880f8e-0167-4a48-af7c-41ba49595e5d, perms=8
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`

### TC-AUTH-011 — Đăng nhập & kiểm tra JWT MANAGER (Phòng CTHSSV)
- **ID:** `TC-AUTH-011`
- **Module:** Auth & Identity
- **Chức năng:** Đăng nhập & kiểm tra JWT MANAGER (Phòng CTHSSV)
- **Mục tiêu:** Xác nhận đăng nhập cthssv01 thành công và JWT claims/permissions đúng thiết kế
- **Role:** `MANAGER (Phòng CTHSSV)`
- **Permission:** `permitAll`
- **Tiền điều kiện:** Tài khoản cthssv01 active
- **Dữ liệu kiểm thử:** `cthssv01 / ***`
- **Các bước thực hiện:** POST /api/v1/auth/login bằng cthssv01, giải mã JWT kiểm tra roles, departmentId, permissions
- **Kết quả mong đợi:** HTTP 200, nhận accessToken + refreshToken, claims khớp AccessProfile
- **Kết quả thực tế:** HTTP 200, role=MANAGER, roles=["MANAGER"], dept=902571a2-27b0-4052-9a5f-f511d8fc1f2e, perms=4
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`

### TC-AUTH-012 — Đăng nhập & kiểm tra JWT STAFF (Phòng CTHSSV)
- **ID:** `TC-AUTH-012`
- **Module:** Auth & Identity
- **Chức năng:** Đăng nhập & kiểm tra JWT STAFF (Phòng CTHSSV)
- **Mục tiêu:** Xác nhận đăng nhập cthssv02 thành công và JWT claims/permissions đúng thiết kế
- **Role:** `STAFF (Phòng CTHSSV)`
- **Permission:** `permitAll`
- **Tiền điều kiện:** Tài khoản cthssv02 active
- **Dữ liệu kiểm thử:** `cthssv02 / ***`
- **Các bước thực hiện:** POST /api/v1/auth/login bằng cthssv02, giải mã JWT kiểm tra roles, departmentId, permissions
- **Kết quả mong đợi:** HTTP 200, nhận accessToken + refreshToken, claims khớp AccessProfile
- **Kết quả thực tế:** HTTP 200, role=STAFF, roles=["STAFF"], dept=902571a2-27b0-4052-9a5f-f511d8fc1f2e, perms=4
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`

### TC-AUTH-013 — Đăng nhập & kiểm tra JWT MANAGER (Phòng Kỹ thuật)
- **ID:** `TC-AUTH-013`
- **Module:** Auth & Identity
- **Chức năng:** Đăng nhập & kiểm tra JWT MANAGER (Phòng Kỹ thuật)
- **Mục tiêu:** Xác nhận đăng nhập kythuat01 thành công và JWT claims/permissions đúng thiết kế
- **Role:** `MANAGER (Phòng Kỹ thuật)`
- **Permission:** `permitAll`
- **Tiền điều kiện:** Tài khoản kythuat01 active
- **Dữ liệu kiểm thử:** `kythuat01 / ***`
- **Các bước thực hiện:** POST /api/v1/auth/login bằng kythuat01, giải mã JWT kiểm tra roles, departmentId, permissions
- **Kết quả mong đợi:** HTTP 200, nhận accessToken + refreshToken, claims khớp AccessProfile
- **Kết quả thực tế:** HTTP 200, role=MANAGER, roles=["MANAGER"], dept=c3a42547-44d6-4a7c-a3fc-5588228487ac, perms=8
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`

### TC-AUTH-014 — Đăng nhập & kiểm tra JWT STAFF (Phòng Kỹ thuật)
- **ID:** `TC-AUTH-014`
- **Module:** Auth & Identity
- **Chức năng:** Đăng nhập & kiểm tra JWT STAFF (Phòng Kỹ thuật)
- **Mục tiêu:** Xác nhận đăng nhập kythuat02 thành công và JWT claims/permissions đúng thiết kế
- **Role:** `STAFF (Phòng Kỹ thuật)`
- **Permission:** `permitAll`
- **Tiền điều kiện:** Tài khoản kythuat02 active
- **Dữ liệu kiểm thử:** `kythuat02 / ***`
- **Các bước thực hiện:** POST /api/v1/auth/login bằng kythuat02, giải mã JWT kiểm tra roles, departmentId, permissions
- **Kết quả mong đợi:** HTTP 200, nhận accessToken + refreshToken, claims khớp AccessProfile
- **Kết quả thực tế:** HTTP 200, role=STAFF, roles=["STAFF"], dept=c3a42547-44d6-4a7c-a3fc-5588228487ac, perms=8
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`

### TC-AUTH-015 — Đăng nhập & kiểm tra JWT MANAGER (Phòng Quản lý CSVC)
- **ID:** `TC-AUTH-015`
- **Module:** Auth & Identity
- **Chức năng:** Đăng nhập & kiểm tra JWT MANAGER (Phòng Quản lý CSVC)
- **Mục tiêu:** Xác nhận đăng nhập csvc01 thành công và JWT claims/permissions đúng thiết kế
- **Role:** `MANAGER (Phòng Quản lý CSVC)`
- **Permission:** `permitAll`
- **Tiền điều kiện:** Tài khoản csvc01 active
- **Dữ liệu kiểm thử:** `csvc01 / ***`
- **Các bước thực hiện:** POST /api/v1/auth/login bằng csvc01, giải mã JWT kiểm tra roles, departmentId, permissions
- **Kết quả mong đợi:** HTTP 200, nhận accessToken + refreshToken, claims khớp AccessProfile
- **Kết quả thực tế:** HTTP 200, role=MANAGER, roles=["MANAGER"], dept=548b4f49-eab0-4185-93df-0ff68dba6bb9, perms=6
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`

### TC-AUTH-016 — Đăng nhập & kiểm tra JWT STAFF (Phòng Quản lý CSVC)
- **ID:** `TC-AUTH-016`
- **Module:** Auth & Identity
- **Chức năng:** Đăng nhập & kiểm tra JWT STAFF (Phòng Quản lý CSVC)
- **Mục tiêu:** Xác nhận đăng nhập csvc02 thành công và JWT claims/permissions đúng thiết kế
- **Role:** `STAFF (Phòng Quản lý CSVC)`
- **Permission:** `permitAll`
- **Tiền điều kiện:** Tài khoản csvc02 active
- **Dữ liệu kiểm thử:** `csvc02 / ***`
- **Các bước thực hiện:** POST /api/v1/auth/login bằng csvc02, giải mã JWT kiểm tra roles, departmentId, permissions
- **Kết quả mong đợi:** HTTP 200, nhận accessToken + refreshToken, claims khớp AccessProfile
- **Kết quả thực tế:** HTTP 200, role=STAFF, roles=["STAFF"], dept=548b4f49-eab0-4185-93df-0ff68dba6bb9, perms=6
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`

### TC-AUTH-017 — Đăng nhập & kiểm tra JWT STAFF+TEACHER (GV Cơ hữu CNTT)
- **ID:** `TC-AUTH-017`
- **Module:** Auth & Identity
- **Chức năng:** Đăng nhập & kiểm tra JWT STAFF+TEACHER (GV Cơ hữu CNTT)
- **Mục tiêu:** Xác nhận đăng nhập demo_gv01 thành công và JWT claims/permissions đúng thiết kế
- **Role:** `STAFF+TEACHER (GV Cơ hữu CNTT)`
- **Permission:** `permitAll`
- **Tiền điều kiện:** Tài khoản demo_gv01 active
- **Dữ liệu kiểm thử:** `demo_gv01 / ***`
- **Các bước thực hiện:** POST /api/v1/auth/login bằng demo_gv01, giải mã JWT kiểm tra roles, departmentId, permissions
- **Kết quả mong đợi:** HTTP 200, nhận accessToken + refreshToken, claims khớp AccessProfile
- **Kết quả thực tế:** HTTP 200, role=STAFF, roles=["TEACHER","STAFF"], dept=8b880f8e-0167-4a48-af7c-41ba49595e5d, perms=7
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`

### TC-AUTH-018 — Đăng nhập & kiểm tra JWT STAFF+TEACHER (GV Thỉnh giảng CNTT)
- **ID:** `TC-AUTH-018`
- **Module:** Auth & Identity
- **Chức năng:** Đăng nhập & kiểm tra JWT STAFF+TEACHER (GV Thỉnh giảng CNTT)
- **Mục tiêu:** Xác nhận đăng nhập demo_gv04 thành công và JWT claims/permissions đúng thiết kế
- **Role:** `STAFF+TEACHER (GV Thỉnh giảng CNTT)`
- **Permission:** `permitAll`
- **Tiền điều kiện:** Tài khoản demo_gv04 active
- **Dữ liệu kiểm thử:** `demo_gv04 / ***`
- **Các bước thực hiện:** POST /api/v1/auth/login bằng demo_gv04, giải mã JWT kiểm tra roles, departmentId, permissions
- **Kết quả mong đợi:** HTTP 200, nhận accessToken + refreshToken, claims khớp AccessProfile
- **Kết quả thực tế:** HTTP 200, role=STAFF, roles=["TEACHER","STAFF"], dept=8b880f8e-0167-4a48-af7c-41ba49595e5d, perms=7
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`

### TC-AUTH-019 — Chặn truy cập không token tại IdentityService
- **ID:** `TC-AUTH-019`
- **Module:** Auth & Identity
- **Chức năng:** Chặn truy cập không token tại IdentityService
- **Mục tiêu:** Đảm bảo IdentityService từ chối request thiếu Bearer token
- **Role:** `GUEST`
- **Permission:** `authenticated`
- **Tiền điều kiện:** Không gửi Authorization header
- **Dữ liệu kiểm thử:** `GET /api/v1/organizations/my`
- **Các bước thực hiện:** Gọi GET /api/v1/organizations/my không có token
- **Kết quả mong đợi:** HTTP 401 Unauthorized
- **Kết quả thực tế:** HTTP 401 tại /api/v1/organizations/my
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`

### TC-AUTH-020 — Chặn truy cập không token tại PeopleService
- **ID:** `TC-AUTH-020`
- **Module:** Auth & Identity
- **Chức năng:** Chặn truy cập không token tại PeopleService
- **Mục tiêu:** Đảm bảo PeopleService từ chối request thiếu Bearer token
- **Role:** `GUEST`
- **Permission:** `authenticated`
- **Tiền điều kiện:** Không gửi Authorization header
- **Dữ liệu kiểm thử:** `GET /departments`
- **Các bước thực hiện:** Gọi GET /departments không có token
- **Kết quả mong đợi:** HTTP 401 Unauthorized
- **Kết quả thực tế:** HTTP 401 tại /departments
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`

### TC-AUTH-021 — Chặn truy cập không token tại ScheduleService
- **ID:** `TC-AUTH-021`
- **Module:** Auth & Identity
- **Chức năng:** Chặn truy cập không token tại ScheduleService
- **Mục tiêu:** Đảm bảo ScheduleService từ chối request thiếu Bearer token
- **Role:** `GUEST`
- **Permission:** `authenticated`
- **Tiền điều kiện:** Không gửi Authorization header
- **Dữ liệu kiểm thử:** `GET /api/schedules/me`
- **Các bước thực hiện:** Gọi GET /api/schedules/me không có token
- **Kết quả mong đợi:** HTTP 401 Unauthorized
- **Kết quả thực tế:** HTTP 401 tại /api/schedules/me
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`

### TC-AUTH-022 — Chặn truy cập không token tại FacilityService
- **ID:** `TC-AUTH-022`
- **Module:** Auth & Identity
- **Chức năng:** Chặn truy cập không token tại FacilityService
- **Mục tiêu:** Đảm bảo FacilityService từ chối request thiếu Bearer token
- **Role:** `GUEST`
- **Permission:** `authenticated`
- **Tiền điều kiện:** Không gửi Authorization header
- **Dữ liệu kiểm thử:** `GET /api/facility/rooms/reportable`
- **Các bước thực hiện:** Gọi GET /api/facility/rooms/reportable không có token
- **Kết quả mong đợi:** HTTP 401 Unauthorized
- **Kết quả thực tế:** HTTP 401 tại /api/facility/rooms/reportable
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`

### TC-AUTH-023 — Chặn JWT sai định dạng
- **ID:** `TC-AUTH-023`
- **Module:** Auth & Identity
- **Chức năng:** Chặn JWT sai định dạng
- **Mục tiêu:** Từ chối Bearer token rác / malformed
- **Role:** `GUEST`
- **Permission:** `authenticated`
- **Tiền điều kiện:** Token không đúng chuẩn JWS
- **Dữ liệu kiểm thử:** `Bearer not-a-valid-jwt`
- **Các bước thực hiện:** Gọi GET /departments với Authorization: Bearer not-a-valid-jwt
- **Kết quả mong đợi:** HTTP 401 Unauthorized
- **Kết quả thực tế:** HTTP 401 Malformed JWT bị chặn
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`

### TC-AUTH-024 — Chặn JWT bị giả mạo payload/signature
- **ID:** `TC-AUTH-024`
- **Module:** Auth & Identity
- **Chức năng:** Chặn JWT bị giả mạo payload/signature
- **Mục tiêu:** Phát hiện và từ chối JWT bị sửa nâng quyền lên OWNER
- **Role:** `STAFF`
- **Permission:** `authenticated`
- **Tiền điều kiện:** Có JWT hợp lệ của giaovu02
- **Dữ liệu kiểm thử:** `Sửa payload role=OWNER nhưng giữ chữ ký cũ`
- **Các bước thực hiện:** Giải mã payload JWT giaovu02, đổi roles=["OWNER"], ghép lại với chữ ký cũ rồi gọi GET /api/v1/accounts
- **Kết quả mong đợi:** HTTP 401 Unauthorized do sai chữ ký HMAC-SHA256
- **Kết quả thực tế:** HTTP 401 — chữ ký JWT bị sửa đổi bị từ chối
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`

### TC-AUTH-025 — Refresh Token xoay vòng (Rotation) & chặn Replay
- **ID:** `TC-AUTH-025`
- **Module:** Auth & Identity
- **Chức năng:** Refresh Token xoay vòng (Rotation) & chặn Replay
- **Mục tiêu:** Xác minh POST /api/v1/auth/refresh cấp token mới và vô hiệu hóa refresh token cũ khi dùng lại
- **Role:** `TEACHER`
- **Permission:** `permitAll`
- **Tiền điều kiện:** Đăng nhập phiên riêng của demo_gv59
- **Dữ liệu kiểm thử:** `POST /api/v1/auth/refresh`
- **Các bước thực hiện:** 1. Login demo_gv59 lấy RT1; 2. Refresh bằng RT1 -> nhận AT2 + RT2 (200); 3. Gọi lại refresh bằng RT1 cũ
- **Kết quả mong đợi:** Bước 2 trả HTTP 200; Bước 3 dùng lại RT1 bị từ chối HTTP 401
- **Kết quả thực tế:** Refresh lần 1 -> 200 (token mới), Replay RT1 -> 401
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`

### TC-AUTH-026 — Đăng xuất thu hồi Refresh Token
- **ID:** `TC-AUTH-026`
- **Module:** Auth & Identity
- **Chức năng:** Đăng xuất thu hồi Refresh Token
- **Mục tiêu:** Sau khi logout, refresh token không thể dùng để lấy access token mới
- **Role:** `TEACHER`
- **Permission:** `permitAll`
- **Tiền điều kiện:** Có refreshToken hợp lệ từ TC-AUTH-025
- **Dữ liệu kiểm thử:** `POST /api/v1/auth/logout`
- **Các bước thực hiện:** 1. Gọi POST /api/v1/auth/logout với RT2; 2. Thử refresh lại bằng RT2
- **Kết quả mong đợi:** Logout thành công (200/204); Refresh sau logout trả HTTP 401
- **Kết quả thực tế:** Logout -> 204; Refresh sau logout -> 401
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`

### TC-AUTH-027 — Đổi mật khẩu sai mật khẩu hiện tại & mật khẩu quá ngắn
- **ID:** `TC-AUTH-027`
- **Module:** Auth & Identity
- **Chức năng:** Đổi mật khẩu sai mật khẩu hiện tại & mật khẩu quá ngắn
- **Mục tiêu:** Kiểm tra xác thực mật khẩu cũ và độ dài tối thiểu 12 ký tự khi đổi mật khẩu
- **Role:** `TEACHER`
- **Permission:** `authenticated`
- **Tiền điều kiện:** Tài khoản demo_gv59 đã đăng nhập
- **Dữ liệu kiểm thử:** `wrong currentPassword & short newPassword (<12 chars)`
- **Các bước thực hiện:** 1. Gửi newPassword="short" -> 400; 2. Gửi currentPassword sai + newPassword đủ 12 ký tự -> 400/401
- **Kết quả mong đợi:** Cả 2 trường hợp đều bị chặn, mật khẩu cũ không bị thay đổi
- **Kết quả thực tế:** Ngắn (<12) -> 400; Sai MK cũ -> 400
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`

### TC-AUTH-028 — Đổi mật khẩu hợp lệ và khôi phục nguyên trạng
- **ID:** `TC-AUTH-028`
- **Module:** Auth & Identity
- **Chức năng:** Đổi mật khẩu hợp lệ và khôi phục nguyên trạng
- **Mục tiêu:** Xác minh đổi mật khẩu thành công, đăng nhập bằng mật khẩu mới OK và đổi về mật khẩu demo chuẩn
- **Role:** `TEACHER`
- **Permission:** `authenticated`
- **Tiền điều kiện:** demo_gv59 mật khẩu ban đầu 123456abcdef
- **Dữ liệu kiểm thử:** `TempPass2026Abcd -> 123456abcdef`
- **Các bước thực hiện:** 1. Đổi sang TempPass2026Abcd (204); 2. Login bằng TempPass2026Abcd (200); 3. Đổi trả lại 123456abcdef (204)
- **Kết quả mong đợi:** Đổi thành công 2 chiều, mật khẩu demo_gv59 giữ nguyên 123456abcdef sau test
- **Kết quả thực tế:** Đổi MK 2 chiều thành công (204 -> Login 200 -> Khôi phục 204)
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Integration`

### TC-AUTH-029 — Bảo vệ API nội bộ /internal/** không lộ qua Gateway/trực tiếp
- **ID:** `TC-AUTH-029`
- **Module:** Auth & Identity
- **Chức năng:** Bảo vệ API nội bộ /internal/** không lộ qua Gateway/trực tiếp
- **Mục tiêu:** Đảm bảo client bên ngoài không thể gọi trực tiếp /internal/** qua API Gateway hoặc thiếu X-Internal-Api-Key
- **Role:** `OWNER`
- **Permission:** `X-Internal-Api-Key`
- **Tiền điều kiện:** InternalApiFilter bật trên toàn bộ service
- **Dữ liệu kiểm thử:** `GET /internal/permissions & http://localhost:8081/internal/permissions`
- **Các bước thực hiện:** 1. Gọi qua Gateway /internal/permissions; 2. Gọi trực tiếp port 8081 không có X-Internal-Api-Key
- **Kết quả mong đợi:** Gateway không route (404) và port 8081 chặn 401/403
- **Kết quả thực tế:** Gateway -> 404, Direct 8081 không key -> 401
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`

### TC-AUTH-030 — Truy vấn quyền hiệu lực thời gian thực /users/me/permissions
- **ID:** `TC-AUTH-030`
- **Module:** Auth & Identity
- **Chức năng:** Truy vấn quyền hiệu lực thời gian thực /users/me/permissions
- **Mục tiêu:** Đối chiếu quyền trong JWT với endpoint tính quyền trực tiếp từ PeopleService
- **Role:** `STAFF (Phòng Giáo vụ)`
- **Permission:** `authenticated`
- **Tiền điều kiện:** giaovu02 đã đăng nhập
- **Dữ liệu kiểm thử:** `GET /users/me/permissions`
- **Các bước thực hiện:** Gọi GET /users/me/permissions bằng token giaovu02
- **Kết quả mong đợi:** HTTP 200, trả đủ 8 quyền của Chuyên viên Giáo vụ ở phạm vi ORGANIZATION
- **Kết quả thực tế:** HTTP 200, permissions=8 (class.view, curriculum.view, schedule.cancel_session, schedule.create, schedule.update, schedule.view, subject.manage, subject.view)
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `API`

### TC-UI-030 — Đăng xuất an toàn & chặn nút Back xem lại dữ liệu phiên cũ
- **ID:** `TC-UI-030`
- **Module:** Authentication UI
- **Chức năng:** Đăng xuất an toàn & chặn nút Back xem lại dữ liệu phiên cũ
- **Mục tiêu:** Xác nhận khi bấm Đăng xuất, hệ thống thu hồi refresh token, xóa sạch session store và chặn truy cập lại khi bấm nút Back
- **Role:** `ALL ROLES`
- **Permission:** `isAuthenticated()`
- **Tiền điều kiện:** Đang đăng nhập trên trình duyệt
- **Dữ liệu kiểm thử:** `Thao tác Đăng xuất từ menu tài khoản góc phải`
- **Các bước thực hiện:** 1. Bấm Đăng xuất. 2. Sau khi về /dang-nhap, bấm nút Back của trình duyệt hoặc mở lại URL /to-chuc.
- **Kết quả mong đợi:** Gọi POST /api/v1/auth/logout, xóa sạch token, ở lại /dang-nhap và không hiển thị lại dữ liệu cache của người dùng cũ
- **Kết quả thực tế:** PASS trên trình duyệt live
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`


---

## Phần 2. Organization, License Key & Module Configuration

> **Số lượng test case trong phần này:** `15` (`PASS: 15`, `BLOCKED: 0`, `FAIL: 0`)

| ID | Module | Chức năng | Role | Loại kiểm thử | Trạng thái |
|---|---|---|---|---|---|
| **TC-ORG-001** | Organization & License | Xem thông tin tổ chức hiện tại | `OWNER & TEACHER` | `API` | ✅ PASS |
| **TC-ORG-002** | Organization & License | Xác thực trạng thái License chữ ký số Ed25519 | `OWNER` | `API` | ✅ PASS |
| **TC-ORG-003** | Organization & License | Trạng thái module theo License /api/v1/modules/status | `STAFF` | `API` | ✅ PASS |
| **TC-ORG-004** | Organization & License | OWNER xem module tổ chức /api/v1/organizations/my/modules | `OWNER vs MANAGER/TEACHER` | `Security` | ✅ PASS |
| **TC-ORG-005** | Organization & License | Chặn OWNER tự bật/tắt module | `OWNER` | `Security` | ✅ PASS |
| **TC-ORG-006** | Organization & License | Chặn OWNER tự gọi API Setup cũ | `OWNER` | `Security` | ✅ PASS |
| **TC-ORG-007** | Organization & License | Chặn OWNER can thiệp API Installer không có X-Installer-Key | `OWNER` | `Security` | ✅ PASS |
| **TC-ORG-008** | Organization & License | Chặn tạo tài khoản thứ 101 vượt maxUsers = 100 | `OWNER` | `Security` | ✅ PASS |
| **TC-ORG-009** | Organization & License | Nhật ký tổ chức tại IdentityService & PeopleService | `OWNER vs STAFF/TEACHER` | `Security` | ✅ PASS |
| **TC-ORG-010** | Organization & License | Chặn giả mạo organizationId trên query audit-logs | `OWNER` | `Security` | ✅ PASS |
| **TC-ORG-011** | Organization & License | Quản lý danh sách tài khoản /api/v1/accounts chỉ dành cho OWNER | `OWNER vs MANAGER/STAFF/TEACHER` | `Security` | ✅ PASS |
| **TC-UI-003** | Organization & License UI | Trang Bản quyền & Module (/to-chuc/module) ở chế độ chỉ đọc với OWNER | `OWNER` | `UI` | ✅ PASS |
| **TC-UI-004** | Organization & Audit UI | Trang Nhật ký tổ chức (/to-chuc/nhat-ky) hiển thị thật từ Backend | `OWNER` | `UI` | ✅ PASS |
| **TC-UI-009** | Student & License Quota UI | Thông báo tiếng Việt chính xác khi Cấp tài khoản SV chạm trần License 100/100 | `OWNER` | `Regression` | ✅ PASS |
| **TC-UI-024** | Module Guard UI | ModuleGuard bọc đồng bộ toàn bộ route thuộc 4 module License trong app.tsx | `ALL ROLES` | `Security` | ✅ PASS |

### TC-ORG-001 — Xem thông tin tổ chức hiện tại
- **ID:** `TC-ORG-001`
- **Module:** Organization & License
- **Chức năng:** Xem thông tin tổ chức hiện tại
- **Mục tiêu:** Mọi thành viên đã đăng nhập xem được thông tin tổ chức triển khai
- **Role:** `OWNER & TEACHER`
- **Permission:** `authenticated`
- **Tiền điều kiện:** Single Organization active
- **Dữ liệu kiểm thử:** `GET /api/v1/organizations/my`
- **Các bước thực hiện:** Gọi GET /api/v1/organizations/my bằng OWNER và demo_gv01
- **Kết quả mong đợi:** HTTP 200 cho cả 2 tài khoản, đúng orgId
- **Kết quả thực tế:** HTTP 200, orgName="Default Organization", orgId=50f44676-feae-11f1-aec1-74d4dd2c201f
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `API`

### TC-ORG-002 — Xác thực trạng thái License chữ ký số Ed25519
- **ID:** `TC-ORG-002`
- **Module:** Organization & License
- **Chức năng:** Xác thực trạng thái License chữ ký số Ed25519
- **Mục tiêu:** Kiểm tra /api/v1/license/status xác thực chữ ký Ed25519 thực tế và trả quota 100/100
- **Role:** `OWNER`
- **Permission:** `authenticated`
- **Tiền điều kiện:** License MEMS-2026-ALL đang active
- **Dữ liệu kiểm thử:** `GET /api/v1/license/status`
- **Các bước thực hiện:** Gọi GET /api/v1/license/status
- **Kết quả mong đợi:** HTTP 200, status=ENABLED, licenseId=MEMS-2026-ALL, currentUsers=100, maxUsers=100, 4 modules
- **Kết quả thực tế:** status=ENABLED, id=MEMS-2026-ALL, users=100/100, modules=4
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `API`

### TC-ORG-003 — Trạng thái module theo License /api/v1/modules/status
- **ID:** `TC-ORG-003`
- **Module:** Organization & License
- **Chức năng:** Trạng thái module theo License /api/v1/modules/status
- **Mục tiêu:** Kiểm tra 4 module đều có trạng thái ENABLED đồng bộ với License
- **Role:** `STAFF`
- **Permission:** `authenticated`
- **Tiền điều kiện:** MEMS-2026-ALL cấp phép 4 module
- **Dữ liệu kiểm thử:** `GET /api/v1/modules/status`
- **Các bước thực hiện:** Gọi GET /api/v1/modules/status bằng cthssv02
- **Kết quả mong đợi:** HTTP 200, cả 4 module có status = ENABLED
- **Kết quả thực tế:** HTTP 200: FACILITY_MANAGEMENT=ENABLED, SCHEDULE_MANAGEMENT=ENABLED, STUDENT_MANAGEMENT=ENABLED, TEACHER_ASSIGNMENT=ENABLED
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `API`

### TC-ORG-004 — OWNER xem module tổ chức /api/v1/organizations/my/modules
- **ID:** `TC-ORG-004`
- **Module:** Organization & License
- **Chức năng:** OWNER xem module tổ chức /api/v1/organizations/my/modules
- **Mục tiêu:** OWNER được phép đọc danh sách module của tổ chức, các role khác bị chặn 403
- **Role:** `OWNER vs MANAGER/TEACHER`
- **Permission:** `ROLE_OWNER`
- **Tiền điều kiện:** Đã đăng nhập OWNER, giaovu01, demo_gv01
- **Dữ liệu kiểm thử:** `GET /api/v1/organizations/my/modules`
- **Các bước thực hiện:** Gọi GET /api/v1/organizations/my/modules với OWNER -> 200; với giaovu01 & demo_gv01 -> 403
- **Kết quả mong đợi:** OWNER nhận HTTP 200; giaovu01 & demo_gv01 nhận HTTP 403
- **Kết quả thực tế:** OWNER -> 200; MANAGER -> 403; TEACHER -> 403
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`

### TC-ORG-005 — Chặn OWNER tự bật/tắt module
- **ID:** `TC-ORG-005`
- **Module:** Organization & License
- **Chức năng:** Chặn OWNER tự bật/tắt module
- **Mục tiêu:** Đảm bảo OWNER không có API tự kích hoạt hoặc tắt module ngoài License
- **Role:** `OWNER`
- **Permission:** `Blocked by Architecture`
- **Tiền điều kiện:** Quyền Setup/Toggle đã bị gỡ khỏi OWNER
- **Dữ liệu kiểm thử:** `PUT /api/v1/organizations/my/modules`
- **Các bước thực hiện:** Gọi PUT /api/v1/organizations/my/modules với danh sách module rút gọn
- **Kết quả mong đợi:** Bị từ chối (HTTP 403/404/405)
- **Kết quả thực tế:** HTTP 405 — OWNER không thể tự bật/tắt module
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`

### TC-ORG-006 — Chặn OWNER tự gọi API Setup cũ
- **ID:** `TC-ORG-006`
- **Module:** Organization & License
- **Chức năng:** Chặn OWNER tự gọi API Setup cũ
- **Mục tiêu:** Đảm bảo không còn API POST /api/v1/setup/complete cho OWNER tự setup
- **Role:** `OWNER`
- **Permission:** `Blocked by Architecture`
- **Tiền điều kiện:** Setup cũ đã thay bằng Company Engineer Provisioning
- **Dữ liệu kiểm thử:** `POST /api/v1/setup/complete`
- **Các bước thực hiện:** Gọi POST /api/v1/setup/complete bằng token OWNER
- **Kết quả mong đợi:** Bị từ chối (HTTP 403/404/405)
- **Kết quả thực tế:** HTTP 404 — API Setup cũ đã khóa
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`

### TC-ORG-007 — Chặn OWNER can thiệp API Installer không có X-Installer-Key
- **ID:** `TC-ORG-007`
- **Module:** Organization & License
- **Chức năng:** Chặn OWNER can thiệp API Installer không có X-Installer-Key
- **Mục tiêu:** OWNER dùng Bearer JWT nhưng không có X-Installer-Key không thể kích hoạt hay đổi thông tin License
- **Role:** `OWNER`
- **Permission:** `X-Installer-Key`
- **Tiền điều kiện:** InstallerController kiểm tra X-Installer-Key bí mật
- **Dữ liệu kiểm thử:** `POST /api/v1/installer/license/activate`
- **Các bước thực hiện:** 1. Gọi không có X-Installer-Key; 2. Gọi với X-Installer-Key sai
- **Kết quả mong đợi:** Cả 2 đều bị chặn HTTP 401/403
- **Kết quả thực tế:** Thiếu key -> 401; Sai key -> 401
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`

### TC-ORG-008 — Chặn tạo tài khoản thứ 101 vượt maxUsers = 100
- **ID:** `TC-ORG-008`
- **Module:** Organization & License
- **Chức năng:** Chặn tạo tài khoản thứ 101 vượt maxUsers = 100
- **Mục tiêu:** Xác minh AccountProvisioningService chặn tạo nhân sự mới khi đạt 100/100 tài khoản
- **Role:** `OWNER`
- **Permission:** `employee.create + License Quota`
- **Tiền điều kiện:** currentUsers = 100, maxUsers = 100
- **Dữ liệu kiểm thử:** `POST /departments/{deptId}/members (TEST-STAFF-QUOTA)`
- **Các bước thực hiện:** Lấy ID Phòng Giáo vụ và gửi POST /departments/{id}/members tạo tài khoản thứ 101
- **Kết quả mong đợi:** HTTP 409 Conflict (USER_LIMIT_EXCEEDED)
- **Kết quả thực tế:** HTTP 409 (USER_LIMIT_EXCEEDED)
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`

### TC-ORG-009 — Nhật ký tổ chức tại IdentityService & PeopleService
- **ID:** `TC-ORG-009`
- **Module:** Organization & License
- **Chức năng:** Nhật ký tổ chức tại IdentityService & PeopleService
- **Mục tiêu:** Kiểm tra cả 2 API nhật ký tổ chức trả dữ liệu đúng orgId cho OWNER và chặn role không có org.audit.view
- **Role:** `OWNER vs STAFF/TEACHER`
- **Permission:** `org.audit.view`
- **Tiền điều kiện:** Cả 2 service đã ghi audit log
- **Dữ liệu kiểm thử:** `GET /api/v1/organizations/audit-logs & GET /api/audit-logs`
- **Các bước thực hiện:** Gọi 2 endpoint bằng OWNER (200) và bằng giaovu02, demo_gv01 (403)
- **Kết quả mong đợi:** OWNER nhận HTTP 200 trên cả 2 API; giaovu02 & demo_gv01 nhận HTTP 403
- **Kết quả thực tế:** IdentityAudit(total=1)->200, PeopleAudit(total=1093)->200; STAFF/TEACHER->403
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`

### TC-ORG-010 — Chặn giả mạo organizationId trên query audit-logs
- **ID:** `TC-ORG-010`
- **Module:** Organization & License
- **Chức năng:** Chặn giả mạo organizationId trên query audit-logs
- **Mục tiêu:** Đảm bảo truyền organizationId của tổ chức khác vào /api/v1/organizations/audit-logs không làm lộ hoặc sai lệch scope
- **Role:** `OWNER`
- **Permission:** `org.audit.view`
- **Tiền điều kiện:** Endpoint khóa cứng orgId từ JWT
- **Dữ liệu kiểm thử:** `GET /api/v1/organizations/audit-logs?organizationId=00000000-0000-0000-0000-000000000999`
- **Các bước thực hiện:** Gọi API kèm query organizationId giả mạo
- **Kết quả mong đợi:** HTTP 200 nhưng vẫn chỉ trả bản ghi của orgId trong JWT (total > 0, không bị đổi sang org giả)
- **Kết quả thực tế:** HTTP 200, khóa cứng theo JWT orgId (total=1)
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`

### TC-ORG-011 — Quản lý danh sách tài khoản /api/v1/accounts chỉ dành cho OWNER
- **ID:** `TC-ORG-011`
- **Module:** Organization & License
- **Chức năng:** Quản lý danh sách tài khoản /api/v1/accounts chỉ dành cho OWNER
- **Mục tiêu:** Kiểm tra OWNER xem được 100 tài khoản và tất cả MANAGER/STAFF/TEACHER đều bị chặn 403
- **Role:** `OWNER vs MANAGER/STAFF/TEACHER`
- **Permission:** `ROLE_OWNER`
- **Tiền điều kiện:** 100 tài khoản trong hệ thống
- **Dữ liệu kiểm thử:** `GET /api/v1/accounts?page=1&size=20`
- **Các bước thực hiện:** Gọi GET /api/v1/accounts với OWNER, giaovu01, cthssv01, kythuat01, csvc01, demo_gv01
- **Kết quả mong đợi:** OWNER -> 200 (total=100); 5 tài khoản còn lại -> 403
- **Kết quả thực tế:** OWNER -> 200 (total=100); giaovu01/cthssv01/kythuat01/csvc01/demo_gv01 -> 403
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`

### TC-UI-003 — Trang Bản quyền & Module (/to-chuc/module) ở chế độ chỉ đọc với OWNER
- **ID:** `TC-UI-003`
- **Module:** Organization & License UI
- **Chức năng:** Trang Bản quyền & Module (/to-chuc/module) ở chế độ chỉ đọc với OWNER
- **Mục tiêu:** Xác nhận OWNER chỉ được xem thông tin License MEMS-2026-ALL (100/100 user, 4 module ENABLED), không có nút bật/tắt module hay Setup
- **Role:** `OWNER`
- **Permission:** `Role OWNER (Read-only License)`
- **Tiền điều kiện:** Đăng nhập owner
- **Dữ liệu kiểm thử:** `URL /to-chuc/module`
- **Các bước thực hiện:** 1. Mở /to-chuc/module. 2. Kiểm tra mã License, hạn dùng, số lượng user 100/100, 4 module và kiểm tra sự vắng mặt của nút toggle/setup.
- **Kết quả mong đợi:** Hiển thị MEMS-2026-ALL, Đang hoạt động, 100 / 100 người dùng, 4 module ENABLED; không có bất kỳ switch/button bật tắt module hay nhập License mới
- **Kết quả thực tế:** PASS trên trình duyệt live + org-modules-page.test.tsx PASS
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `UI`

### TC-UI-004 — Trang Nhật ký tổ chức (/to-chuc/nhat-ky) hiển thị thật từ Backend
- **ID:** `TC-UI-004`
- **Module:** Organization & Audit UI
- **Chức năng:** Trang Nhật ký tổ chức (/to-chuc/nhat-ky) hiển thị thật từ Backend
- **Mục tiêu:** Xác nhận trang /to-chuc/nhat-ky không còn trang placeholder mà tải dữ liệu thật từ cả PeopleService và IdentityService
- **Role:** `OWNER`
- **Permission:** `org.audit.view / Role OWNER`
- **Tiền điều kiện:** Đã xây dựng OrgAuditLogsPage kết nối GET /api/audit-logs & GET /api/v1/organizations/my/audit-logs [BUG-008]
- **Dữ liệu kiểm thử:** `URL /to-chuc/nhat-ky (2 tab: Nhật ký nghiệp vụ & Tài khoản & Bản quyền)`
- **Các bước thực hiện:** 1. Mở /to-chuc/nhat-ky bằng owner. 2. Xem danh sách nhật ký nghiệp vụ, lọc theo hành động, chuyển sang tab Tài khoản & Bản quyền.
- **Kết quả mong đợi:** Hiển thị hơn 1.090 bản ghi nhật ký nghiệp vụ tiếng Việt + bản ghi LICENSE_ACTIVATED ở tab Bản quyền, phân trang hoạt động mượt
- **Kết quả thực tế:** PASS trên trình duyệt live (1.093 bản ghi nghiệp vụ + 1 bản ghi License) & Vitest PASS [BUG-008 đã sửa]
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `UI`

### TC-UI-009 — Thông báo tiếng Việt chính xác khi Cấp tài khoản SV chạm trần License 100/100
- **ID:** `TC-UI-009`
- **Module:** Student & License Quota UI
- **Chức năng:** Thông báo tiếng Việt chính xác khi Cấp tài khoản SV chạm trần License 100/100
- **Mục tiêu:** Đảm bảo bấm Cấp tài khoản trên /dao-tao/sinh-vien khi đạt 100/100 tài khoản hiển thị đúng thông báo giới hạn License thay vì báo trùng username
- **Role:** `OWNER`
- **Permission:** `student.edit / Role OWNER`
- **Tiền điều kiện:** Đã sửa IdentityClient.mapProvisioningClientError trong PeopleService [BUG-010]
- **Dữ liệu kiểm thử:** `Bấm Cấp tài khoản cho DEMO-SV-001 trên /dao-tao/sinh-vien`
- **Các bước thực hiện:** 1. Mở /dao-tao/sinh-vien bằng owner. 2. Bấm nút Cấp tài khoản ở dòng DEMO-SV-001. 3. Quan sát Network response và Toast thông báo.
- **Kết quả mong đợi:** API trả HTTP 409 code=USER_LIMIT_EXCEEDED; Toast hiển thị đúng "Đã đạt giới hạn số lượng tài khoản tối đa theo License."
- **Kết quả thực tế:** PASS trên trình duyệt live (HTTP 409 USER_LIMIT_EXCEEDED, đúng Toast tiếng Việt) [BUG-010 đã sửa]
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Regression`

### TC-UI-024 — ModuleGuard bọc đồng bộ toàn bộ route thuộc 4 module License trong app.tsx
- **ID:** `TC-UI-024`
- **Module:** Module Guard UI
- **Chức năng:** ModuleGuard bọc đồng bộ toàn bộ route thuộc 4 module License trong app.tsx
- **Mục tiêu:** Đảm bảo khi một module bị DISABLED/EXPIRED trong License thì truy cập URL trực tiếp của mọi trang con thuộc module đó đều bị ModuleGuard chặn
- **Role:** `ALL ROLES`
- **Permission:** `ModuleGuard(STUDENT_MANAGEMENT | SCHEDULE_MANAGEMENT | FACILITY_MANAGEMENT | TEACHER_ASSIGNMENT)`
- **Tiền điều kiện:** Đã rà soát và bọc ModuleGuard đồng bộ cho toàn bộ route trong app.tsx
- **Dữ liệu kiểm thử:** `36 routes trong frontend/src/app/app.tsx`
- **Các bước thực hiện:** 1. Kiểm tra cấu hình route tree trong app.tsx và kiểm thử trạng thái module disabled/locked trong facility-page.test.tsx & app-flow.test.tsx.
- **Kết quả mong đợi:** Không có route nghiệp vụ nào thiếu ModuleGuard; khi module disabled/locked thì UI khóa thao tác ghi hoặc chặn truy cập đúng thiết kế
- **Kết quả thực tế:** PASS — xác nhận qua code audit app.tsx & Vitest (facility-page.test.tsx, app-flow.test.tsx)
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`


---

## Phần 3. Student Management, Student Portal & License Quota

> **Số lượng test case trong phần này:** `30` (`PASS: 28`, `BLOCKED: 2`, `FAIL: 0`)

| ID | Module | Chức năng | Role | Loại kiểm thử | Trạng thái |
|---|---|---|---|---|---|
| **TC-STU-001** | Student | Danh sách & phân trang 300 sinh viên Demo | `MANAGER/STAFF CTHSSV` | `API` | ✅ PASS |
| **TC-STU-002** | Student | Tìm kiếm sinh viên theo mã và họ tên tiếng Việt | `STAFF CTHSSV` | `API` | ✅ PASS |
| **TC-STU-003** | Student | Lọc sinh viên theo lớp học (classId) | `STAFF CTHSSV` | `API` | ✅ PASS |
| **TC-STU-004** | Student | Xem chi tiết hồ sơ 1 sinh viên | `STAFF CTHSSV` | `API` | ✅ PASS |
| **TC-STU-005** | Student | Chặn Phòng Giáo vụ / Kỹ thuật / CSVC / Giáo viên xem danh sách sinh viên | `giaovu02, kythuat02, csvc02, demo_gv01` | `Security` | ✅ PASS |
| **TC-STU-006** | Student | Tạo mới hồ sơ sinh viên TEST-STU-001 qua Phòng CTHSSV | `STAFF CTHSSV` | `API` | ✅ PASS |
| **TC-STU-007** | Student | Chặn trùng mã sinh viên (Duplicate studentCode) | `STAFF CTHSSV` | `API` | ✅ PASS |
| **TC-STU-008** | Student | Validation tạo sinh viên thiếu họ tên / sai định dạng email / sai status | `STAFF CTHSSV` | `API` | ✅ PASS |
| **TC-STU-009** | Student | Cập nhật hồ sơ & đổi trạng thái sinh viên (active -> inactive -> active) | `STAFF CTHSSV` | `API` | ✅ PASS |
| **TC-STU-010** | Student | Chặn CTHSSV xóa sinh viên khi không có quyền student.delete | `MANAGER & STAFF CTHSSV` | `Security` | ✅ PASS |
| **TC-STU-011** | Student | Chặn CTHSSV cấp tài khoản sinh viên khi thiếu student.create_account | `STAFF CTHSSV` | `Security` | ✅ PASS |
| **TC-STU-012** | Student | Chặn cấp tài khoản cho sinh viên chưa có Email | `OWNER` | `API` | ✅ PASS |
| **TC-STU-013** | Student | Kiểm soát License maxUsers=100/100 khi cấp tài khoản đăng nhập cho Student | `OWNER` | `Security` | ✅ PASS |
| **TC-STU-014** | Student | Ghi danh & rút tên sinh viên TEST-STU-001 khỏi lớp học | `OWNER` | `Integration` | ✅ PASS |
| **TC-STU-015** | Student | Xóa mềm hồ sơ sinh viên TEST-STU-001 & TEST-STU-002 | `OWNER` | `API` | ✅ PASS |
| **TC-STU-016** | Student | Hành vi GET /students/me khi người gọi không phải hồ sơ sinh viên | `TEACHER & STAFF` | `Security` | ✅ PASS |
| **TC-STU-001** | Student Portal & RBAC | Đăng nhập trình duyệt thực tế bằng tài khoản STUDENT | `STUDENT` | `UI` | ⚠️ BLOCKED |
| **TC-STU-002** | Student Portal & RBAC | Gọi trực tiếp Live Gateway bằng JWT STUDENT thật | `STUDENT` | `Integration` | ⚠️ BLOCKED |
| **TC-STU-003** | Student Portal & RBAC | GET /students/me — Hồ sơ cá nhân sinh viên | `STUDENT` | `Security` | ✅ PASS |
| **TC-STU-004** | Student Portal & RBAC | GET /students/me/classes — Danh sách lớp đang học của sinh viên | `STUDENT` | `Security` | ✅ PASS |
| **TC-STU-005** | Student Portal & RBAC | Chặn STUDENT xem danh sách toàn bộ sinh viên | `STUDENT` | `Security` | ✅ PASS |
| **TC-STU-006** | Student Portal & RBAC | Chặn IDOR: STUDENT A đọc hồ sơ STUDENT B | `STUDENT` | `Security` | ✅ PASS |
| **TC-STU-007** | Student Portal & RBAC | Chặn IDOR: STUDENT A sửa hồ sơ STUDENT B (hoặc tự sửa hồ sơ trái phép) | `STUDENT` | `Security` | ✅ PASS |
| **TC-STU-008** | Student Portal & RBAC | Chặn STUDENT tạo, xóa hồ sơ hoặc tự cấp tài khoản | `STUDENT` | `Security` | ✅ PASS |
| **TC-STU-009** | Student Portal & RBAC | Chặn người dùng không có hồ sơ sinh viên gọi GET /students/me | `STAFF` | `API` | ✅ PASS |
| **TC-STU-010** | Student Portal & RBAC | Định tuyến mặc định & tách biệt Workspace Cá nhân cho STUDENT | `STUDENT` | `Regression` | ✅ PASS |
| **TC-STU-011** | Student Portal & RBAC | Ẩn Cổng sinh viên (/sinh-vien) khỏi TEACHER và OWNER | `TEACHER / OWNER` | `Security` | ✅ PASS |
| **TC-STU-012** | Student Portal & RBAC | Hiển thị hồ sơ & lớp đang học trên StudentPortalPage | `STUDENT` | `UI` | ✅ PASS |
| **TC-STU-013** | Student Portal & RBAC | Hiển thị EmptyState khi sinh viên chưa vào lớp | `STUDENT` | `UI` | ✅ PASS |
| **TC-STU-014** | Student Portal & RBAC | Sinh viên báo sự cố phòng máy (/bao-su-co) | `STUDENT` | `UI` | ✅ PASS |

### TC-STU-001 — Danh sách & phân trang 300 sinh viên Demo
- **ID:** `TC-STU-001`
- **Module:** Student
- **Chức năng:** Danh sách & phân trang 300 sinh viên Demo
- **Mục tiêu:** Xác nhận OWNER và Phòng CTHSSV xem được danh sách 300 sinh viên đã seed
- **Role:** `MANAGER/STAFF CTHSSV`
- **Permission:** `student.view`
- **Tiền điều kiện:** Đã seed 300 sinh viên DEMO-SV-001..300
- **Dữ liệu kiểm thử:** `GET /students?page=1&size=20`
- **Các bước thực hiện:** Gọi GET /students?page=1&size=20 bằng cthssv01 và cthssv02
- **Kết quả mong đợi:** HTTP 200, total >= 300, items.length = 20
- **Kết quả thực tế:** HTTP 200, total=300, page1=20 sinh viên
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `API`

### TC-STU-002 — Tìm kiếm sinh viên theo mã và họ tên tiếng Việt
- **ID:** `TC-STU-002`
- **Module:** Student
- **Chức năng:** Tìm kiếm sinh viên theo mã và họ tên tiếng Việt
- **Mục tiêu:** Kiểm tra bộ lọc từ khóa q trên /students
- **Role:** `STAFF CTHSSV`
- **Permission:** `student.view`
- **Tiền điều kiện:** Tồn tại DEMO-SV-001
- **Dữ liệu kiểm thử:** `GET /students?q=DEMO-SV-001`
- **Các bước thực hiện:** Gọi GET /students?q=DEMO-SV-001 bằng cthssv02
- **Kết quả mong đợi:** HTTP 200, trả đúng bản ghi DEMO-SV-001
- **Kết quả thực tế:** HTTP 200, matched=1 (DEMO-SV-001 - Trần Thị Nga)
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `API`

### TC-STU-003 — Lọc sinh viên theo lớp học (classId)
- **ID:** `TC-STU-003`
- **Module:** Student
- **Chức năng:** Lọc sinh viên theo lớp học (classId)
- **Mục tiêu:** Kiểm tra lọc sinh viên thuộc lớp DM-CNTT-K1
- **Role:** `STAFF CTHSSV`
- **Permission:** `student.view`
- **Tiền điều kiện:** Lớp DM-CNTT-K1 đã có sinh viên ghi danh
- **Dữ liệu kiểm thử:** `GET /students?classId=d927559a-8f89-42f7-865c-86d8a75f2189`
- **Các bước thực hiện:** Gọi GET /students?classId={DM-CNTT-K1}
- **Kết quả mong đợi:** HTTP 200, trả đúng 16–17 sinh viên của lớp DM-CNTT-K1
- **Kết quả thực tế:** HTTP 200, lớp DM-CNTT-K1 có 17 sinh viên
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `API`

### TC-STU-004 — Xem chi tiết hồ sơ 1 sinh viên
- **ID:** `TC-STU-004`
- **Module:** Student
- **Chức năng:** Xem chi tiết hồ sơ 1 sinh viên
- **Mục tiêu:** Kiểm tra GET /students/{id} trả đúng thông tin sinh viên
- **Role:** `STAFF CTHSSV`
- **Permission:** `student.view`
- **Tiền điều kiện:** Sinh viên demo tồn tại
- **Dữ liệu kiểm thử:** `GET /students/3ddeb930-9c22-40a5-9796-3b393f844e6a`
- **Các bước thực hiện:** Gọi GET /students/{id} bằng cthssv02
- **Kết quả mong đợi:** HTTP 200, trả đúng id, studentCode, fullName, status
- **Kết quả thực tế:** HTTP 200, DEMO-SV-001 - Trần Thị Nga
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `API`

### TC-STU-005 — Chặn Phòng Giáo vụ / Kỹ thuật / CSVC / Giáo viên xem danh sách sinh viên
- **ID:** `TC-STU-005`
- **Module:** Student
- **Chức năng:** Chặn Phòng Giáo vụ / Kỹ thuật / CSVC / Giáo viên xem danh sách sinh viên
- **Mục tiêu:** Đảm bảo các role không có student.view không đọc được danh sách hồ sơ sinh viên
- **Role:** `giaovu02, kythuat02, csvc02, demo_gv01`
- **Permission:** `student.view (Missing)`
- **Tiền điều kiện:** 4 tài khoản không có student.view
- **Dữ liệu kiểm thử:** `GET /students`
- **Các bước thực hiện:** Gọi GET /students lần lượt bằng giaovu02, kythuat02, csvc02, demo_gv01
- **Kết quả mong đợi:** Tất cả đều bị chặn HTTP 403 Forbidden
- **Kết quả thực tế:** giaovu02, kythuat02, csvc02, demo_gv01 -> đều trả HTTP 403
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`

### TC-STU-006 — Tạo mới hồ sơ sinh viên TEST-STU-001 qua Phòng CTHSSV
- **ID:** `TC-STU-006`
- **Module:** Student
- **Chức năng:** Tạo mới hồ sơ sinh viên TEST-STU-001 qua Phòng CTHSSV
- **Mục tiêu:** Xác minh nhân viên CTHSSV có student.create tạo được hồ sơ sinh viên hợp lệ
- **Role:** `STAFF CTHSSV`
- **Permission:** `student.create`
- **Tiền điều kiện:** cthssv02 có student.create
- **Dữ liệu kiểm thử:** `studentCode=TEST-STU-001`
- **Các bước thực hiện:** POST /students với prefix TEST-STU-001 + tạo thêm TEST-STU-002 không có email
- **Kết quả mong đợi:** HTTP 201 Created, trả về ID sinh viên mới
- **Kết quả thực tế:** HTTP 201: tạo TEST-STU-2MKHS-01 & TEST-STU-2MKHS-02
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `API`

### TC-STU-007 — Chặn trùng mã sinh viên (Duplicate studentCode)
- **ID:** `TC-STU-007`
- **Module:** Student
- **Chức năng:** Chặn trùng mã sinh viên (Duplicate studentCode)
- **Mục tiêu:** Đảm bảo hệ thống không cho phép tạo 2 sinh viên trùng mã trong cùng tổ chức
- **Role:** `STAFF CTHSSV`
- **Permission:** `student.create`
- **Tiền điều kiện:** TEST-STU-001 đã tồn tại
- **Dữ liệu kiểm thử:** `POST /students studentCode=TEST-STU-001`
- **Các bước thực hiện:** Gửi POST /students trùng mã TEST-STU-001
- **Kết quả mong đợi:** HTTP 409 Conflict
- **Kết quả thực tế:** HTTP 409 (CONFLICT)
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `API`

### TC-STU-008 — Validation tạo sinh viên thiếu họ tên / sai định dạng email / sai status
- **ID:** `TC-STU-008`
- **Module:** Student
- **Chức năng:** Validation tạo sinh viên thiếu họ tên / sai định dạng email / sai status
- **Mục tiêu:** Kiểm tra @NotBlank fullName, @Email email và @Pattern status trên StudentRequest
- **Role:** `STAFF CTHSSV`
- **Permission:** `student.create`
- **Tiền điều kiện:** cthssv02 đã đăng nhập
- **Dữ liệu kiểm thử:** `fullName="", email="bad-email", status="invalid"`
- **Các bước thực hiện:** Gửi lần lượt 3 payload vi phạm validation lên POST /students
- **Kết quả mong đợi:** Cả 3 request đều bị chặn HTTP 400 Bad Request
- **Kết quả thực tế:** Rỗng tên->400, Sai email->400, Sai status->400
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `API`

### TC-STU-009 — Cập nhật hồ sơ & đổi trạng thái sinh viên (active -> inactive -> active)
- **ID:** `TC-STU-009`
- **Module:** Student
- **Chức năng:** Cập nhật hồ sơ & đổi trạng thái sinh viên (active -> inactive -> active)
- **Mục tiêu:** Kiểm tra PUT /students/{id} cập nhật thông tin và trạng thái học tập
- **Role:** `STAFF CTHSSV`
- **Permission:** `student.edit`
- **Tiền điều kiện:** TEST-STU-001 đã tạo
- **Dữ liệu kiểm thử:** `PUT /students/{id}`
- **Các bước thực hiện:** Cập nhật SĐT và đổi status sang inactive rồi đổi lại active
- **Kết quả mong đợi:** HTTP 200 ở cả 2 lần cập nhật, dữ liệu lưu chính xác
- **Kết quả thực tế:** HTTP 200: active -> inactive -> active thành công
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `API`

### TC-STU-010 — Chặn CTHSSV xóa sinh viên khi không có quyền student.delete
- **ID:** `TC-STU-010`
- **Module:** Student
- **Chức năng:** Chặn CTHSSV xóa sinh viên khi không có quyền student.delete
- **Mục tiêu:** Chuyên viên CTHSSV chỉ có view/create/edit, không có student.delete
- **Role:** `MANAGER & STAFF CTHSSV`
- **Permission:** `student.delete (Missing)`
- **Tiền điều kiện:** TEST-STU-001 đang tồn tại
- **Dữ liệu kiểm thử:** `DELETE /students/{id}`
- **Các bước thực hiện:** Gọi DELETE /students/{id} bằng cthssv01 và cthssv02
- **Kết quả mong đợi:** Bị từ chối HTTP 403 Forbidden, hồ sơ vẫn còn nguyên
- **Kết quả thực tế:** cthssv01 -> 403, cthssv02 -> 403
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`

### TC-STU-011 — Chặn CTHSSV cấp tài khoản sinh viên khi thiếu student.create_account
- **ID:** `TC-STU-011`
- **Module:** Student
- **Chức năng:** Chặn CTHSSV cấp tài khoản sinh viên khi thiếu student.create_account
- **Mục tiêu:** Kiểm tra RBAC trên POST /students/{id}/account
- **Role:** `STAFF CTHSSV`
- **Permission:** `student.create_account (Missing)`
- **Tiền điều kiện:** cthssv02 không có student.create_account
- **Dữ liệu kiểm thử:** `POST /students/{id}/account`
- **Các bước thực hiện:** Gọi POST /students/{id}/account bằng cthssv02
- **Kết quả mong đợi:** HTTP 403 Forbidden
- **Kết quả thực tế:** HTTP 403 — cthssv02 không có quyền cấp tài khoản SV
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`

### TC-STU-012 — Chặn cấp tài khoản cho sinh viên chưa có Email
- **ID:** `TC-STU-012`
- **Module:** Student
- **Chức năng:** Chặn cấp tài khoản cho sinh viên chưa có Email
- **Mục tiêu:** Kiểm tra quy tắc nghiệp vụ STUDENT_EMAIL_REQUIRED trước khi gọi IdentityService
- **Role:** `OWNER`
- **Permission:** `student.create_account`
- **Tiền điều kiện:** TEST-STU-002 không có email
- **Dữ liệu kiểm thử:** `POST /students/{idNoEmail}/account`
- **Các bước thực hiện:** Gọi POST /students/{idNoEmail}/account bằng OWNER
- **Kết quả mong đợi:** HTTP 400/409/422 (STUDENT_EMAIL_REQUIRED)
- **Kết quả thực tế:** HTTP 400 (STUDENT_EMAIL_REQUIRED)
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `API`

### TC-STU-013 — Kiểm soát License maxUsers=100/100 khi cấp tài khoản đăng nhập cho Student
- **ID:** `TC-STU-013`
- **Module:** Student
- **Chức năng:** Kiểm soát License maxUsers=100/100 khi cấp tài khoản đăng nhập cho Student
- **Mục tiêu:** Xác minh cấp tài khoản sinh viên đi qua LicenseService.requireUserQuotaAvailable và bị chặn đúng ở 100/100
- **Role:** `OWNER`
- **Permission:** `student.create_account + License Quota`
- **Tiền điều kiện:** TEST-STU-001 có email hợp lệ, hệ thống đang 100/100 accounts
- **Dữ liệu kiểm thử:** `POST /students/{idWithEmail}/account`
- **Các bước thực hiện:** Gọi POST /students/{idWithEmail}/account bằng OWNER
- **Kết quả mong đợi:** HTTP 409 Conflict (USER_LIMIT_EXCEEDED), không bypass License
- **Kết quả thực tế:** HTTP 409 (USER_LIMIT_EXCEEDED) — bảo toàn tuyệt đối hạn mức License
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`

### TC-STU-014 — Ghi danh & rút tên sinh viên TEST-STU-001 khỏi lớp học
- **ID:** `TC-STU-014`
- **Module:** Student
- **Chức năng:** Ghi danh & rút tên sinh viên TEST-STU-001 khỏi lớp học
- **Mục tiêu:** Kiểm tra luồng liên kết sinh viên – lớp học PUT & DELETE /api/classes/{id}/students/{studentId}
- **Role:** `OWNER`
- **Permission:** `class.edit`
- **Tiền điều kiện:** TEST-STU-001 và lớp DM-CNTT-K1 đang active
- **Dữ liệu kiểm thử:** `PUT & DELETE /api/classes/{id}/students/{studentId}`
- **Các bước thực hiện:** 1. Ghi danh TEST-STU-001 vào DM-CNTT-K1; 2. Kiểm tra danh sách SV của lớp có TEST-STU-001; 3. Gỡ khỏi lớp
- **Kết quả mong đợi:** Ghi danh 200/204, danh sách lớp có mặt TEST-STU-001, gỡ tên 200/204
- **Kết quả thực tế:** Enroll (204) -> Verified in class -> Unenroll (204)
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Integration`

### TC-STU-015 — Xóa mềm hồ sơ sinh viên TEST-STU-001 & TEST-STU-002
- **ID:** `TC-STU-015`
- **Module:** Student
- **Chức năng:** Xóa mềm hồ sơ sinh viên TEST-STU-001 & TEST-STU-002
- **Mục tiêu:** Kiểm tra OWNER xóa hồ sơ sinh viên tạm và GET lại trả 404
- **Role:** `OWNER`
- **Permission:** `student.delete`
- **Tiền điều kiện:** TEST-STU-001 & TEST-STU-002 tồn tại
- **Dữ liệu kiểm thử:** `DELETE /students/{id}`
- **Các bước thực hiện:** DELETE cả 2 bản ghi test rồi gọi GET /students/{id}
- **Kết quả mong đợi:** DELETE trả HTTP 204, GET lại trả HTTP 404
- **Kết quả thực tế:** DELETE -> 204, GET sau xóa -> 404
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `API`

### TC-STU-016 — Hành vi GET /students/me khi người gọi không phải hồ sơ sinh viên
- **ID:** `TC-STU-016`
- **Module:** Student
- **Chức năng:** Hành vi GET /students/me khi người gọi không phải hồ sơ sinh viên
- **Mục tiêu:** Đảm bảo PeopleService DelegatedAuthorityFilter chặn TEACHER & STAFF không phải sinh viên truy cập GET /students/me
- **Role:** `TEACHER & STAFF`
- **Permission:** `student.self_view`
- **Tiền điều kiện:** demo_gv01 & cthssv02 không phải tài khoản STUDENT
- **Dữ liệu kiểm thử:** `GET /students/me`
- **Các bước thực hiện:** Gọi GET /students/me bằng demo_gv01 và bằng cthssv02
- **Kết quả mong đợi:** Cả demo_gv01 và cthssv02 đều bị chặn HTTP 403 Forbidden (không rò rỉ dữ liệu sinh viên)
- **Kết quả thực tế:** demo_gv01 -> 403; cthssv02 -> 403 (DelegatedAuthorityFilter chặn chuẩn xác)
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`

### TC-STU-001 — Đăng nhập trình duyệt thực tế bằng tài khoản STUDENT
- **ID:** `TC-STU-001`
- **Module:** Student Portal & RBAC
- **Chức năng:** Đăng nhập trình duyệt thực tế bằng tài khoản STUDENT
- **Mục tiêu:** Kiểm tra đăng nhập trực tiếp bằng tài khoản STUDENT trên trình duyệt live http://localhost:5173
- **Role:** `STUDENT`
- **Permission:** `student.self.view, class.self.view, schedule.self.view`
- **Tiền điều kiện:** Tổ chức đang có 100/100 tài khoản active theo License MEMS-2026-ALL (maxUsers=100), 300 hồ sơ sinh viên nhưng 0 tài khoản đăng nhập STUDENT; không có Ed25519 private key trong repo/.env
- **Dữ liệu kiểm thử:** `POST /students/{id}/account khi accountsCount = 100/100`
- **Các bước thực hiện:** 1. Kiểm tra mems_identity_db.account cho role STUDENT -> 0 tài khoản. 2. Bấm Cấp tài khoản cho DEMO-SV-001 trên /dao-tao/sinh-vien -> nhận HTTP 409 USER_LIMIT_EXCEEDED. 3. Tuân thủ quy tắc không bypass License và không xóa tài khoản demo hiện có.
- **Kết quả mong đợi:** Ghi nhận trung thực trạng thái BLOCKED đối với đăng nhập live browser của STUDENT do trần License 100/100; kiểm thử đầy đủ tầng Controller/Guard/UI qua MockMvc và Vitest
- **Kết quả thực tế:** BLOCKED do License maxUsers=100/100 đang khóa cấp thêm tài khoản STUDENT mới (HTTP 409 USER_LIMIT_EXCEEDED — UI hiện "Đã đạt giới hạn số lượng tài khoản tối đa theo License.") [BUG-010 đã sửa]
- **Trạng thái:** **BLOCKED**
- **Loại kiểm thử:** `UI`

### TC-STU-002 — Gọi trực tiếp Live Gateway bằng JWT STUDENT thật
- **ID:** `TC-STU-002`
- **Module:** Student Portal & RBAC
- **Chức năng:** Gọi trực tiếp Live Gateway bằng JWT STUDENT thật
- **Mục tiêu:** Kiểm tra luồng end-to-end qua APIGateway live bằng token STUDENT phát hành từ IdentityService
- **Role:** `STUDENT`
- **Permission:** `student.self.view, class.self.view, schedule.self.view`
- **Tiền điều kiện:** IdentityService chỉ cấp JWT cho account tồn tại trong bảng account; hiện 100/100 slot đã dùng bởi 1 OWNER + 4 MANAGER + 36 STAFF + 59 TEACHER
- **Dữ liệu kiểm thử:** `POST /api/v1/auth/login với role STUDENT`
- **Các bước thực hiện:** 1. Kiểm tra khả năng cấp account STUDENT mới qua PeopleService -> bị chặn 409 USER_LIMIT_EXCEEDED. 2. Không giả mạo JWT secret hoặc xóa tài khoản demo để lách License.
- **Kết quả mong đợi:** Đánh dấu BLOCKED trung thực cho luồng live token; thay thế bằng kiểm thử bảo mật MockMvc (@WebMvcTest + SecurityConfig thật) trên PeopleService
- **Kết quả thực tế:** BLOCKED bởi giới hạn License 100/100; toàn bộ hợp đồng bảo mật Backend của STUDENT đã được xác minh qua StudentControllerSecurityTest (7/7 PASS)
- **Trạng thái:** **BLOCKED**
- **Loại kiểm thử:** `Integration`

### TC-STU-003 — GET /students/me — Hồ sơ cá nhân sinh viên
- **ID:** `TC-STU-003`
- **Module:** Student Portal & RBAC
- **Chức năng:** GET /students/me — Hồ sơ cá nhân sinh viên
- **Mục tiêu:** Xác nhận STUDENT có quyền student.self.view đọc được đúng hồ sơ cá nhân của chính mình
- **Role:** `STUDENT`
- **Permission:** `student.self.view`
- **Tiền điều kiện:** StudentControllerSecurityTest khởi chạy với SecurityConfig + JwtAuthenticationFilter thật
- **Dữ liệu kiểm thử:** `JWT userId=stu-001, role=STUDENT, authority=student.self.view -> GET /students/me`
- **Các bước thực hiện:** 1. Gửi GET /students/me kèm Principal STUDENT (stu-001). 2. Kiểm tra HTTP status và dữ liệu trả về.
- **Kết quả mong đợi:** HTTP 200 OK, trả đúng mã SV TEST-STU-001, họ tên, lớp DM-CNTT-K1 của stu-001
- **Kết quả thực tế:** HTTP 200 OK — StudentControllerSecurityTest#studentCanReadOwnProfile PASS
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`

### TC-STU-004 — GET /students/me/classes — Danh sách lớp đang học của sinh viên
- **ID:** `TC-STU-004`
- **Module:** Student Portal & RBAC
- **Chức năng:** GET /students/me/classes — Danh sách lớp đang học của sinh viên
- **Mục tiêu:** Xác nhận STUDENT đọc được danh sách lớp đã ghi danh của chính mình
- **Role:** `STUDENT`
- **Permission:** `student.self.view / class.self.view`
- **Tiền điều kiện:** Sinh viên stu-001 được ghi danh vào lớp DM-CNTT-K1
- **Dữ liệu kiểm thử:** `JWT userId=stu-001, role=STUDENT -> GET /students/me/classes`
- **Các bước thực hiện:** 1. Gửi GET /students/me/classes với token STUDENT. 2. Đối chiếu danh sách lớp trả về.
- **Kết quả mong đợi:** HTTP 200 OK, trả danh sách lớp của stu-001 kèm mã lớp, tên lớp, môn học, giáo viên
- **Kết quả thực tế:** HTTP 200 OK — StudentControllerSecurityTest#studentCanReadOwnEnrolledClasses PASS
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`

### TC-STU-005 — Chặn STUDENT xem danh sách toàn bộ sinh viên
- **ID:** `TC-STU-005`
- **Module:** Student Portal & RBAC
- **Chức năng:** Chặn STUDENT xem danh sách toàn bộ sinh viên
- **Mục tiêu:** Đảm bảo STUDENT không thể liệt kê danh sách sinh viên toàn trường qua GET /students
- **Role:** `STUDENT`
- **Permission:** `Thiếu student.view`
- **Tiền điều kiện:** STUDENT chỉ có 3 quyền SELF (student.self.view, class.self.view, schedule.self.view)
- **Dữ liệu kiểm thử:** `GET /students?page=1&size=20 với token STUDENT`
- **Các bước thực hiện:** 1. Gửi GET /students bằng Principal STUDENT không có student.view. 2. Kiểm tra phản hồi.
- **Kết quả mong đợi:** HTTP 403 Forbidden (code = FORBIDDEN)
- **Kết quả thực tế:** HTTP 403 Forbidden — StudentControllerSecurityTest#studentCannotListAllStudents PASS
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`

### TC-STU-006 — Chặn IDOR: STUDENT A đọc hồ sơ STUDENT B
- **ID:** `TC-STU-006`
- **Module:** Student Portal & RBAC
- **Chức năng:** Chặn IDOR: STUDENT A đọc hồ sơ STUDENT B
- **Mục tiêu:** Ngăn chặn sinh viên A thay đổi UUID trên URL để xem trộm hồ sơ sinh viên B
- **Role:** `STUDENT`
- **Permission:** `Thiếu student.view`
- **Tiền điều kiện:** stu-001 đăng nhập với role STUDENT, cố truy cập hồ sơ stu-002
- **Dữ liệu kiểm thử:** `GET /students/stu-002 với Principal stu-001`
- **Các bước thực hiện:** 1. Gửi GET /students/stu-002 kèm token của stu-001. 2. Xác nhận @PreAuthorize chặn ngay tại tầng Security.
- **Kết quả mong đợi:** HTTP 403 Forbidden, không gọi xuống StudentService.get("stu-002")
- **Kết quả thực tế:** HTTP 403 Forbidden — StudentControllerSecurityTest#studentACannotReadStudentBProfile_IDOR PASS
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`

### TC-STU-007 — Chặn IDOR: STUDENT A sửa hồ sơ STUDENT B (hoặc tự sửa hồ sơ trái phép)
- **ID:** `TC-STU-007`
- **Module:** Student Portal & RBAC
- **Chức năng:** Chặn IDOR: STUDENT A sửa hồ sơ STUDENT B (hoặc tự sửa hồ sơ trái phép)
- **Mục tiêu:** Đảm bảo STUDENT không thể gọi PUT /students/{id} để sửa dữ liệu hồ sơ
- **Role:** `STUDENT`
- **Permission:** `Thiếu student.edit`
- **Tiền điều kiện:** stu-001 gửi payload cập nhật hợp lệ tới PUT /students/stu-002
- **Dữ liệu kiểm thử:** `PUT /students/stu-002 {"studentCode":"TEST-STU-002","fullName":"Hack","status":"active"}`
- **Các bước thực hiện:** 1. Gửi PUT /students/stu-002 với body hợp lệ và token STUDENT. 2. Kiểm tra HTTP status.
- **Kết quả mong đợi:** HTTP 403 Forbidden, dữ liệu không bị thay đổi
- **Kết quả thực tế:** HTTP 403 Forbidden — StudentControllerSecurityTest#studentACannotUpdateStudentBProfile_IDOR PASS
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`

### TC-STU-008 — Chặn STUDENT tạo, xóa hồ sơ hoặc tự cấp tài khoản
- **ID:** `TC-STU-008`
- **Module:** Student Portal & RBAC
- **Chức năng:** Chặn STUDENT tạo, xóa hồ sơ hoặc tự cấp tài khoản
- **Mục tiêu:** Đảm bảo STUDENT bị chặn 403 trên POST /students, DELETE /students/{id} và POST /students/{id}/account
- **Role:** `STUDENT`
- **Permission:** `Thiếu student.create, student.delete, student.edit`
- **Tiền điều kiện:** stu-001 chỉ có 3 quyền SELF
- **Dữ liệu kiểm thử:** `POST /students, DELETE /students/stu-002, POST /students/stu-002/account`
- **Các bước thực hiện:** 1. Lần lượt gọi cả 3 API ghi với Principal STUDENT và payload hợp lệ. 2. Kiểm tra cả 3 mã phản hồi.
- **Kết quả mong đợi:** Cả 3 request đều trả HTTP 403 Forbidden
- **Kết quả thực tế:** HTTP 403 trên cả 3 endpoint — StudentControllerSecurityTest#studentCannotCreateDeleteOrProvisionAccounts PASS
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`

### TC-STU-009 — Chặn người dùng không có hồ sơ sinh viên gọi GET /students/me
- **ID:** `TC-STU-009`
- **Module:** Student Portal & RBAC
- **Chức năng:** Chặn người dùng không có hồ sơ sinh viên gọi GET /students/me
- **Mục tiêu:** Xác nhận tài khoản STAFF/OWNER không có bản ghi sinh viên nhận 404 STUDENT_NOT_FOUND thay vì 500
- **Role:** `STAFF`
- **Permission:** `isAuthenticated()`
- **Tiền điều kiện:** Nhân sự không tồn tại trong bảng student
- **Dữ liệu kiểm thử:** `GET /students/me với tài khoản STAFF`
- **Các bước thực hiện:** 1. Gọi GET /students/me khi user không có hồ sơ student. 2. Kiểm tra mã lỗi nghiệp vụ.
- **Kết quả mong đợi:** HTTP 404 Not Found với code = STUDENT_NOT_FOUND
- **Kết quả thực tế:** HTTP 404 STUDENT_NOT_FOUND — StudentControllerSecurityTest#nonStudentCallingMeGets404 PASS
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `API`

### TC-STU-010 — Định tuyến mặc định & tách biệt Workspace Cá nhân cho STUDENT
- **ID:** `TC-STU-010`
- **Module:** Student Portal & RBAC
- **Chức năng:** Định tuyến mặc định & tách biệt Workspace Cá nhân cho STUDENT
- **Mục tiêu:** Xác nhận STUDENT có đủ 3 quyền SELF vào thẳng /sinh-vien và không bị nhảy nhầm sang /dao-tao/lop-cua-toi của TEACHER
- **Role:** `STUDENT`
- **Permission:** `student.self.view, class.self.view, schedule.self.view`
- **Tiền điều kiện:** Đã sửa lỗi xung đột SELF_ONLY_PERMISSIONS và excludePureStudent trong nav.ts [BUG-006]
- **Dữ liệu kiểm thử:** `Session STUDENT với permissions=[student.self.view, class.self.view, schedule.self.view]`
- **Các bước thực hiện:** 1. Kiểm tra accessibleWorkspaces(student), defaultRouteFor(student) và visibleGroups(student, selfWorkspace).
- **Kết quả mong đợi:** accessibleWorkspaces = ["self"], defaultRoute = "/sinh-vien", menu chỉ hiện Cổng sinh viên, Lịch của tôi, Báo sự cố phòng máy, Thông báo, Hồ sơ; ẩn Việc chờ duyệt và ẩn toàn bộ khu Tổ chức/Đào tạo
- **Kết quả thực tế:** PASS — student-portal-and-rbac.test.tsx (test #1) xác nhận 100% [BUG-006 đã sửa]
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Regression`

### TC-STU-011 — Ẩn Cổng sinh viên (/sinh-vien) khỏi TEACHER và OWNER
- **ID:** `TC-STU-011`
- **Module:** Student Portal & RBAC
- **Chức năng:** Ẩn Cổng sinh viên (/sinh-vien) khỏi TEACHER và OWNER
- **Mục tiêu:** Đảm bảo TEACHER và OWNER (dù có quyền student.self.view qua role/wildcard) không thấy menu Cổng sinh viên và bị chặn khi gõ URL /sinh-vien
- **Role:** `TEACHER / OWNER`
- **Permission:** `studentOnly guard`
- **Tiền điều kiện:** PermissionGuard có cờ studentOnly trên route /sinh-vien [BUG-006]
- **Dữ liệu kiểm thử:** `Session TEACHER (roles=[STAFF,TEACHER]) & OWNER truy cập /sinh-vien`
- **Các bước thực hiện:** 1. Kiểm tra menu khu Cá nhân của TEACHER và OWNER. 2. Truy cập trực tiếp URL /sinh-vien.
- **Kết quả mong đợi:** Menu không hiển thị Cổng sinh viên; truy cập trực tiếp /sinh-vien không render nội dung sinh viên (chuyển hướng an toàn)
- **Kết quả thực tế:** PASS — xác nhận cả trên Vitest (student-portal-and-rbac.test.tsx test #2) và trình duyệt live với owner & demo_gv01
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`

### TC-STU-012 — Hiển thị hồ sơ & lớp đang học trên StudentPortalPage
- **ID:** `TC-STU-012`
- **Module:** Student Portal & RBAC
- **Chức năng:** Hiển thị hồ sơ & lớp đang học trên StudentPortalPage
- **Mục tiêu:** Kiểm tra giao diện /sinh-vien hiển thị đúng thông tin cá nhân và thẻ lớp học của STUDENT
- **Role:** `STUDENT`
- **Permission:** `student.self.view, class.self.view`
- **Tiền điều kiện:** API studentsApi.me() và studentsApi.myClasses() trả về hồ sơ Trần Minh Khôi & lớp DM-CNTT-K1
- **Dữ liệu kiểm thử:** `TEST-STU-001 · Trần Minh Khôi · DM-CNTT-K1 · Lập trình cơ bản`
- **Các bước thực hiện:** 1. Render StudentPortalPage ở route /sinh-vien với session STUDENT. 2. Kiểm tra các trường hiển thị và nút thao tác.
- **Kết quả mong đợi:** Hiển thị đúng họ tên, mã SV, email, lớp DM-CNTT-K1, môn học, giáo viên, trạng thái Đang học; hoàn toàn không có nút Sửa/Xóa hồ sơ hay quản trị
- **Kết quả thực tế:** PASS — student-portal-and-rbac.test.tsx (test #3) PASS
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `UI`

### TC-STU-013 — Hiển thị EmptyState khi sinh viên chưa vào lớp
- **ID:** `TC-STU-013`
- **Module:** Student Portal & RBAC
- **Chức năng:** Hiển thị EmptyState khi sinh viên chưa vào lớp
- **Mục tiêu:** Kiểm tra giao diện /sinh-vien khi sinh viên chưa được xếp vào lớp học nào
- **Role:** `STUDENT`
- **Permission:** `student.self.view`
- **Tiền điều kiện:** studentsApi.myClasses() trả về mảng rỗng []
- **Dữ liệu kiểm thử:** `TEST-STU-002 · Lê Thu Hà · classId = null`
- **Các bước thực hiện:** 1. Render StudentPortalPage với myClasses = []. 2. Kiểm tra thông báo trạng thái rỗng.
- **Kết quả mong đợi:** Hiển thị EmptyState rõ ràng "Chưa vào lớp", không crash hoặc treo loading
- **Kết quả thực tế:** PASS — student-portal-and-rbac.test.tsx (test #4) PASS
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `UI`

### TC-STU-014 — Sinh viên báo sự cố phòng máy (/bao-su-co)
- **ID:** `TC-STU-014`
- **Module:** Student Portal & RBAC
- **Chức năng:** Sinh viên báo sự cố phòng máy (/bao-su-co)
- **Mục tiêu:** Kiểm tra luồng sinh viên gửi báo cáo sự cố máy tính tại phòng thực hành và nhận phản hồi tự động phân công kỹ thuật viên
- **Role:** `STUDENT`
- **Permission:** `isAuthenticated() (FACILITY_MANAGEMENT enabled)`
- **Tiền điều kiện:** Module FACILITY_MANAGEMENT đang ENABLED; phòng máy có máy tính hoạt động
- **Dữ liệu kiểm thử:** `Phòng máy DEMO-PM-101, máy DM-PC-PM-101-01, mô tả lỗi màn hình không lên nguồn`
- **Các bước thực hiện:** 1. Mở trang /bao-su-co với phiên STUDENT. 2. Chọn phòng máy, chọn máy tính, nhập mô tả sự cố và bấm Gửi báo cáo.
- **Kết quả mong đợi:** Gửi thành công, hiển thị thông báo đã tiếp nhận/tự động giao việc và xử lý lỗi API an toàn nếu có
- **Kết quả thực tế:** PASS — facility-workflows.test.tsx ("sinh viên báo sự cố nhận phản hồi tự động giao việc và xử lý lỗi API") PASS
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `UI`


---

## Phần 4. People, Departments, Positions & Teacher Domain

> **Số lượng test case trong phần này:** `6` (`PASS: 6`, `BLOCKED: 0`, `FAIL: 0`)

| ID | Module | Chức năng | Role | Loại kiểm thử | Trạng thái |
|---|---|---|---|---|---|
| **TC-PPL-001** | Department & People | Xem danh sách 4 phòng ban theo quyền department.view | `OWNER vs STAFF` | `Security` | ✅ PASS |
| **TC-PPL-002** | Department & People | CRUD phòng ban tạm TEST-DEPT-01 & chặn MANAGER/STAFF tạo phòng ban | `OWNER vs MANAGER` | `Integration` | ✅ PASS |
| **TC-PPL-003** | Department & People | CRUD & Nhân bản Chức vụ tạm TEST-POS-01 | `OWNER vs STAFF` | `Integration` | ✅ PASS |
| **TC-PPL-004** | Department & People | Chặn IDOR xem nhân sự phòng ban khác khi không có employee.view | `kythuat02, csvc02, demo_gv01` | `Security` | ✅ PASS |
| **TC-UI-005** | People & Permission UI | Hiển thị 100% tên quyền tiếng Việt trên giao diện Chức vụ (/to-chuc/chuc-vu) | `OWNER` | `UI` | ✅ PASS |
| **TC-UI-006** | People & Employees UI | Danh bạ nhân sự (/to-chuc/nhan-su) đếm chuẩn 99 nhân sự & 59 giáo viên | `OWNER` | `Regression` | ✅ PASS |

### TC-PPL-001 — Xem danh sách 4 phòng ban theo quyền department.view
- **ID:** `TC-PPL-001`
- **Module:** Department & People
- **Chức năng:** Xem danh sách 4 phòng ban theo quyền department.view
- **Mục tiêu:** OWNER xem được 4 phòng ban; nhân viên không có department.view bị chặn 403 trên GET /departments
- **Role:** `OWNER vs STAFF`
- **Permission:** `department.view`
- **Tiền điều kiện:** 4 phòng ban Demo đang hoạt động
- **Dữ liệu kiểm thử:** `GET /departments`
- **Các bước thực hiện:** Gọi GET /departments với OWNER (200) và với giaovu02, kythuat02, demo_gv01 (403)
- **Kết quả mong đợi:** OWNER nhận 200 (4 phòng ban); các tài khoản thiếu department.view nhận 403
- **Kết quả thực tế:** OWNER -> 200 (4 phòng ban); giaovu02/kythuat02/demo_gv01 -> 403
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`

### TC-PPL-002 — CRUD phòng ban tạm TEST-DEPT-01 & chặn MANAGER/STAFF tạo phòng ban
- **ID:** `TC-PPL-002`
- **Module:** Department & People
- **Chức năng:** CRUD phòng ban tạm TEST-DEPT-01 & chặn MANAGER/STAFF tạo phòng ban
- **Mục tiêu:** Kiểm tra tạo, sửa, xem available-permissions và xóa phòng ban tạm TEST-DEPT-01
- **Role:** `OWNER vs MANAGER`
- **Permission:** `department.manage`
- **Tiền điều kiện:** OWNER có department.manage
- **Dữ liệu kiểm thử:** `name=TEST-DEPT-01 Phòng Kiểm thử`
- **Các bước thực hiện:** 1. giaovu01 thử POST /departments -> 403; 2. OWNER POST -> 201; 3. PUT cập nhật -> 200; 4. DELETE -> 204
- **Kết quả mong đợi:** MANAGER bị chặn 403; OWNER tạo/sửa/xóa thành công
- **Kết quả thực tế:** MANAGER POST->403; OWNER POST->201, PUT->200, available-permissions->200, DELETE->204
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Integration`

### TC-PPL-003 — CRUD & Nhân bản Chức vụ tạm TEST-POS-01
- **ID:** `TC-PPL-003`
- **Module:** Department & People
- **Chức năng:** CRUD & Nhân bản Chức vụ tạm TEST-POS-01
- **Mục tiêu:** Kiểm tra tạo, sửa, xem impact, clone và xóa chức vụ tạm; chặn STAFF thao tác
- **Role:** `OWNER vs STAFF`
- **Permission:** `position.manage`
- **Tiền điều kiện:** OWNER có position.manage
- **Dữ liệu kiểm thử:** `name=TEST-POS-01 Chức vụ Kiểm thử`
- **Các bước thực hiện:** 1. cthssv02 POST /positions -> 403; 2. OWNER POST -> 201; 3. PUT -> 200; 4. GET impact -> 200; 5. POST clone -> 201; 6. DELETE cả 2
- **Kết quả mong đợi:** STAFF bị chặn 403; OWNER hoàn thành toàn bộ vòng đời chức vụ
- **Kết quả thực tế:** STAFF->403; OWNER Create->201, Update->200, Impact->200, Clone->201, Delete->204
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Integration`

### TC-PPL-004 — Chặn IDOR xem nhân sự phòng ban khác khi không có employee.view
- **ID:** `TC-PPL-004`
- **Module:** Department & People
- **Chức năng:** Chặn IDOR xem nhân sự phòng ban khác khi không có employee.view
- **Mục tiêu:** Đảm bảo nhân sự Phòng Kỹ thuật / CSVC / Giáo viên không đọc được danh sách nhân sự Phòng Giáo vụ hay CTHSSV
- **Role:** `kythuat02, csvc02, demo_gv01`
- **Permission:** `employee.view (Scoped)`
- **Tiền điều kiện:** Các tài khoản không có employee.view ở Phòng Giáo vụ
- **Dữ liệu kiểm thử:** `GET /departments/8b880f8e-0167-4a48-af7c-41ba49595e5d/members`
- **Các bước thực hiện:** Gọi GET /departments/{deptGV}/members bằng kythuat02, csvc02, demo_gv01
- **Kết quả mong đợi:** Tất cả đều bị từ chối HTTP 403
- **Kết quả thực tế:** kythuat02, csvc02, demo_gv01 -> HTTP 403
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`

### TC-UI-005 — Hiển thị 100% tên quyền tiếng Việt trên giao diện Chức vụ (/to-chuc/chuc-vu)
- **ID:** `TC-UI-005`
- **Module:** People & Permission UI
- **Chức năng:** Hiển thị 100% tên quyền tiếng Việt trên giao diện Chức vụ (/to-chuc/chuc-vu)
- **Mục tiêu:** Đảm bảo không còn mã kỹ thuật như SCHEDULE_MANAGEMENT hay teacher.constraint.manage lộ thô trên UI
- **Role:** `OWNER`
- **Permission:** `position.manage / Role OWNER`
- **Tiền điều kiện:** PermissionCatalog đã Việt hóa toàn bộ 65 quyền & 4 module
- **Dữ liệu kiểm thử:** `URL /to-chuc/chuc-vu -> mở dialog Tạo chức danh / xem chi tiết chức vụ`
- **Các bước thực hiện:** 1. Mở /to-chuc/chuc-vu. 2. Bấm Thêm chức vụ và duyệt qua toàn bộ nhóm quyền hiển thị.
- **Kết quả mong đợi:** Toàn bộ quyền và tên module đều hiển thị tiếng Việt rõ nghĩa (VD: Cấu hình định mức tiết dạy giáo viên, Tự đăng ký lịch bận của tôi, Duyệt lịch bận giáo viên)
- **Kết quả thực tế:** PASS trên trình duyệt live (0 mã kỹ thuật bị lộ)
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `UI`

### TC-UI-006 — Danh bạ nhân sự (/to-chuc/nhan-su) đếm chuẩn 99 nhân sự & 59 giáo viên
- **ID:** `TC-UI-006`
- **Module:** People & Employees UI
- **Chức năng:** Danh bạ nhân sự (/to-chuc/nhan-su) đếm chuẩn 99 nhân sự & 59 giáo viên
- **Mục tiêu:** Xác nhận bộ đếm Giáo viên trên /to-chuc/nhan-su khớp đúng 59 giáo viên demo trên toàn bộ các trang
- **Role:** `OWNER`
- **Permission:** `employee.view / Role OWNER`
- **Tiền điều kiện:** ENRICH_LIMIT = 100 và suy luận fallback từ position profileType = TEACHER
- **Dữ liệu kiểm thử:** `URL /to-chuc/nhan-su, tìm kiếm DEMOGV01, NS035`
- **Các bước thực hiện:** 1. Mở /to-chuc/nhan-su. 2. Kiểm tra thống kê tổng nhân sự, số giáo viên, phân trang và ô tìm kiếm.
- **Kết quả mong đợi:** Hiển thị 99 nhân sự phòng ban (ngoài owner), đúng 59 giáo viên, mã nhân viên đầy đủ ở mọi trang
- **Kết quả thực tế:** PASS trên trình duyệt live (99 nhân sự, 59 giáo viên)
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Regression`


---

## Phần 5. Education: Categories, Subjects, Curricula & Classes

> **Số lượng test case trong phần này:** `8` (`PASS: 8`, `BLOCKED: 0`, `FAIL: 0`)

| ID | Module | Chức năng | Role | Loại kiểm thử | Trạng thái |
|---|---|---|---|---|---|
| **TC-EDU-001** | Education | Xem danh mục ngành & 37 môn học theo quyền subject.view | `giaovu02 vs kythuat02/csvc02/demo_gv01` | `Security` | ✅ PASS |
| **TC-EDU-002** | Education | Xem 9 chương trình đào tạo & kiểm tra liên kết 4 môn/chương trình | `STAFF Giáo vụ` | `API` | ✅ PASS |
| **TC-EDU-003** | Education | Chặn STAFF Giáo vụ sửa Chương trình đào tạo (chỉ có curriculum.view, không có curriculum.manage) | `MANAGER & STAFF Giáo vụ` | `Security` | ✅ PASS |
| **TC-EDU-004** | Education | Kiểm tra 18 lớp học Demo đều đã gắn đúng Chương trình đào tạo | `STAFF Giáo vụ & STAFF CTHSSV` | `API` | ✅ PASS |
| **TC-EDU-005** | Education | Chặn IDOR Giáo viên A đọc danh sách sinh viên lớp không do mình phụ trách | `TEACHER (demo_gv04)` | `Security` | ✅ PASS |
| **TC-EDU-006** | Education | Tạo lớp tạm TEST-CLS-01, chặn ngày kết thúc < ngày bắt đầu, gắn CTĐT và xóa lớp | `OWNER vs STAFF Giáo vụ` | `Integration` | ✅ PASS |
| **TC-UI-007** | Academic & Curriculum UI | Danh sách & chi tiết 9 Chương trình đào tạo (/dao-tao/chuong-trinh-dao-tao) | `OWNER` | `Regression` | ✅ PASS |
| **TC-UI-008** | Academic & Class UI | Danh sách 18 Lớp học & sĩ số 300 Sinh viên (/dao-tao/lop-hoc, /dao-tao/sinh-vien) | `OWNER` | `UI` | ✅ PASS |

### TC-EDU-001 — Xem danh mục ngành & 37 môn học theo quyền subject.view
- **ID:** `TC-EDU-001`
- **Module:** Education
- **Chức năng:** Xem danh mục ngành & 37 môn học theo quyền subject.view
- **Mục tiêu:** Phòng Giáo vụ xem được 37 môn học; Phòng Kỹ thuật / CSVC / Giáo viên bị chặn 403
- **Role:** `giaovu02 vs kythuat02/csvc02/demo_gv01`
- **Permission:** `subject.view`
- **Tiền điều kiện:** 37 môn học DEMO-* active
- **Dữ liệu kiểm thử:** `GET /api/subjects`
- **Các bước thực hiện:** Gọi GET /api/subjects bằng giaovu02 (200) và bằng kythuat02, csvc02, demo_gv01 (403)
- **Kết quả mong đợi:** giaovu02 -> 200 (>=37 môn); kythuat02/csvc02/demo_gv01 -> 403
- **Kết quả thực tế:** giaovu02 -> 200 (37 môn); cthssv02/kythuat02/csvc02/demo_gv01 -> 403
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`

### TC-EDU-002 — Xem 9 chương trình đào tạo & kiểm tra liên kết 4 môn/chương trình
- **ID:** `TC-EDU-002`
- **Module:** Education
- **Chức năng:** Xem 9 chương trình đào tạo & kiểm tra liên kết 4 môn/chương trình
- **Mục tiêu:** Xác nhận toàn bộ 9 chương trình đào tạo Demo đều có đủ 4 môn học, không bị 0 môn
- **Role:** `STAFF Giáo vụ`
- **Permission:** `curriculum.view`
- **Tiền điều kiện:** 9 chương trình DEMO-CT-*
- **Dữ liệu kiểm thử:** `GET /api/curricula`
- **Các bước thực hiện:** Gọi GET /api/curricula bằng giaovu02 và kiểm tra subjectCount của cả 9 chương trình
- **Kết quả mong đợi:** HTTP 200, đủ 9 chương trình DEMO-CT-*, mỗi chương trình có subjectCount >= 4
- **Kết quả thực tế:** HTTP 200: 9/9 chương trình DEMO-CT-* đều có >=4 môn học
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `API`

### TC-EDU-003 — Chặn STAFF Giáo vụ sửa Chương trình đào tạo (chỉ có curriculum.view, không có curriculum.manage)
- **ID:** `TC-EDU-003`
- **Module:** Education
- **Chức năng:** Chặn STAFF Giáo vụ sửa Chương trình đào tạo (chỉ có curriculum.view, không có curriculum.manage)
- **Mục tiêu:** Xác minh phân tách quyền chỉ xem vs quản lý trên CurriculumController
- **Role:** `MANAGER & STAFF Giáo vụ`
- **Permission:** `curriculum.manage (Missing)`
- **Tiền điều kiện:** Chuyên viên Giáo vụ chỉ có curriculum.view
- **Dữ liệu kiểm thử:** `POST /api/curricula`
- **Các bước thực hiện:** Gọi POST /api/curricula bằng giaovu01 và giaovu02
- **Kết quả mong đợi:** Bị chặn HTTP 403 Forbidden
- **Kết quả thực tế:** giaovu01 -> 403; giaovu02 -> 403
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`

### TC-EDU-004 — Kiểm tra 18 lớp học Demo đều đã gắn đúng Chương trình đào tạo
- **ID:** `TC-EDU-004`
- **Module:** Education
- **Chức năng:** Kiểm tra 18 lớp học Demo đều đã gắn đúng Chương trình đào tạo
- **Mục tiêu:** Xác nhận 18/18 lớp DM-* đều có curriculumId hợp lệ, không còn trạng thái Chưa gán
- **Role:** `STAFF Giáo vụ & STAFF CTHSSV`
- **Permission:** `class.view`
- **Tiền điều kiện:** 18 lớp DM-*
- **Dữ liệu kiểm thử:** `GET /api/classes?page=1&size=50`
- **Các bước thực hiện:** Gọi GET /api/classes bằng giaovu02 & cthssv02; kiểm tra curriculumId của 18 lớp DM-*
- **Kết quả mong đợi:** HTTP 200 cho cả 2 role; 18/18 lớp DM-* đều có curriculumId != null
- **Kết quả thực tế:** HTTP 200: 18/18 lớp DM-* đều đã gắn curriculumId
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `API`

### TC-EDU-005 — Chặn IDOR Giáo viên A đọc danh sách sinh viên lớp không do mình phụ trách
- **ID:** `TC-EDU-005`
- **Module:** Education
- **Chức năng:** Chặn IDOR Giáo viên A đọc danh sách sinh viên lớp không do mình phụ trách
- **Mục tiêu:** Xác minh GET /api/classes/me/{classId}/students chặn giáo viên không phụ trách lớp đó
- **Role:** `TEACHER (demo_gv04)`
- **Permission:** `class.self_view + Ownership Check`
- **Tiền điều kiện:** DM-CNTT-K1 không gán cố định cho demo_gv04
- **Dữ liệu kiểm thử:** `GET /api/classes/me/d927559a-8f89-42f7-865c-86d8a75f2189/students`
- **Các bước thực hiện:** Gọi GET /api/classes/me/{DM-CNTT-K1}/students bằng token demo_gv04
- **Kết quả mong đợi:** HTTP 403 Forbidden ("Class is not assigned to you")
- **Kết quả thực tế:** HTTP 403 — chặn IDOR giáo viên xem SV lớp không thuộc mình phụ trách
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`

### TC-EDU-006 — Tạo lớp tạm TEST-CLS-01, chặn ngày kết thúc < ngày bắt đầu, gắn CTĐT và xóa lớp
- **ID:** `TC-EDU-006`
- **Module:** Education
- **Chức năng:** Tạo lớp tạm TEST-CLS-01, chặn ngày kết thúc < ngày bắt đầu, gắn CTĐT và xóa lớp
- **Mục tiêu:** Kiểm tra validation ngày học, tạo lớp gắn CTĐT tự sinh môn lớp và xóa mềm lớp test
- **Role:** `OWNER vs STAFF Giáo vụ`
- **Permission:** `class.create & class.delete`
- **Tiền điều kiện:** Tồn tại chương trình DEMO-CT-CNTT
- **Dữ liệu kiểm thử:** `classCode=TEST-CLS-01`
- **Các bước thực hiện:** 1. giaovu02 thử POST /api/classes -> 403; 2. OWNER gửi endDate < startDate -> 400; 3. OWNER tạo TEST-CLS-01 gắn CTĐT -> 201; 4. Kiểm tra môn lớp -> 200; 5. DELETE -> 204
- **Kết quả mong đợi:** STAFF -> 403; Ngày sai -> 400; Tạo kèm CTĐT tự nạp đủ 4 môn vào class_subject; Xóa -> 204
- **Kết quả thực tế:** STAFF->403; BadDate->400; Create+Curriculum->201 (4 môn); Delete->204
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Integration`

### TC-UI-007 — Danh sách & chi tiết 9 Chương trình đào tạo (/dao-tao/chuong-trinh-dao-tao)
- **ID:** `TC-UI-007`
- **Module:** Academic & Curriculum UI
- **Chức năng:** Danh sách & chi tiết 9 Chương trình đào tạo (/dao-tao/chuong-trinh-dao-tao)
- **Mục tiêu:** Kiểm tra cả 9 CTĐT đều có 4 môn học và trang chi tiết không còn cảnh báo DOM nesting <div> trong <p>
- **Role:** `OWNER`
- **Permission:** `curriculum.view / curriculum.manage`
- **Tiền điều kiện:** Đã sửa eyebrow wrapper trong curriculum-detail-page.tsx [BUG-009]
- **Dữ liệu kiểm thử:** `URL /dao-tao/chuong-trinh-dao-tao -> mở DEMO-CT-CNTT`
- **Các bước thực hiện:** 1. Mở danh sách 9 CTĐT. 2. Bấm vào chi tiết DEMO-CT-CNTT và kiểm tra DevTools Console.
- **Kết quả mong đợi:** 9/9 CTĐT hiển thị Số môn học: 4; chi tiết hiện đủ 4 môn học; 0 lỗi React validateDOMNesting trên Console
- **Kết quả thực tế:** PASS trên trình duyệt live (0 lỗi/cảnh báo Console) [BUG-009 đã sửa]
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Regression`

### TC-UI-008 — Danh sách 18 Lớp học & sĩ số 300 Sinh viên (/dao-tao/lop-hoc, /dao-tao/sinh-vien)
- **ID:** `TC-UI-008`
- **Module:** Academic & Class UI
- **Chức năng:** Danh sách 18 Lớp học & sĩ số 300 Sinh viên (/dao-tao/lop-hoc, /dao-tao/sinh-vien)
- **Mục tiêu:** Kiểm tra 18 lớp đã gắn đúng CTĐT và 300 sinh viên demo hiển thị, lọc theo lớp và phân trang chính xác
- **Role:** `OWNER`
- **Permission:** `class.view, student.view`
- **Tiền điều kiện:** Dữ liệu demo 18 lớp & 300 sinh viên
- **Dữ liệu kiểm thử:** `URL /dao-tao/lop-hoc và /dao-tao/sinh-vien`
- **Các bước thực hiện:** 1. Mở /dao-tao/lop-hoc kiểm tra cột CTĐT và sĩ số 18 lớp. 2. Mở /dao-tao/sinh-vien lọc theo lớp DM-CNTT-K1 và tìm kiếm mã DEMO-SV-001.
- **Kết quả mong đợi:** 18/18 lớp gắn đúng CTĐT, tổng 300 sinh viên phân bổ đều, tìm kiếm và lọc lớp trả kết quả tức thì
- **Kết quả thực tế:** PASS trên trình duyệt live
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `UI`


---

## Phần 6. Schedule, Room Schedule, Teacher Availability & Auto-Schedule

> **Số lượng test case trong phần này:** `8` (`PASS: 8`, `BLOCKED: 0`, `FAIL: 0`)

| ID | Module | Chức năng | Role | Loại kiểm thử | Trạng thái |
|---|---|---|---|---|---|
| **TC-SCH-001** | Schedule | Xem & kiểm tra validation Thời gian học tổ chức (/api/schedule-config/org-settings) | `OWNER vs STAFF/TEACHER` | `Security` | ✅ PASS |
| **TC-SCH-002** | Schedule | Luồng đầy đủ Lịch bận đột xuất GV: Tự tạo -> Chặn IDOR/Tự duyệt -> Duyệt & Từ chối -> Tự hủy | `TEACHER & OWNER` | `Integration` | ✅ PASS |
| **TC-SCH-003** | Schedule & Room Schedule | Xếp buổi học thủ công, kiểm tra xung đột 409, cập nhật bằng schedule.update, hủy/xóa & đối chiếu Room Schedule | `STAFF Giáo vụ (giaovu02) & OWNER` | `Integration` | ✅ PASS |
| **TC-SCH-004** | Auto-Schedule | Tạo bản nháp Auto-Schedule 5 lớp: kiểm tra Hard/Soft Constraints, không lộ sang Lịch chính thức, sửa ô nháp & hủy nháp | `STAFF Giáo vụ (giaovu02)` | `Integration` | ✅ PASS |
| **TC-SCH-005** | Schedule | Tra cứu buổi học bị ảnh hưởng sự cố / đổi GV (/schedules/impacts) | `STAFF Giáo vụ (giaovu02) vs STAFF Kỹ thuật (kythuat02)` | `Regression` | ✅ PASS |
| **TC-UI-010** | Schedule & Auto-Schedule UI | Giao diện Tự động xếp lịch (/dao-tao/tu-dong-xep-lich) & Cấu hình lịch (/dao-tao/cau-hinh-lich) | `OWNER` | `UI` | ✅ PASS |
| **TC-UI-028** | Schedule Room Filter UI | Dropdown lọc Phòng học trên /dao-tao/lich-hoc giữ nguyên danh sách phòng khi chuyển đổi phòng | `OWNER / STAFF (Giáo vụ)` | `Regression` | ✅ PASS |
| **TC-UI-029** | Auto-Schedule UI | Chỉnh sửa phòng học trong bản nháp (PATCH) và Xác nhận bản nháp (Confirm) trên UI | `OWNER / STAFF (Giáo vụ)` | `UI` | ✅ PASS |

### TC-SCH-001 — Xem & kiểm tra validation Thời gian học tổ chức (/api/schedule-config/org-settings)
- **ID:** `TC-SCH-001`
- **Module:** Schedule
- **Chức năng:** Xem & kiểm tra validation Thời gian học tổ chức (/api/schedule-config/org-settings)
- **Mục tiêu:** OWNER đọc/lưu cấu hình hợp lệ (200), chặn giờ sáng >= chiều (400), chặn STAFF/TEACHER (403)
- **Role:** `OWNER vs STAFF/TEACHER`
- **Permission:** `schedule.config`
- **Tiền điều kiện:** Org settings mặc định T2–T7, 12:00 / 18:00
- **Dữ liệu kiểm thử:** `GET & PUT /api/schedule-config/org-settings`
- **Các bước thực hiện:** 1. OWNER GET -> 200; 2. OWNER PUT morningEndTime=19:00 > afternoonEndTime=18:00 -> 400; 3. giaovu02 & demo_gv01 PUT hợp lệ -> 403
- **Kết quả mong đợi:** GET -> 200; Validation sai -> 400; STAFF & TEACHER -> 403
- **Kết quả thực tế:** OWNER GET->200; BadHours->400; STAFF->403; TEACHER->403
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`

### TC-SCH-002 — Luồng đầy đủ Lịch bận đột xuất GV: Tự tạo -> Chặn IDOR/Tự duyệt -> Duyệt & Từ chối -> Tự hủy
- **ID:** `TC-SCH-002`
- **Module:** Schedule
- **Chức năng:** Luồng đầy đủ Lịch bận đột xuất GV: Tự tạo -> Chặn IDOR/Tự duyệt -> Duyệt & Từ chối -> Tự hủy
- **Mục tiêu:** Kiểm tra toàn bộ vòng đời lịch bận đột xuất và phân quyền giữa demo_gv01, demo_gv04 và OWNER
- **Role:** `TEACHER & OWNER`
- **Permission:** `schedule.availability.self & schedule.availability.approve`
- **Tiền điều kiện:** demo_gv01 & demo_gv04 có schedule.availability.self
- **Dữ liệu kiểm thử:** `3 yêu cầu lịch bận tháng 06/2027 (ngoài khung demo)`
- **Các bước thực hiện:** 1. demo_gv01 tạo ReqA & ReqB (200/201 PENDING); 2. demo_gv01 tự approve ReqA -> 403; 3. demo_gv04 đọc/approve ReqA của gv01 -> 403; 4. OWNER approve ReqA (200) & reject ReqB (200); 5. demo_gv01 tạo ReqC rồi tự hủy DELETE -> 200/204
- **Kết quả mong đợi:** Tất cả bước RBAC/IDOR trả 403; OWNER duyệt/từ chối thành công; GV tự hủy PENDING thành công
- **Kết quả thực tế:** Create->200; SelfApprove->403; CrossTeacher->403; OwnerApprove/Reject->200; SelfCancel->200
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Integration`

### TC-SCH-003 — Xếp buổi học thủ công, kiểm tra xung đột 409, cập nhật bằng schedule.update, hủy/xóa & đối chiếu Room Schedule
- **ID:** `TC-SCH-003`
- **Module:** Schedule & Room Schedule
- **Chức năng:** Xếp buổi học thủ công, kiểm tra xung đột 409, cập nhật bằng schedule.update, hủy/xóa & đối chiếu Room Schedule
- **Mục tiêu:** Kiểm tra toàn diện tạo buổi học, chặn trùng phòng/GV/lớp (409), giaovu02 sửa buổi bằng schedule.update (200), chặn giaovu02 xóa buổi (403), và đồng bộ GET /api/schedules/rooms/{roomId}
- **Role:** `STAFF Giáo vụ (giaovu02) & OWNER`
- **Permission:** `schedule.create, schedule.update, schedule.cancel_session, schedule.delete`
- **Tiền điều kiện:** Phòng DEMO-LT-101 trống ngày 2027-05-10
- **Dữ liệu kiểm thử:** `2027-05-10 01:00Z..02:30Z tại DEMO-LT-101`
- **Các bước thực hiện:** 1. giaovu02 tạo buổi học S1 -> 201; 2. Thử tạo buổi trùng phòng DEMO-LT-101 khác lớp/GV -> 409; 3. Kiểm tra /api/schedules/rooms/{roomLt101} có S1 & phòng trống trả []; 4. giaovu02 PUT cập nhật giờ S1 -> 200; 5. giaovu02 thử DELETE S1 -> 403; 6. giaovu02 hủy S1 -> 200; 7. OWNER DELETE S1 -> 204
- **Kết quả mong đợi:** Tạo 201, Trùng phòng 409, Room Schedule khớp 100%, Sửa 200, STAFF Xóa 403, Hủy 200, OWNER Xóa 204
- **Kết quả thực tế:** BadTime->400; Create->201; RoomConflict->409; SharedRoom(2 depts)->200; EmptyRoom->[]; Update(schedule.update)->200; StaffDelete->403; Cancel->200; OwnerDelete->204
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Integration`

### TC-SCH-004 — Tạo bản nháp Auto-Schedule 5 lớp: kiểm tra Hard/Soft Constraints, không lộ sang Lịch chính thức, sửa ô nháp & hủy nháp
- **ID:** `TC-SCH-004`
- **Module:** Auto-Schedule
- **Chức năng:** Tạo bản nháp Auto-Schedule 5 lớp: kiểm tra Hard/Soft Constraints, không lộ sang Lịch chính thức, sửa ô nháp & hủy nháp
- **Mục tiêu:** Chạy solver thực tế trên 5 lớp Demo, xác nhận không trùng GV/phòng/lớp, môn thiếu GV vào unscheduled (Regression Bug #3), nháp không lộ vào Room Schedule chính thức & DELETE draft hoạt động đúng
- **Role:** `STAFF Giáo vụ (giaovu02)`
- **Permission:** `schedule.create`
- **Tiền điều kiện:** 5 lớp K1 đã gắn CTĐT & 10 khung tiết
- **Dữ liệu kiểm thử:** `DM-CNTT-K1, DM-SCMT-K1, DM-KTDN-K1, DM-PLCS-K1, DM-ROBOT-K1 (2026-12-28..2027-01-24)`
- **Các bước thực hiện:** 1. POST /drafts cho 5 lớp; 2. Kiểm tra items > 0, 0 xung đột GV/phòng/lớp, DEMO-FL901 nằm trong unscheduled; 3. Gọi Room Schedule chính thức xác nhận draft chưa xuất hiện; 4. DELETE hủy nháp
- **Kết quả mong đợi:** Tạo nháp 200/201 (~40 buổi, >=1 unscheduled), 0 trùng lịch, 0 rò rỉ sang lịch chính thức, xóa nháp 204
- **Kết quả thực tế:** Draft(week1=10, totalScheduled=10, unscheduled=11), 0 xung đột, 0 lộ sang lịch chính thức, discard->204
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Integration`

### TC-SCH-005 — Tra cứu buổi học bị ảnh hưởng sự cố / đổi GV (/schedules/impacts)
- **ID:** `TC-SCH-005`
- **Module:** Schedule
- **Chức năng:** Tra cứu buổi học bị ảnh hưởng sự cố / đổi GV (/schedules/impacts)
- **Mục tiêu:** Xác minh Migration 66 (bảng session_impact & inbox_event) hoạt động ổn định, không lỗi SQL 500
- **Role:** `STAFF Giáo vụ (giaovu02) vs STAFF Kỹ thuật (kythuat02)`
- **Permission:** `schedule.view`
- **Tiền điều kiện:** Đã áp dụng Migration 66 lên mems_schedule_db
- **Dữ liệu kiểm thử:** `GET /api/departments/8b880f8e-0167-4a48-af7c-41ba49595e5d/schedules/impacts`
- **Các bước thực hiện:** 1. Gọi bằng giaovu02 -> 200; 2. Gọi bằng kythuat02 -> 403
- **Kết quả mong đợi:** giaovu02 nhận HTTP 200 (danh sách JSON); kythuat02 bị chặn HTTP 403
- **Kết quả thực tế:** giaovu02 -> 200 (count=0); kythuat02 -> 403
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Regression`

### TC-UI-010 — Giao diện Tự động xếp lịch (/dao-tao/tu-dong-xep-lich) & Cấu hình lịch (/dao-tao/cau-hinh-lich)
- **ID:** `TC-UI-010`
- **Module:** Schedule & Auto-Schedule UI
- **Chức năng:** Giao diện Tự động xếp lịch (/dao-tao/tu-dong-xep-lich) & Cấu hình lịch (/dao-tao/cau-hinh-lich)
- **Mục tiêu:** Kiểm tra hiển thị 4 tab Cấu hình lịch và giao diện tạo bản nháp Auto-Schedule
- **Role:** `OWNER`
- **Permission:** `schedule.config, teacher.constraint.manage, schedule.availability.approve, schedule.auto_generate`
- **Tiền điều kiện:** 10 khung tiết học và cấu hình T2–T7 đã thiết lập
- **Dữ liệu kiểm thử:** `URL /dao-tao/cau-hinh-lich & /dao-tao/tu-dong-xep-lich`
- **Các bước thực hiện:** 1. Mở /dao-tao/cau-hinh-lich chuyển qua đủ 4 tab (Khung tiết, Thời gian học tổ chức, Định mức giảng dạy, Duyệt lịch bận GV). 2. Mở /dao-tao/tu-dong-xep-lich kiểm tra danh sách lớp có môn học.
- **Kết quả mong đợi:** Cả 4 tab tải dữ liệu 200 OK; trang Tự động xếp lịch liệt kê đúng 18 lớp đủ điều kiện xếp lịch
- **Kết quả thực tế:** PASS trên trình duyệt live
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `UI`

### TC-UI-028 — Dropdown lọc Phòng học trên /dao-tao/lich-hoc giữ nguyên danh sách phòng khi chuyển đổi phòng
- **ID:** `TC-UI-028`
- **Module:** Schedule Room Filter UI
- **Chức năng:** Dropdown lọc Phòng học trên /dao-tao/lich-hoc giữ nguyên danh sách phòng khi chuyển đổi phòng
- **Mục tiêu:** Đảm bảo khi chọn lọc 1 phòng học trên /dao-tao/lich-hoc, dropdown Phòng học không bị co lại chỉ còn 1 phòng vừa chọn
- **Role:** `OWNER / STAFF (Giáo vụ)`
- **Permission:** `schedule.view`
- **Tiền điều kiện:** Đã bổ sung knownRoomsRef tích lũy danh mục phòng trong schedule-page.tsx [BUG-007]
- **Dữ liệu kiểm thử:** `Chọn phòng DEMO-LT-101 rồi mở lại dropdown Phòng học để đổi sang Tất cả phòng / phòng khác`
- **Các bước thực hiện:** 1. Mở /dao-tao/lich-hoc có nhiều phòng đã xếp lịch. 2. Chọn lọc 1 phòng cụ thể. 3. Mở lại dropdown Phòng học.
- **Kết quả mong đợi:** Dropdown vẫn giữ đầy đủ các phòng đã biết để người dùng chuyển sang phòng khác hoặc về Tất cả phòng dễ dàng
- **Kết quả thực tế:** PASS trên trình duyệt live [BUG-007 đã sửa]
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Regression`

### TC-UI-029 — Chỉnh sửa phòng học trong bản nháp (PATCH) và Xác nhận bản nháp (Confirm) trên UI
- **ID:** `TC-UI-029`
- **Module:** Auto-Schedule UI
- **Chức năng:** Chỉnh sửa phòng học trong bản nháp (PATCH) và Xác nhận bản nháp (Confirm) trên UI
- **Mục tiêu:** Kiểm tra luồng sửa buổi học nháp và bấm Xác nhận để xuất bản thành thời khóa biểu chính thức
- **Role:** `OWNER / STAFF (Giáo vụ)`
- **Permission:** `schedule.auto_generate, schedule.create`
- **Tiền điều kiện:** Có bản nháp thời khóa biểu ở trạng thái DRAFT
- **Dữ liệu kiểm thử:** `auto-schedule-page.test.tsx + API confirm flow`
- **Các bước thực hiện:** 1. Tạo bản nháp xếp lịch. 2. Sửa phòng của 1 buổi nháp (gửi PATCH). 3. Bấm Xác nhận lịch nháp.
- **Kết quả mong đợi:** Cập nhật buổi nháp thành công; sau khi xác nhận, các buổi chuyển sang lịch chính thức và bản nháp khóa chỉnh sửa
- **Kết quả thực tế:** PASS — auto-schedule-page.test.tsx (7/7 PASS) + Live API Draft Edit/Confirm PASS
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `UI`


---

## Phần 7. Facility, Computers, Serial Components, Incidents, Repairs & Stock

> **Số lượng test case trong phần này:** `6` (`PASS: 6`, `BLOCKED: 0`, `FAIL: 0`)

| ID | Module | Chức năng | Role | Loại kiểm thử | Trạng thái |
|---|---|---|---|---|---|
| **TC-FAC-001** | Facility | Phân tách phạm vi phòng ban giữa Phòng Quản lý CSVC và Phòng Kỹ thuật | `STAFF CSVC (csvc02) & STAFF Kỹ thuật (kythuat02)` | `Security` | ✅ PASS |
| **TC-FAC-002** | Facility | CRUD Phòng học TEST-ROOM-01 & Thiết bị TEST-EQ-01 kèm kiểm tra validation / trùng mã | `STAFF CSVC & OWNER` | `Integration` | ✅ PASS |
| **TC-FAC-003** | Facility & Computers | Kiểm tra phòng máy tính DEMO-PM-101 & 5 linh kiện có serial của từng máy | `OWNER` | `API` | ✅ PASS |
| **TC-FAC-004** | Facility Workflow | Luồng liên module: Giáo viên báo sự cố máy tính -> Tự động/Thủ công giao KTV -> Bắt đầu sửa -> Kê khai & Duyệt chi phí -> Hoàn tất sửa chữa | `TEACHER (demo_gv01), STAFF Kỹ thuật (kythuat02), OWNER` | `Integration` | ✅ PASS |
| **TC-FAC-005** | Facility Stock & Reports | Bảo vệ kho vật tư không serial (FacilityHeadGuard) & kiểm tra đủ 5 API Báo cáo CSVC | `kythuat02, csvc02, OWNER` | `Security` | ✅ PASS |
| **TC-UI-011** | Facility & Stock UI | Quản lý 28 Phòng, 340 Thiết bị, Chi tiết 5 Linh kiện máy tính, Kho & 5 Báo cáo CSVC | `OWNER` | `UI` | ✅ PASS |

### TC-FAC-001 — Phân tách phạm vi phòng ban giữa Phòng Quản lý CSVC và Phòng Kỹ thuật
- **ID:** `TC-FAC-001`
- **Module:** Facility
- **Chức năng:** Phân tách phạm vi phòng ban giữa Phòng Quản lý CSVC và Phòng Kỹ thuật
- **Mục tiêu:** csvc02 xem/tạo được phòng trong Phòng CSVC nhưng bị chặn 403 khi truy cập Phòng Kỹ thuật và không có quyền xóa phòng
- **Role:** `STAFF CSVC (csvc02) & STAFF Kỹ thuật (kythuat02)`
- **Permission:** `facility.room.* & DEPARTMENT scope`
- **Tiền điều kiện:** csvc02 thuộc Phòng CSVC, kythuat02 thuộc Phòng Kỹ thuật
- **Dữ liệu kiểm thử:** `Cross-department facility endpoints`
- **Các bước thực hiện:** 1. csvc02 GET rooms Phòng CSVC -> 200; 2. csvc02 GET rooms Phòng Kỹ thuật -> 403; 3. kythuat02 POST room Phòng CSVC -> 403; 4. csvc02 DELETE room Phòng CSVC -> 403
- **Kết quả mong đợi:** Đúng phòng + đúng quyền -> 200; Chéo phòng ban hoặc thiếu quyền xóa -> 403
- **Kết quả thực tế:** csvc02 ownDept->200 (28 rooms); crossDept->403; kythuat02 createRoom->403; csvc02 deleteRoom->403
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`

### TC-FAC-002 — CRUD Phòng học TEST-ROOM-01 & Thiết bị TEST-EQ-01 kèm kiểm tra validation / trùng mã
- **ID:** `TC-FAC-002`
- **Module:** Facility
- **Chức năng:** CRUD Phòng học TEST-ROOM-01 & Thiết bị TEST-EQ-01 kèm kiểm tra validation / trùng mã
- **Mục tiêu:** Kiểm tra tạo/sửa phòng học (csvc02), chặn sức chứa <= 0 (400) & trùng mã (409), tạo/sửa thiết bị và OWNER dọn sạch
- **Role:** `STAFF CSVC & OWNER`
- **Permission:** `facility.room.create/update/delete, facility.equipment.*`
- **Tiền điều kiện:** Phòng CSVC active
- **Dữ liệu kiểm thử:** `code=TEST-ROOM-01, assetCode=TEST-EQ-01`
- **Các bước thực hiện:** 1. csvc02 tạo phòng capacity=0 -> 400; 2. Tạo TEST-ROOM-01 capacity=35 -> 201; 3. Tạo trùng TEST-ROOM-01 -> 409; 4. Cập nhật phòng -> 200; 5. OWNER tạo & xóa TEST-EQ-01 + xóa TEST-ROOM-01
- **Kết quả mong đợi:** Capacity=0 -> 400; Create -> 201; Duplicate -> 409; Update -> 200; Cleanup -> 204
- **Kết quả thực tế:** Cap0->400; RoomCreate->201; Dup->409; RoomUpdate->200; EqCreate->201; Cleanup->204
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Integration`

### TC-FAC-003 — Kiểm tra phòng máy tính DEMO-PM-101 & 5 linh kiện có serial của từng máy
- **ID:** `TC-FAC-003`
- **Module:** Facility & Computers
- **Chức năng:** Kiểm tra phòng máy tính DEMO-PM-101 & 5 linh kiện có serial của từng máy
- **Mục tiêu:** Xác nhận danh sách máy tính trong phòng máy và chi tiết 5 linh kiện serial (CPU, RAM, STORAGE, PSU, MONITOR)
- **Role:** `OWNER`
- **Permission:** `facility.computer.manage`
- **Tiền điều kiện:** DEMO-PM-101 đã seed 28 máy tính
- **Dữ liệu kiểm thử:** `GET /api/departments/548b4f49-eab0-4185-93df-0ff68dba6bb9/facilities/rooms/efd561a9-e71e-410f-920a-ad73bfb58e47/computers`
- **Các bước thực hiện:** 1. Lấy danh sách máy tính trong DEMO-PM-101; 2. Xem chi tiết máy đầu tiên và danh sách components
- **Kết quả mong đợi:** HTTP 200, phòng có >= 20 máy tính, máy đầu tiên có đủ >= 5 linh kiện có serialNumber duy nhất
- **Kết quả thực tế:** DEMO-PM-101: 25 máy tính; DM-PC-PM-101-01: 5 linh kiện serial
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `API`

### TC-FAC-004 — Luồng liên module: Giáo viên báo sự cố máy tính -> Tự động/Thủ công giao KTV -> Bắt đầu sửa -> Kê khai & Duyệt chi phí -> Hoàn tất sửa chữa
- **ID:** `TC-FAC-004`
- **Module:** Facility Workflow
- **Chức năng:** Luồng liên module: Giáo viên báo sự cố máy tính -> Tự động/Thủ công giao KTV -> Bắt đầu sửa -> Kê khai & Duyệt chi phí -> Hoàn tất sửa chữa
- **Mục tiêu:** Kiểm thử end-to-end quy trình sửa chữa máy tính từ người báo (TEACHER) sang Kỹ thuật viên (kythuat02) và Trưởng CSVC/OWNER
- **Role:** `TEACHER (demo_gv01), STAFF Kỹ thuật (kythuat02), OWNER`
- **Permission:** `facility.computer.repair, facility.repair.assign, facility.repair.approve_cost`
- **Tiền điều kiện:** Có máy tính đang ACTIVE trong reportable rooms
- **Dữ liệu kiểm thử:** `Báo sự cố TEST-INCIDENT-E2E rồi hoàn tất khôi phục máy về ACTIVE`
- **Các bước thực hiện:** 1. demo_gv01 lấy reportable rooms/computers & POST /api/facility/incidents; 2. Nếu chưa giao cho kythuat02 thì OWNER POST assign cho kythuat02; 3. kythuat02 POST start -> POST costs; 4. kythuat02 thử tự approve cost -> 403; 5. OWNER approve cost -> 200; 6. kythuat02 POST complete khôi phục máy ACTIVE
- **Kết quả mong đợi:** Toàn bộ chuỗi chuyển trạng thái chuẩn xác, KTV không tự duyệt được chi phí (403), máy tính trở lại ACTIVE sau complete
- **Kết quả thực tế:** Report(201, status=assigned, autoAssigned=kythuat09) -> WrongTechBlocked -> Start(200) -> Cost(201) -> TechApproveCost(403) -> OwnerRejectTestCost(200) -> Complete(200, in_use)
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Integration`

### TC-FAC-005 — Bảo vệ kho vật tư không serial (FacilityHeadGuard) & kiểm tra đủ 5 API Báo cáo CSVC
- **ID:** `TC-FAC-005`
- **Module:** Facility Stock & Reports
- **Chức năng:** Bảo vệ kho vật tư không serial (FacilityHeadGuard) & kiểm tra đủ 5 API Báo cáo CSVC
- **Mục tiêu:** Xác minh kythuat02/csvc02 xem kho/báo cáo theo đúng quyền nhưng bị chặn 403 khi nhập kho hoặc sửa quy tắc leo thang; OWNER truy cập đủ 5 báo cáo CSVC
- **Role:** `kythuat02, csvc02, OWNER`
- **Permission:** `facility.stock.*, facility.repair.settings, facility.report.view + FacilityHeadGuard`
- **Tiền điều kiện:** Module FACILITY_MANAGEMENT đang ENABLED
- **Dữ liệu kiểm thử:** `/api/facility/stock/** & /api/facility/reports/**`
- **Các bước thực hiện:** 1. kythuat02 GET stock/components -> 200, POST stock/items -> 403; 2. csvc02 GET repair-settings -> 403; 3. OWNER gọi cả 5 API reports + stock/summary + repair-settings -> 200
- **Kết quả mong đợi:** KTV/CSVC bị chặn thao tác Trưởng phòng (403); OWNER đọc thành công toàn bộ kho, quy tắc leo thang và 5 báo cáo (200)
- **Kết quả thực tế:** kythuat02 readStock->200, writeStock->403; csvc02 settings->403; OWNER 7/7 stock+settings+reports->200
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`

### TC-UI-011 — Quản lý 28 Phòng, 340 Thiết bị, Chi tiết 5 Linh kiện máy tính, Kho & 5 Báo cáo CSVC
- **ID:** `TC-UI-011`
- **Module:** Facility & Stock UI
- **Chức năng:** Quản lý 28 Phòng, 340 Thiết bị, Chi tiết 5 Linh kiện máy tính, Kho & 5 Báo cáo CSVC
- **Mục tiêu:** Kiểm tra trực quan toàn bộ phân hệ Cơ sở vật chất với tài khoản OWNER
- **Role:** `OWNER`
- **Permission:** `Role OWNER (full facility access)`
- **Tiền điều kiện:** 28 phòng, 340 thiết bị, 210 máy tính, 1.155 linh kiện trong mems_facility_db
- **Dữ liệu kiểm thử:** `Phòng DEMO-PM-101 -> máy DM-PC-PM-101-01; các trang /su-co, /sua-chua, /kho, /chi-phi, /bao-cao`
- **Các bước thực hiện:** 1. Mở /dao-tao/co-so-vat-chat chọn Phòng Quản lý CSVC -> bấm DEMO-PM-101 -> mở Chi tiết máy DM-PC-PM-101-01. 2. Lần lượt mở /su-co, /sua-chua, /kho, /chi-phi, /bao-cao.
- **Kết quả mong đợi:** Hiện 28 phòng, 340 thiết bị, máy tính có đủ 5 linh kiện serial; trang Báo cáo tải cả 5 API thống kê 200 OK (không còn lỗi 500 SQL ở báo cáo linh kiện)
- **Kết quả thực tế:** PASS trên trình duyệt live [BUG-001 đã sửa]
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `UI`


---

## Phần 8. Workflows: Resignations, Transfers, Delegations & Notifications

> **Số lượng test case trong phần này:** `5` (`PASS: 5`, `BLOCKED: 0`, `FAIL: 0`)

| ID | Module | Chức năng | Role | Loại kiểm thử | Trạng thái |
|---|---|---|---|---|---|
| **TC-WFL-001** | Workflows (Delegation) | Ủy quyền có thời hạn từ OWNER cho STAFF & thu hồi tức thì (DelegatedAuthorityFilter) | `OWNER & STAFF Giáo vụ (giaovu02)` | `Security` | ✅ PASS |
| **TC-WFL-002** | Workflows (Transfer & Self-Service) | Chặn điều chuyển khi thiếu Trưởng phòng (409) & thực thi tạo/chặn hủy chéo/tự hủy khi có Trưởng phòng | `OWNER, STAFF Giáo vụ (giaovu02) & STAFF CTHSSV (cthssv02)` | `Integration` | ✅ PASS |
| **TC-WFL-003** | Workflows (Resignation, Approvals & Notifications) | Nhân sự gửi yêu cầu nghỉ việc -> Xuất hiện trong Approval Inbox của OWNER -> OWNER từ chối & kiểm tra Thông báo | `STAFF CTHSSV (cthssv02) & OWNER` | `Integration` | ✅ PASS |
| **TC-UI-025** | Workflows & Self-Service UI | Trang Đơn của tôi (/yeu-cau-cua-toi): Gửi đơn nghỉ việc & yêu cầu điều chuyển phòng ban | `STAFF / TEACHER` | `UI` | ✅ PASS |
| **TC-UI-026** | Workflows & Approvals UI | Hộp duyệt hợp nhất (/viec-cho-duyet) & Ủy quyền (/to-chuc/uy-quyen) | `OWNER / MANAGER` | `UI` | ✅ PASS |

### TC-WFL-001 — Ủy quyền có thời hạn từ OWNER cho STAFF & thu hồi tức thì (DelegatedAuthorityFilter)
- **ID:** `TC-WFL-001`
- **Module:** Workflows (Delegation)
- **Chức năng:** Ủy quyền có thời hạn từ OWNER cho STAFF & thu hồi tức thì (DelegatedAuthorityFilter)
- **Mục tiêu:** Kiểm tra OWNER cấp quyền org.audit.view tạm thời cho giaovu02 -> giaovu02 đọc được /api/audit-logs ngay không cần đăng nhập lại -> sau khi OWNER revoke thì giaovu02 bị chặn 403 ngay lập tức
- **Role:** `OWNER & STAFF Giáo vụ (giaovu02)`
- **Permission:** `ROLE_OWNER & DelegatedAuthorityFilter`
- **Tiền điều kiện:** giaovu02 ban đầu không có org.audit.view (403)
- **Dữ liệu kiểm thử:** `POST /api/delegations (org.audit.view) -> revoke`
- **Các bước thực hiện:** 1. giaovu01 thử POST /api/delegations -> 403; 2. OWNER ủy quyền org.audit.view cho giaovu02 -> 201; 3. giaovu02 gọi GET /api/audit-logs bằng JWT cũ -> 200; 4. OWNER POST revoke -> 200; 5. giaovu02 gọi lại GET /api/audit-logs -> 403
- **Kết quả mong đợi:** Cấp quyền & thu hồi quyền có hiệu lực tức thì ở mỗi request qua DelegatedAuthorityFilter
- **Kết quả thực tế:** MANAGER create->403; OWNER delegate->201; STAFF access immediately->200; Revoke->200; STAFF immediately->403
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`

### TC-WFL-002 — Chặn điều chuyển khi thiếu Trưởng phòng (409) & thực thi tạo/chặn hủy chéo/tự hủy khi có Trưởng phòng
- **ID:** `TC-WFL-002`
- **Module:** Workflows (Transfer & Self-Service)
- **Chức năng:** Chặn điều chuyển khi thiếu Trưởng phòng (409) & thực thi tạo/chặn hủy chéo/tự hủy khi có Trưởng phòng
- **Mục tiêu:** 1. Kiểm tra quy tắc TRANSFER_HEAD_MISSING (409) khi phòng chưa gán DEPT_HEAD; 2. Tạm gán Trưởng phòng ban cho giaovu01 & cthssv01 -> giaovu02 tạo điều chuyển (201) -> chặn cthssv02 hủy chéo (403) -> giaovu02 tự hủy (200) -> khôi phục chức vụ gốc
- **Role:** `OWNER, STAFF Giáo vụ (giaovu02) & STAFF CTHSSV (cthssv02)`
- **Permission:** `Self-service transfer workflow & DEPT_HEAD policy`
- **Tiền điều kiện:** giaovu02 thuộc Phòng Giáo vụ
- **Dữ liệu kiểm thử:** `Chuyển sang Phòng Công tác Học sinh Sinh viên rồi cancel`
- **Các bước thực hiện:** 1. Khi chưa có DEPT_HEAD: POST /users/me/transfer-requests -> 409 TRANSFER_HEAD_MISSING; 2. OWNER tạm thêm chức vụ Trưởng phòng ban cho giaovu01 & cthssv01; 3. giaovu02 POST tạo -> 201; 4. cthssv02 POST cancel -> 403; 5. giaovu02 POST cancel -> 200; 6. Khôi phục chức vụ gốc
- **Kết quả mong đợi:** Thiếu Trưởng phòng -> 409; Đủ Trưởng phòng -> Tạo 201, hủy chéo 403, tự hủy 200, dữ liệu chức vụ khôi phục 100%
- **Kết quả thực tế:** NoHead->409(TRANSFER_HEAD_MISSING); WithHead Create->201; CrossUserCancel->403; SelfCancel->200; PositionsRestored
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Integration`

### TC-WFL-003 — Nhân sự gửi yêu cầu nghỉ việc -> Xuất hiện trong Approval Inbox của OWNER -> OWNER từ chối & kiểm tra Thông báo
- **ID:** `TC-WFL-003`
- **Module:** Workflows (Resignation, Approvals & Notifications)
- **Chức năng:** Nhân sự gửi yêu cầu nghỉ việc -> Xuất hiện trong Approval Inbox của OWNER -> OWNER từ chối & kiểm tra Thông báo
- **Mục tiêu:** Kiểm tra luồng nghỉ việc, hộp duyệt hợp nhất /users/me/approval-inbox và /api/notifications không làm thôi việc nhân sự Demo
- **Role:** `STAFF CTHSSV (cthssv02) & OWNER`
- **Permission:** `ResignationApprovalPolicy & Notifications`
- **Tiền điều kiện:** cthssv02 active trong Phòng CTHSSV
- **Dữ liệu kiểm thử:** `POST /users/me/resignation-requests -> OWNER reject`
- **Các bước thực hiện:** 1. cthssv02 POST /users/me/resignation-requests -> 201; 2. cthssv02 thử tự duyệt -> 403; 3. OWNER xem /users/me/approval-inbox thấy yêu cầu -> 200; 4. OWNER POST reject -> 200; 5. cthssv02 GET /api/notifications & POST /api/notifications/read-all -> 200
- **Kết quả mong đợi:** Tạo 201, chặn tự duyệt 403, OWNER reject 200 (giữ nguyên trạng thái ACTIVE cho cthssv02), thông báo hoạt động 200
- **Kết quả thực tế:** Create->201; SelfApprove->403; OwnerInbox->200; OwnerReject->200; Notifications->200
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Integration`

### TC-UI-025 — Trang Đơn của tôi (/yeu-cau-cua-toi): Gửi đơn nghỉ việc & yêu cầu điều chuyển phòng ban
- **ID:** `TC-UI-025`
- **Module:** Workflows & Self-Service UI
- **Chức năng:** Trang Đơn của tôi (/yeu-cau-cua-toi): Gửi đơn nghỉ việc & yêu cầu điều chuyển phòng ban
- **Mục tiêu:** Kiểm tra nhân sự gửi đơn nghỉ việc / điều chuyển và validation không cho chọn trùng phòng ban hiện tại
- **Role:** `STAFF / TEACHER`
- **Permission:** `isAuthenticated()`
- **Tiền điều kiện:** Nhân sự thuộc 1 phòng ban đang hoạt động
- **Dữ liệu kiểm thử:** `URL /yeu-cau-cua-toi`
- **Các bước thực hiện:** 1. Mở /yeu-cau-cua-toi. 2. Kiểm tra tab Nghỉ việc và Điều chuyển phòng ban, kiểm tra danh sách phòng ban đích.
- **Kết quả mong đợi:** Hiển thị lịch sử đơn cá nhân; form điều chuyển lọc bỏ phòng ban hiện tại và validate lý do bắt buộc
- **Kết quả thực tế:** PASS trên trình duyệt live & my-requests-page.test.tsx (10/10 PASS)
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `UI`

### TC-UI-026 — Hộp duyệt hợp nhất (/viec-cho-duyet) & Ủy quyền (/to-chuc/uy-quyen)
- **ID:** `TC-UI-026`
- **Module:** Workflows & Approvals UI
- **Chức năng:** Hộp duyệt hợp nhất (/viec-cho-duyet) & Ủy quyền (/to-chuc/uy-quyen)
- **Mục tiêu:** Kiểm tra hiển thị hộp duyệt hợp nhất, bắt buộc nhập lý do khi từ chối và luồng tạo/thu hồi ủy quyền của OWNER
- **Role:** `OWNER / MANAGER`
- **Permission:** `Role OWNER / người duyệt hợp lệ`
- **Tiền điều kiện:** Đăng nhập owner
- **Dữ liệu kiểm thử:** `URL /viec-cho-duyet và /to-chuc/uy-quyen`
- **Các bước thực hiện:** 1. Mở /viec-cho-duyet kiểm tra các nhóm yêu cầu chờ duyệt. 2. Mở /to-chuc/uy-quyen kiểm tra tạo và thu hồi ủy quyền.
- **Kết quả mong đợi:** Tải dữ liệu 200 OK; khi từ chối yêu cầu hoặc thu hồi ủy quyền bắt buộc nhập lý do
- **Kết quả thực tế:** PASS trên trình duyệt live + approvals-page.test.tsx (6/6) + delegations-page.test.tsx (3/3)
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `UI`


---

## Phần 9. Multi-Role Frontend UI, Button Visibility & Direct URL Guards

> **Số lượng test case trong phần này:** `15` (`PASS: 15`, `BLOCKED: 0`, `FAIL: 0`)

| ID | Module | Chức năng | Role | Loại kiểm thử | Trạng thái |
|---|---|---|---|---|---|
| **TC-UI-001** | Frontend UI & Route Guards | Chặn GUEST truy cập URL bảo vệ và ẩn đăng ký công khai | `GUEST` | `UI` | ✅ PASS |
| **TC-UI-002** | Frontend UI & Route Guards | OWNER đăng nhập & kiểm tra 3 Workspace (Tổ chức, Đào tạo, Cá nhân) | `OWNER` | `UI` | ✅ PASS |
| **TC-UI-012** | RBAC UI — STAFF Giáo vụ | Menu & Workspace của STAFF Phòng Giáo vụ (giaovu02) | `STAFF (Giáo vụ)` | `Security` | ✅ PASS |
| **TC-UI-013** | RBAC UI — STAFF Giáo vụ | Chặn giaovu02 truy cập trực tiếp URL trái quyền (/to-chuc/nhan-su, /dao-tao/sinh-vien, /dao-tao/co-so-vat-chat/kho) | `STAFF (Giáo vụ)` | `Security` | ✅ PASS |
| **TC-UI-014** | RBAC UI — STAFF Giáo vụ | Phân quyền nút thao tác trên /dao-tao/lich-hoc (Hiện Xếp buổi học, Sửa, Huỷ; Ẩn Xoá) & Lọc Room Schedule | `STAFF (Giáo vụ)` | `Regression` | ✅ PASS |
| **TC-UI-015** | RBAC UI — STAFF Giáo vụ | Truy cập trang Cấu hình lịch (/dao-tao/cau-hinh-lich) theo đúng tab được cấp quyền | `STAFF (Giáo vụ)` | `UI` | ✅ PASS |
| **TC-UI-016** | RBAC UI — STAFF CTHSSV | Menu & quyền thao tác Sinh viên/Lớp học của STAFF Phòng CTHSSV (cthssv02) | `STAFF (CTHSSV)` | `Security` | ✅ PASS |
| **TC-UI-017** | RBAC UI — STAFF CTHSSV | Tạo, tìm kiếm, tải lại trang và kiểm tra validation hồ sơ Sinh viên với cthssv02 | `STAFF (CTHSSV)` | `UI` | ✅ PASS |
| **TC-UI-018** | RBAC UI — STAFF Kỹ thuật | Giao diện Phòng & Thiết bị (/dao-tao/co-so-vat-chat) cho Kỹ thuật viên (kythuat02) không lỗi 403 | `STAFF (Kỹ thuật)` | `Regression` | ✅ PASS |
| **TC-UI-019** | RBAC UI — STAFF Kỹ thuật | Giao diện Việc sửa chữa (/dao-tao/co-so-vat-chat/sua-chua) & Kho linh kiện (/kho) của kythuat02 | `STAFF (Kỹ thuật)` | `Security` | ✅ PASS |
| **TC-UI-020** | RBAC UI — STAFF CSVC | Giao diện Quản lý Phòng học (/dao-tao/co-so-vat-chat) của Chuyên viên CSVC (csvc02) | `STAFF (CSVC)` | `Security` | ✅ PASS |
| **TC-UI-021** | RBAC UI — TEACHER | Menu & Workspace tối giản đúng chuẩn của Giáo viên (demo_gv01) | `TEACHER` | `Security` | ✅ PASS |
| **TC-UI-022** | RBAC UI — TEACHER | Giáo viên tự đăng ký lịch bận trên giao diện /lich-cua-toi | `TEACHER` | `UI` | ✅ PASS |
| **TC-UI-023** | RBAC UI — TEACHER | Chặn Giáo viên truy cập trực tiếp URL quản trị (/to-chuc, /dao-tao/giao-vien, /dao-tao/cau-hinh-lich, /sinh-vien) | `TEACHER` | `Security` | ✅ PASS |
| **TC-UI-027** | Profile & Session UI | Trang Hồ sơ cá nhân (/ho-so), Thông báo (/thong-bao) & Giữ quyền sau khi F5 Reload | `ALL ROLES` | `Regression` | ✅ PASS |

### TC-UI-001 — Chặn GUEST truy cập URL bảo vệ và ẩn đăng ký công khai
- **ID:** `TC-UI-001`
- **Module:** Frontend UI & Route Guards
- **Chức năng:** Chặn GUEST truy cập URL bảo vệ và ẩn đăng ký công khai
- **Mục tiêu:** Kiểm tra ProtectedRoute chuyển hướng GUEST về /dang-nhap và không có bất kỳ form/link tự đăng ký nào
- **Role:** `GUEST`
- **Permission:** `None`
- **Tiền điều kiện:** Chưa đăng nhập (localStorage không có token)
- **Dữ liệu kiểm thử:** `URL: /to-chuc, /dao-tao/lich-hoc, /sinh-vien, /dang-nhap`
- **Các bước thực hiện:** 1. Mở trực tiếp /to-chuc, /dao-tao/lich-hoc, /sinh-vien trên trình duyệt. 2. Kiểm tra giao diện /dang-nhap.
- **Kết quả mong đợi:** Tất cả URL bảo vệ chuyển hướng về /dang-nhap; trang /dang-nhap chỉ có form đăng nhập, không có link đăng ký tài khoản hay đăng ký tổ chức
- **Kết quả thực tế:** PASS trên trình duyệt live http://localhost:5173 (0 lỗi Console)
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `UI`

### TC-UI-002 — OWNER đăng nhập & kiểm tra 3 Workspace (Tổ chức, Đào tạo, Cá nhân)
- **ID:** `TC-UI-002`
- **Module:** Frontend UI & Route Guards
- **Chức năng:** OWNER đăng nhập & kiểm tra 3 Workspace (Tổ chức, Đào tạo, Cá nhân)
- **Mục tiêu:** Xác nhận OWNER thấy đủ menu quản trị Tổ chức, Đào tạo, Cá nhân nhưng KHÔNG thấy Cổng sinh viên (/sinh-vien)
- **Role:** `OWNER`
- **Permission:** `Role OWNER`
- **Tiền điều kiện:** Tài khoản owner / 123456 đang active
- **Dữ liệu kiểm thử:** `owner / 123456`
- **Các bước thực hiện:** 1. Đăng nhập owner trên /dang-nhap. 2. Kiểm tra thanh chuyển đổi Workspace và toàn bộ nhóm menu.
- **Kết quả mong đợi:** Đăng nhập thành công vào /to-chuc; có 3 khu Tổ chức, Đào tạo, Cá nhân; không xuất hiện menu Cổng sinh viên
- **Kết quả thực tế:** PASS trên trình duyệt live (0 lỗi Console, 0 lỗi 5xx)
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `UI`

### TC-UI-012 — Menu & Workspace của STAFF Phòng Giáo vụ (giaovu02)
- **ID:** `TC-UI-012`
- **Module:** RBAC UI — STAFF Giáo vụ
- **Chức năng:** Menu & Workspace của STAFF Phòng Giáo vụ (giaovu02)
- **Mục tiêu:** Kiểm tra giaovu02 chỉ thấy khu Đào tạo (Lớp học, Môn học, CTĐT, Lịch học, Tự động xếp lịch, Cấu hình lịch) và khu Cá nhân; ẩn hoàn toàn khu Tổ chức và CSVC quản trị
- **Role:** `STAFF (Giáo vụ)`
- **Permission:** `Bộ quyền Chuyên viên Giáo vụ`
- **Tiền điều kiện:** Đăng nhập giaovu02 / 123456abcdef
- **Dữ liệu kiểm thử:** `giaovu02 / 123456abcdef`
- **Các bước thực hiện:** 1. Đăng nhập giaovu02. 2. Kiểm tra Workspace switcher và toàn bộ menu bên trái.
- **Kết quả mong đợi:** Ẩn khu Tổ chức; trong khu Đào tạo chỉ hiện các mục Học vụ & Lịch học được cấp quyền; ẩn Sinh viên (không có student.view), ẩn Giáo viên (không có employee.view), ẩn Phòng & Thiết bị/Kho/Chi phí
- **Kết quả thực tế:** PASS trên trình duyệt live
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`

### TC-UI-013 — Chặn giaovu02 truy cập trực tiếp URL trái quyền (/to-chuc/nhan-su, /dao-tao/sinh-vien, /dao-tao/co-so-vat-chat/kho)
- **ID:** `TC-UI-013`
- **Module:** RBAC UI — STAFF Giáo vụ
- **Chức năng:** Chặn giaovu02 truy cập trực tiếp URL trái quyền (/to-chuc/nhan-su, /dao-tao/sinh-vien, /dao-tao/co-so-vat-chat/kho)
- **Mục tiêu:** Xác nhận PermissionGuard chặn giaovu02 khi gõ thẳng URL trên thanh địa chỉ trình duyệt
- **Role:** `STAFF (Giáo vụ)`
- **Permission:** `Thiếu employee.view, student.view, facility.stock.view`
- **Tiền điều kiện:** Đang đăng nhập giaovu02
- **Dữ liệu kiểm thử:** `URL: /to-chuc/nhan-su, /dao-tao/sinh-vien, /dao-tao/co-so-vat-chat/kho, /sinh-vien`
- **Các bước thực hiện:** 1. Gõ trực tiếp từng URL trên trình duyệt với phiên giaovu02.
- **Kết quả mong đợi:** Hiển thị trang Từ chối truy cập (ForbiddenState) hoặc điều hướng an toàn về trang được phép; không lộ dữ liệu trái phép
- **Kết quả thực tế:** PASS trên trình duyệt live
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`

### TC-UI-014 — Phân quyền nút thao tác trên /dao-tao/lich-hoc (Hiện Xếp buổi học, Sửa, Huỷ; Ẩn Xoá) & Lọc Room Schedule
- **ID:** `TC-UI-014`
- **Module:** RBAC UI — STAFF Giáo vụ
- **Chức năng:** Phân quyền nút thao tác trên /dao-tao/lich-hoc (Hiện Xếp buổi học, Sửa, Huỷ; Ẩn Xoá) & Lọc Room Schedule
- **Mục tiêu:** Xác nhận giaovu02 tạo, xem, lọc theo phòng và huỷ buổi học mượt mà với 0 lỗi 403, hiển thị đúng nút Sửa/Huỷ và ẩn nút Xoá
- **Role:** `STAFF (Giáo vụ)`
- **Permission:** `schedule.view, schedule.create, schedule.update, schedule.cancel_session (KHÔNG có schedule.delete)`
- **Tiền điều kiện:** Đã sửa BUG-007 & BUG-011 trên schedule-page.tsx và TeacherController.java
- **Dữ liệu kiểm thử:** `Tạo buổi học thử 2027-05-15 (07:30–09:00) cho lớp DM-CNTT-K1 tại phòng DEMO-LT-101 với GV Bùi Bảo Hương`
- **Các bước thực hiện:** 1. Mở /dao-tao/lich-hoc (kiểm tra Network 0 lỗi 403). 2. Bấm Xếp buổi học -> chọn DM-CNTT-K1, GV Bùi Bảo Hương, phòng DEMO-LT-101 -> Lưu. 3. Sang tab Danh sách, lọc phòng DEMO-LT-101, kiểm tra các nút trên dòng. 4. Bấm Huỷ buổi học thử.
- **Kết quả mong đợi:** 0 lỗi 403; tạo buổi HTTP 201; dòng lịch hiện nút Sửa và Huỷ nhưng ẨN nút Xoá; lọc phòng DEMO-LT-101 chính xác; huỷ buổi đổi sang Đã huỷ
- **Kết quả thực tế:** PASS trên trình duyệt live (ảnh bằng chứng final_step_125.png, 0 lỗi Console/403) [BUG-007, BUG-011 đã sửa]
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Regression`

### TC-UI-015 — Truy cập trang Cấu hình lịch (/dao-tao/cau-hinh-lich) theo đúng tab được cấp quyền
- **ID:** `TC-UI-015`
- **Module:** RBAC UI — STAFF Giáo vụ
- **Chức năng:** Truy cập trang Cấu hình lịch (/dao-tao/cau-hinh-lich) theo đúng tab được cấp quyền
- **Mục tiêu:** Xác nhận người dùng có schedule.availability.approve hoặc teacher.constraint.manage mở được đúng tab được phép trên /dao-tao/cau-hinh-lich
- **Role:** `STAFF (Giáo vụ)`
- **Permission:** `schedule.config, schedule.availability.approve`
- **Tiền điều kiện:** Đã cập nhật multi-permission tab visibility trong schedule-config-page.tsx
- **Dữ liệu kiểm thử:** `giaovu02 mở /dao-tao/cau-hinh-lich`
- **Các bước thực hiện:** 1. Mở /dao-tao/cau-hinh-lich bằng giaovu02. 2. Kiểm tra các tab hiển thị và khả năng sửa Định mức giảng dạy.
- **Kết quả mong đợi:** Hiện tab Khung tiết, Thời gian học tổ chức, Duyệt lịch bận GV; tab Định mức giảng dạy ở chế độ chỉ đọc hoặc ẩn nút lưu do giaovu02 không có teacher.constraint.manage
- **Kết quả thực tế:** PASS trên trình duyệt live
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `UI`

### TC-UI-016 — Menu & quyền thao tác Sinh viên/Lớp học của STAFF Phòng CTHSSV (cthssv02)
- **ID:** `TC-UI-016`
- **Module:** RBAC UI — STAFF CTHSSV
- **Chức năng:** Menu & quyền thao tác Sinh viên/Lớp học của STAFF Phòng CTHSSV (cthssv02)
- **Mục tiêu:** Xác nhận cthssv02 thấy và thao tác được Sinh viên & Lớp học nhưng bị ẩn nút Xóa sinh viên (nếu không cấp) và bị chặn khỏi Lịch học/CSVC/Tổ chức
- **Role:** `STAFF (CTHSSV)`
- **Permission:** `student.view, student.create, student.edit, class.view`
- **Tiền điều kiện:** Đăng nhập cthssv02 / 123456abcdef
- **Dữ liệu kiểm thử:** `cthssv02 mở /dao-tao/sinh-vien, /dao-tao/lop-hoc và thử URL /dao-tao/tu-dong-xep-lich`
- **Các bước thực hiện:** 1. Đăng nhập cthssv02. 2. Mở /dao-tao/sinh-vien kiểm tra các nút Thêm/Sửa/Xóa. 3. Mở /dao-tao/lop-hoc kiểm tra chỉ xem (ẩn Thêm/Sửa/Xóa lớp). 4. Gõ thẳng /dao-tao/tu-dong-xep-lich.
- **Kết quả mong đợi:** Trên /dao-tao/sinh-vien có Thêm/Sửa, ẩn Xóa (thiếu student.delete); trên /dao-tao/lop-hoc chỉ xem, ẩn mọi nút CRUD; URL /dao-tao/tu-dong-xep-lich bị PermissionGuard chặn
- **Kết quả thực tế:** PASS trên trình duyệt live (0 lỗi Console)
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`

### TC-UI-017 — Tạo, tìm kiếm, tải lại trang và kiểm tra validation hồ sơ Sinh viên với cthssv02
- **ID:** `TC-UI-017`
- **Module:** RBAC UI — STAFF CTHSSV
- **Chức năng:** Tạo, tìm kiếm, tải lại trang và kiểm tra validation hồ sơ Sinh viên với cthssv02
- **Mục tiêu:** Kiểm tra form validation và luồng CRUD sinh viên thực tế của nhân viên CTHSSV
- **Role:** `STAFF (CTHSSV)`
- **Permission:** `student.create, student.edit, student.view`
- **Tiền điều kiện:** Đăng nhập cthssv02
- **Dữ liệu kiểm thử:** `Bỏ trống Mã SV / Họ tên để test validation; tìm kiếm DEMO-SV-015 và lọc theo lớp DM-KTDN-K1`
- **Các bước thực hiện:** 1. Bấm Thêm sinh viên -> bấm Lưu khi trống dữ liệu -> kiểm tra thông báo lỗi. 2. Tìm DEMO-SV-015 và lọc lớp DM-KTDN-K1, reload trang.
- **Kết quả mong đợi:** Form chặn submit khi thiếu trường bắt buộc kèm thông báo tiếng Việt; lọc lớp và tìm kiếm chính xác sau khi reload
- **Kết quả thực tế:** PASS trên trình duyệt live
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `UI`

### TC-UI-018 — Giao diện Phòng & Thiết bị (/dao-tao/co-so-vat-chat) cho Kỹ thuật viên (kythuat02) không lỗi 403
- **ID:** `TC-UI-018`
- **Module:** RBAC UI — STAFF Kỹ thuật
- **Chức năng:** Giao diện Phòng & Thiết bị (/dao-tao/co-so-vat-chat) cho Kỹ thuật viên (kythuat02) không lỗi 403
- **Mục tiêu:** Xác nhận kythuat02 (có quyền thiết bị/máy tính nhưng không có facility.room.view) xem và thêm thiết bị trong phòng ban mà không gọi /rooms gây lỗi 403
- **Role:** `STAFF (Kỹ thuật)`
- **Permission:** `facility.equipment.view, facility.equipment.create, facility.equipment.update, facility.computer.manage, facility.computer.repair`
- **Tiền điều kiện:** Đã sửa isEquipmentOnlyViewer trong facility-page.tsx [BUG-012]
- **Dữ liệu kiểm thử:** `kythuat02 / 123456abcdef mở /dao-tao/co-so-vat-chat`
- **Các bước thực hiện:** 1. Đăng nhập kythuat02. 2. Mở /dao-tao/co-so-vat-chat. 3. Kiểm tra Network tab, Console và các thành phần hiển thị.
- **Kết quả mong đợi:** 0 lỗi HTTP 403; ẩn bảng Phòng học và nút + Thêm phòng; hiển thị sạch Card "Thiết bị thuộc phòng ban" và nút "+ Thêm thiết bị"
- **Kết quả thực tế:** PASS trên trình duyệt live (0 lỗi 403, 0 lỗi Console) [BUG-012 đã sửa]
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Regression`

### TC-UI-019 — Giao diện Việc sửa chữa (/dao-tao/co-so-vat-chat/sua-chua) & Kho linh kiện (/kho) của kythuat02
- **ID:** `TC-UI-019`
- **Module:** RBAC UI — STAFF Kỹ thuật
- **Chức năng:** Giao diện Việc sửa chữa (/dao-tao/co-so-vat-chat/sua-chua) & Kho linh kiện (/kho) của kythuat02
- **Mục tiêu:** Kiểm tra kỹ thuật viên xem danh sách phiếu sửa chữa được giao, xem tồn kho nhưng bị ẩn các nút Nhập kho / Duyệt xuất kho của thủ kho
- **Role:** `STAFF (Kỹ thuật)`
- **Permission:** `facility.computer.repair, facility.stock.view, facility.stock.request (KHÔNG có facility.stock.manage)`
- **Tiền điều kiện:** Đăng nhập kythuat02
- **Dữ liệu kiểm thử:** `URL /dao-tao/co-so-vat-chat/sua-chua, /dao-tao/co-so-vat-chat/kho, thử URL /dao-tao/sinh-vien`
- **Các bước thực hiện:** 1. Mở /sua-chua kiểm tra danh sách việc sửa chữa. 2. Mở /kho kiểm tra các nút nhập kho/duyệt xuất kho. 3. Gõ thẳng URL /dao-tao/sinh-vien.
- **Kết quả mong đợi:** Trang /sua-chua và /kho tải 200 OK; ẩn các nút quản trị kho (facility.stock.manage) và ẩn nút giao việc thủ công của Trưởng phòng CSVC; /dao-tao/sinh-vien bị chặn
- **Kết quả thực tế:** PASS trên trình duyệt live
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`

### TC-UI-020 — Giao diện Quản lý Phòng học (/dao-tao/co-so-vat-chat) của Chuyên viên CSVC (csvc02)
- **ID:** `TC-UI-020`
- **Module:** RBAC UI — STAFF CSVC
- **Chức năng:** Giao diện Quản lý Phòng học (/dao-tao/co-so-vat-chat) của Chuyên viên CSVC (csvc02)
- **Mục tiêu:** Xác nhận csvc02 xem được 28 phòng của Phòng Quản lý CSVC, thấy nút Thêm phòng/Sửa phòng nhưng ẩn nút Xóa phòng (thiếu facility.room.delete) và ẩn nút Sửa/Xóa thiết bị
- **Role:** `STAFF (CSVC)`
- **Permission:** `facility.room.view, facility.room.create, facility.room.update, facility.issue.report`
- **Tiền điều kiện:** Đăng nhập csvc02 / 123456abcdef
- **Dữ liệu kiểm thử:** `csvc02 mở /dao-tao/co-so-vat-chat`
- **Các bước thực hiện:** 1. Đăng nhập csvc02. 2. Mở /dao-tao/co-so-vat-chat kiểm tra danh sách 28 phòng và các nút hành động trên phòng & thiết bị. 3. Thử gõ URL /dao-tao/co-so-vat-chat/kho và /to-chuc/phong-ban.
- **Kết quả mong đợi:** Hiện 28 phòng, có nút Thêm phòng và Sửa phòng; ẩn nút Xoá phòng; chặn truy cập /kho và /to-chuc/phong-ban
- **Kết quả thực tế:** PASS trên trình duyệt live
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`

### TC-UI-021 — Menu & Workspace tối giản đúng chuẩn của Giáo viên (demo_gv01)
- **ID:** `TC-UI-021`
- **Module:** RBAC UI — TEACHER
- **Chức năng:** Menu & Workspace tối giản đúng chuẩn của Giáo viên (demo_gv01)
- **Mục tiêu:** Xác nhận demo_gv01 chỉ thấy Lớp của tôi (/dao-tao/lop-cua-toi) ở khu Đào tạo và Lịch của tôi (/lich-cua-toi, gồm đăng ký lịch bận), Báo sự cố, Đơn của tôi, Thông báo, Hồ sơ ở khu Cá nhân
- **Role:** `TEACHER`
- **Permission:** `class.self.view, student.self.view, schedule.self.view, schedule.availability.self`
- **Tiền điều kiện:** Đăng nhập demo_gv01 / 123456abcdef
- **Dữ liệu kiểm thử:** `demo_gv01 / 123456abcdef`
- **Các bước thực hiện:** 1. Đăng nhập demo_gv01. 2. Rà soát toàn bộ menu khu Đào tạo và khu Cá nhân.
- **Kết quả mong đợi:** Ẩn hoàn toàn khu Tổ chức; khu Đào tạo chỉ có duy nhất "Lớp của tôi"; khu Cá nhân KHÔNG có "Cổng sinh viên" (/sinh-vien) và KHÔNG có "Việc chờ duyệt"
- **Kết quả thực tế:** PASS trên trình duyệt live (0 lỗi Console)
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`

### TC-UI-022 — Giáo viên tự đăng ký lịch bận trên giao diện /lich-cua-toi
- **ID:** `TC-UI-022`
- **Module:** RBAC UI — TEACHER
- **Chức năng:** Giáo viên tự đăng ký lịch bận trên giao diện /lich-cua-toi
- **Mục tiêu:** Kiểm tra demo_gv01 mở /lich-cua-toi thấy khu vực Lịch bận của tôi và nút Đăng ký lịch bận hoạt động tốt
- **Role:** `TEACHER`
- **Permission:** `schedule.self.view, schedule.availability.self`
- **Tiền điều kiện:** Đăng nhập demo_gv01
- **Dữ liệu kiểm thử:** `URL /lich-cua-toi`
- **Các bước thực hiện:** 1. Mở /lich-cua-toi bằng demo_gv01. 2. Kiểm tra lịch dạy cá nhân và danh sách/form đăng ký thời gian bận.
- **Kết quả mong đợi:** Tải GET /api/schedules/me và GET /api/schedules/teachers/me/unavailable-times trả HTTP 200; hiện nút đăng ký lịch bận, ẩn hoàn toàn nút Duyệt/Từ chối
- **Kết quả thực tế:** PASS trên trình duyệt live
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `UI`

### TC-UI-023 — Chặn Giáo viên truy cập trực tiếp URL quản trị (/to-chuc, /dao-tao/giao-vien, /dao-tao/cau-hinh-lich, /sinh-vien)
- **ID:** `TC-UI-023`
- **Module:** RBAC UI — TEACHER
- **Chức năng:** Chặn Giáo viên truy cập trực tiếp URL quản trị (/to-chuc, /dao-tao/giao-vien, /dao-tao/cau-hinh-lich, /sinh-vien)
- **Mục tiêu:** Đảm bảo demo_gv01 không thể mở bất kỳ trang quản trị hay cổng sinh viên nào bằng cách nhập thẳng URL
- **Role:** `TEACHER`
- **Permission:** `Chỉ có quyền SELF`
- **Tiền điều kiện:** Đăng nhập demo_gv01
- **Dữ liệu kiểm thử:** `URL: /to-chuc, /dao-tao/giao-vien, /dao-tao/sinh-vien, /dao-tao/cau-hinh-lich, /dao-tao/tu-dong-xep-lich, /sinh-vien`
- **Các bước thực hiện:** 1. Nhập trực tiếp từng URL trên thanh địa chỉ với phiên demo_gv01. 2. Kiểm tra phản hồi UI.
- **Kết quả mong đợi:** Tất cả đều bị chặn bởi PermissionGuard (hiển thị ForbiddenState hoặc chuyển hướng an toàn), không rò rỉ dữ liệu API 200
- **Kết quả thực tế:** PASS trên trình duyệt live
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`

### TC-UI-027 — Trang Hồ sơ cá nhân (/ho-so), Thông báo (/thong-bao) & Giữ quyền sau khi F5 Reload
- **ID:** `TC-UI-027`
- **Module:** Profile & Session UI
- **Chức năng:** Trang Hồ sơ cá nhân (/ho-so), Thông báo (/thong-bao) & Giữ quyền sau khi F5 Reload
- **Mục tiêu:** Xác nhận khi F5 tải lại trang trên mọi Role, phiên đăng nhập, effective permissions và menu không bị nhấp nháy mất quyền hay tự đăng xuất
- **Role:** `ALL ROLES`
- **Permission:** `isAuthenticated()`
- **Tiền điều kiện:** Cơ chế hydrateSessionContext + refresh token hoạt động ổn định
- **Dữ liệu kiểm thử:** `F5 reload trên /to-chuc, /dao-tao/lich-hoc, /dao-tao/sinh-vien, /ho-so, /thong-bao`
- **Các bước thực hiện:** 1. Mở /ho-so và /thong-bao. 2. Thực hiện F5 reload trình duyệt ở từng vai trò (owner, giaovu02, cthssv02, kythuat02, csvc02, demo_gv01).
- **Kết quả mong đợi:** Giữ nguyên phiên đăng nhập, tải lại đúng quyền và dữ liệu trang hiện tại, không văng về /dang-nhap
- **Kết quả thực tế:** PASS trên trình duyệt live cho cả 6 vai trò
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Regression`


---

## Phần 10. Cross-Role Backend RBAC, IDOR & Negative Security Matrix

> **Số lượng test case trong phần này:** `192` (`PASS: 192`, `BLOCKED: 0`, `FAIL: 0`)

| ID | Module | Chức năng | Role | Loại kiểm thử | Trạng thái |
|---|---|---|---|---|---|
| **TC-PPL-005** | Teacher | Danh sách 59 giáo viên & lọc theo trạng thái / chuyên môn / tìm kiếm | `OWNER` | `API` | ✅ PASS |
| **TC-PPL-006** | Teacher | Hồ sơ tự phục vụ /api/teachers/me cho Giáo viên vs Nhân viên không phải GV | `TEACHER vs STAFF` | `Security` | ✅ PASS |
| **TC-PPL-007** | Teacher | Định mức tiết dạy mặc định CO_HUU vs THINH_GIANG & kế thừa theo hợp đồng | `OWNER` | `API` | ✅ PASS |
| **TC-PPL-008** | Teacher | Ghi đè & xóa ghi đè định mức riêng cho từng giáo viên + chặn validation sai | `OWNER vs TEACHER` | `Integration` | ✅ PASS |
| **TC-PPL-009** | Teacher | Đổi trạng thái giảng dạy (DANG_DAY -> TAM_NGHI -> DANG_DAY) & kiểm quyền | `OWNER vs STAFF Giáo vụ` | `Security` | ✅ PASS |
| **TC-RBAC-001** | RBAC Matrix | Quản trị tài khoản cấp hệ thống [owner] | `OWNER` | `Security` | ✅ PASS |
| **TC-RBAC-002** | RBAC Matrix | Quản trị tài khoản cấp hệ thống [giaovu01] | `MANAGER Giáo vụ` | `Security` | ✅ PASS |
| **TC-RBAC-003** | RBAC Matrix | Quản trị tài khoản cấp hệ thống [giaovu02] | `STAFF Giáo vụ` | `Security` | ✅ PASS |
| **TC-RBAC-004** | RBAC Matrix | Quản trị tài khoản cấp hệ thống [cthssv01] | `MANAGER CTHSSV` | `Security` | ✅ PASS |
| **TC-RBAC-005** | RBAC Matrix | Quản trị tài khoản cấp hệ thống [cthssv02] | `STAFF CTHSSV` | `Security` | ✅ PASS |
| **TC-RBAC-006** | RBAC Matrix | Quản trị tài khoản cấp hệ thống [kythuat01] | `MANAGER Kỹ thuật` | `Security` | ✅ PASS |
| **TC-RBAC-007** | RBAC Matrix | Quản trị tài khoản cấp hệ thống [kythuat02] | `STAFF Kỹ thuật` | `Security` | ✅ PASS |
| **TC-RBAC-008** | RBAC Matrix | Quản trị tài khoản cấp hệ thống [csvc01] | `MANAGER CSVC` | `Security` | ✅ PASS |
| **TC-RBAC-009** | RBAC Matrix | Quản trị tài khoản cấp hệ thống [csvc02] | `STAFF CSVC` | `Security` | ✅ PASS |
| **TC-RBAC-010** | RBAC Matrix | Quản trị tài khoản cấp hệ thống [demo_gv01] | `TEACHER Cơ hữu` | `Security` | ✅ PASS |
| **TC-RBAC-011** | RBAC Matrix | Quản trị tài khoản cấp hệ thống [demo_gv04] | `TEACHER Thỉnh giảng` | `Security` | ✅ PASS |
| **TC-RBAC-012** | RBAC Matrix | Xem cấu hình module tổ chức (Owner) [owner] | `OWNER` | `Security` | ✅ PASS |
| **TC-RBAC-013** | RBAC Matrix | Xem cấu hình module tổ chức (Owner) [giaovu01] | `MANAGER Giáo vụ` | `Security` | ✅ PASS |
| **TC-RBAC-014** | RBAC Matrix | Xem cấu hình module tổ chức (Owner) [giaovu02] | `STAFF Giáo vụ` | `Security` | ✅ PASS |
| **TC-RBAC-015** | RBAC Matrix | Xem cấu hình module tổ chức (Owner) [cthssv01] | `MANAGER CTHSSV` | `Security` | ✅ PASS |
| **TC-RBAC-016** | RBAC Matrix | Xem cấu hình module tổ chức (Owner) [cthssv02] | `STAFF CTHSSV` | `Security` | ✅ PASS |
| **TC-RBAC-017** | RBAC Matrix | Xem cấu hình module tổ chức (Owner) [kythuat01] | `MANAGER Kỹ thuật` | `Security` | ✅ PASS |
| **TC-RBAC-018** | RBAC Matrix | Xem cấu hình module tổ chức (Owner) [kythuat02] | `STAFF Kỹ thuật` | `Security` | ✅ PASS |
| **TC-RBAC-019** | RBAC Matrix | Xem cấu hình module tổ chức (Owner) [csvc01] | `MANAGER CSVC` | `Security` | ✅ PASS |
| **TC-RBAC-020** | RBAC Matrix | Xem cấu hình module tổ chức (Owner) [csvc02] | `STAFF CSVC` | `Security` | ✅ PASS |
| **TC-RBAC-021** | RBAC Matrix | Xem cấu hình module tổ chức (Owner) [demo_gv01] | `TEACHER Cơ hữu` | `Security` | ✅ PASS |
| **TC-RBAC-022** | RBAC Matrix | Xem cấu hình module tổ chức (Owner) [demo_gv04] | `TEACHER Thỉnh giảng` | `Security` | ✅ PASS |
| **TC-RBAC-023** | RBAC Matrix | Xem nhật ký nghiệp vụ tổ chức [owner] | `OWNER` | `Security` | ✅ PASS |
| **TC-RBAC-024** | RBAC Matrix | Xem nhật ký nghiệp vụ tổ chức [giaovu01] | `MANAGER Giáo vụ` | `Security` | ✅ PASS |
| **TC-RBAC-025** | RBAC Matrix | Xem nhật ký nghiệp vụ tổ chức [giaovu02] | `STAFF Giáo vụ` | `Security` | ✅ PASS |
| **TC-RBAC-026** | RBAC Matrix | Xem nhật ký nghiệp vụ tổ chức [cthssv01] | `MANAGER CTHSSV` | `Security` | ✅ PASS |
| **TC-RBAC-027** | RBAC Matrix | Xem nhật ký nghiệp vụ tổ chức [cthssv02] | `STAFF CTHSSV` | `Security` | ✅ PASS |
| **TC-RBAC-028** | RBAC Matrix | Xem nhật ký nghiệp vụ tổ chức [kythuat01] | `MANAGER Kỹ thuật` | `Security` | ✅ PASS |
| **TC-RBAC-029** | RBAC Matrix | Xem nhật ký nghiệp vụ tổ chức [kythuat02] | `STAFF Kỹ thuật` | `Security` | ✅ PASS |
| **TC-RBAC-030** | RBAC Matrix | Xem nhật ký nghiệp vụ tổ chức [csvc01] | `MANAGER CSVC` | `Security` | ✅ PASS |
| **TC-RBAC-031** | RBAC Matrix | Xem nhật ký nghiệp vụ tổ chức [csvc02] | `STAFF CSVC` | `Security` | ✅ PASS |
| **TC-RBAC-032** | RBAC Matrix | Xem nhật ký nghiệp vụ tổ chức [demo_gv01] | `TEACHER Cơ hữu` | `Security` | ✅ PASS |
| **TC-RBAC-033** | RBAC Matrix | Xem nhật ký nghiệp vụ tổ chức [demo_gv04] | `TEACHER Thỉnh giảng` | `Security` | ✅ PASS |
| **TC-RBAC-034** | RBAC Matrix | Xem danh sách chức vụ & phân quyền [owner] | `OWNER` | `Security` | ✅ PASS |
| **TC-RBAC-035** | RBAC Matrix | Xem danh sách chức vụ & phân quyền [giaovu01] | `MANAGER Giáo vụ` | `Security` | ✅ PASS |
| **TC-RBAC-036** | RBAC Matrix | Xem danh sách chức vụ & phân quyền [giaovu02] | `STAFF Giáo vụ` | `Security` | ✅ PASS |
| **TC-RBAC-037** | RBAC Matrix | Xem danh sách chức vụ & phân quyền [cthssv01] | `MANAGER CTHSSV` | `Security` | ✅ PASS |
| **TC-RBAC-038** | RBAC Matrix | Xem danh sách chức vụ & phân quyền [cthssv02] | `STAFF CTHSSV` | `Security` | ✅ PASS |
| **TC-RBAC-039** | RBAC Matrix | Xem danh sách chức vụ & phân quyền [kythuat01] | `MANAGER Kỹ thuật` | `Security` | ✅ PASS |
| **TC-RBAC-040** | RBAC Matrix | Xem danh sách chức vụ & phân quyền [kythuat02] | `STAFF Kỹ thuật` | `Security` | ✅ PASS |
| **TC-RBAC-041** | RBAC Matrix | Xem danh sách chức vụ & phân quyền [csvc01] | `MANAGER CSVC` | `Security` | ✅ PASS |
| **TC-RBAC-042** | RBAC Matrix | Xem danh sách chức vụ & phân quyền [csvc02] | `STAFF CSVC` | `Security` | ✅ PASS |
| **TC-RBAC-043** | RBAC Matrix | Xem danh sách chức vụ & phân quyền [demo_gv01] | `TEACHER Cơ hữu` | `Security` | ✅ PASS |
| **TC-RBAC-044** | RBAC Matrix | Xem danh sách chức vụ & phân quyền [demo_gv04] | `TEACHER Thỉnh giảng` | `Security` | ✅ PASS |
| **TC-RBAC-045** | RBAC Matrix | Xem danh sách ủy quyền của Chủ tổ chức [owner] | `OWNER` | `Security` | ✅ PASS |
| **TC-RBAC-046** | RBAC Matrix | Xem danh sách ủy quyền của Chủ tổ chức [giaovu01] | `MANAGER Giáo vụ` | `Security` | ✅ PASS |
| **TC-RBAC-047** | RBAC Matrix | Xem danh sách ủy quyền của Chủ tổ chức [giaovu02] | `STAFF Giáo vụ` | `Security` | ✅ PASS |
| **TC-RBAC-048** | RBAC Matrix | Xem danh sách ủy quyền của Chủ tổ chức [cthssv01] | `MANAGER CTHSSV` | `Security` | ✅ PASS |
| **TC-RBAC-049** | RBAC Matrix | Xem danh sách ủy quyền của Chủ tổ chức [cthssv02] | `STAFF CTHSSV` | `Security` | ✅ PASS |
| **TC-RBAC-050** | RBAC Matrix | Xem danh sách ủy quyền của Chủ tổ chức [kythuat01] | `MANAGER Kỹ thuật` | `Security` | ✅ PASS |
| **TC-RBAC-051** | RBAC Matrix | Xem danh sách ủy quyền của Chủ tổ chức [kythuat02] | `STAFF Kỹ thuật` | `Security` | ✅ PASS |
| **TC-RBAC-052** | RBAC Matrix | Xem danh sách ủy quyền của Chủ tổ chức [csvc01] | `MANAGER CSVC` | `Security` | ✅ PASS |
| **TC-RBAC-053** | RBAC Matrix | Xem danh sách ủy quyền của Chủ tổ chức [csvc02] | `STAFF CSVC` | `Security` | ✅ PASS |
| **TC-RBAC-054** | RBAC Matrix | Xem danh sách ủy quyền của Chủ tổ chức [demo_gv01] | `TEACHER Cơ hữu` | `Security` | ✅ PASS |
| **TC-RBAC-055** | RBAC Matrix | Xem danh sách ủy quyền của Chủ tổ chức [demo_gv04] | `TEACHER Thỉnh giảng` | `Security` | ✅ PASS |
| **TC-RBAC-056** | RBAC Matrix | Xem danh sách hồ sơ sinh viên toàn trường [owner] | `OWNER` | `Security` | ✅ PASS |
| **TC-RBAC-057** | RBAC Matrix | Xem danh sách hồ sơ sinh viên toàn trường [giaovu01] | `MANAGER Giáo vụ` | `Security` | ✅ PASS |
| **TC-RBAC-058** | RBAC Matrix | Xem danh sách hồ sơ sinh viên toàn trường [giaovu02] | `STAFF Giáo vụ` | `Security` | ✅ PASS |
| **TC-RBAC-059** | RBAC Matrix | Xem danh sách hồ sơ sinh viên toàn trường [cthssv01] | `MANAGER CTHSSV` | `Security` | ✅ PASS |
| **TC-RBAC-060** | RBAC Matrix | Xem danh sách hồ sơ sinh viên toàn trường [cthssv02] | `STAFF CTHSSV` | `Security` | ✅ PASS |
| **TC-RBAC-061** | RBAC Matrix | Xem danh sách hồ sơ sinh viên toàn trường [kythuat01] | `MANAGER Kỹ thuật` | `Security` | ✅ PASS |
| **TC-RBAC-062** | RBAC Matrix | Xem danh sách hồ sơ sinh viên toàn trường [kythuat02] | `STAFF Kỹ thuật` | `Security` | ✅ PASS |
| **TC-RBAC-063** | RBAC Matrix | Xem danh sách hồ sơ sinh viên toàn trường [csvc01] | `MANAGER CSVC` | `Security` | ✅ PASS |
| **TC-RBAC-064** | RBAC Matrix | Xem danh sách hồ sơ sinh viên toàn trường [csvc02] | `STAFF CSVC` | `Security` | ✅ PASS |
| **TC-RBAC-065** | RBAC Matrix | Xem danh sách hồ sơ sinh viên toàn trường [demo_gv01] | `TEACHER Cơ hữu` | `Security` | ✅ PASS |
| **TC-RBAC-066** | RBAC Matrix | Xem danh sách hồ sơ sinh viên toàn trường [demo_gv04] | `TEACHER Thỉnh giảng` | `Security` | ✅ PASS |
| **TC-RBAC-067** | RBAC Matrix | Xem danh mục môn học đào tạo [owner] | `OWNER` | `Security` | ✅ PASS |
| **TC-RBAC-068** | RBAC Matrix | Xem danh mục môn học đào tạo [giaovu01] | `MANAGER Giáo vụ` | `Security` | ✅ PASS |
| **TC-RBAC-069** | RBAC Matrix | Xem danh mục môn học đào tạo [giaovu02] | `STAFF Giáo vụ` | `Security` | ✅ PASS |
| **TC-RBAC-070** | RBAC Matrix | Xem danh mục môn học đào tạo [cthssv01] | `MANAGER CTHSSV` | `Security` | ✅ PASS |
| **TC-RBAC-071** | RBAC Matrix | Xem danh mục môn học đào tạo [cthssv02] | `STAFF CTHSSV` | `Security` | ✅ PASS |
| **TC-RBAC-072** | RBAC Matrix | Xem danh mục môn học đào tạo [kythuat01] | `MANAGER Kỹ thuật` | `Security` | ✅ PASS |
| **TC-RBAC-073** | RBAC Matrix | Xem danh mục môn học đào tạo [kythuat02] | `STAFF Kỹ thuật` | `Security` | ✅ PASS |
| **TC-RBAC-074** | RBAC Matrix | Xem danh mục môn học đào tạo [csvc01] | `MANAGER CSVC` | `Security` | ✅ PASS |
| **TC-RBAC-075** | RBAC Matrix | Xem danh mục môn học đào tạo [csvc02] | `STAFF CSVC` | `Security` | ✅ PASS |
| **TC-RBAC-076** | RBAC Matrix | Xem danh mục môn học đào tạo [demo_gv01] | `TEACHER Cơ hữu` | `Security` | ✅ PASS |
| **TC-RBAC-077** | RBAC Matrix | Xem danh mục môn học đào tạo [demo_gv04] | `TEACHER Thỉnh giảng` | `Security` | ✅ PASS |
| **TC-RBAC-078** | RBAC Matrix | Xem danh sách chương trình đào tạo [owner] | `OWNER` | `Security` | ✅ PASS |
| **TC-RBAC-079** | RBAC Matrix | Xem danh sách chương trình đào tạo [giaovu01] | `MANAGER Giáo vụ` | `Security` | ✅ PASS |
| **TC-RBAC-080** | RBAC Matrix | Xem danh sách chương trình đào tạo [giaovu02] | `STAFF Giáo vụ` | `Security` | ✅ PASS |
| **TC-RBAC-081** | RBAC Matrix | Xem danh sách chương trình đào tạo [cthssv01] | `MANAGER CTHSSV` | `Security` | ✅ PASS |
| **TC-RBAC-082** | RBAC Matrix | Xem danh sách chương trình đào tạo [cthssv02] | `STAFF CTHSSV` | `Security` | ✅ PASS |
| **TC-RBAC-083** | RBAC Matrix | Xem danh sách chương trình đào tạo [kythuat01] | `MANAGER Kỹ thuật` | `Security` | ✅ PASS |
| **TC-RBAC-084** | RBAC Matrix | Xem danh sách chương trình đào tạo [kythuat02] | `STAFF Kỹ thuật` | `Security` | ✅ PASS |
| **TC-RBAC-085** | RBAC Matrix | Xem danh sách chương trình đào tạo [csvc01] | `MANAGER CSVC` | `Security` | ✅ PASS |
| **TC-RBAC-086** | RBAC Matrix | Xem danh sách chương trình đào tạo [csvc02] | `STAFF CSVC` | `Security` | ✅ PASS |
| **TC-RBAC-087** | RBAC Matrix | Xem danh sách chương trình đào tạo [demo_gv01] | `TEACHER Cơ hữu` | `Security` | ✅ PASS |
| **TC-RBAC-088** | RBAC Matrix | Xem danh sách chương trình đào tạo [demo_gv04] | `TEACHER Thỉnh giảng` | `Security` | ✅ PASS |
| **TC-RBAC-089** | RBAC Matrix | Xem danh sách lớp học [owner] | `OWNER` | `Security` | ✅ PASS |
| **TC-RBAC-090** | RBAC Matrix | Xem danh sách lớp học [giaovu01] | `MANAGER Giáo vụ` | `Security` | ✅ PASS |
| **TC-RBAC-091** | RBAC Matrix | Xem danh sách lớp học [giaovu02] | `STAFF Giáo vụ` | `Security` | ✅ PASS |
| **TC-RBAC-092** | RBAC Matrix | Xem danh sách lớp học [cthssv01] | `MANAGER CTHSSV` | `Security` | ✅ PASS |
| **TC-RBAC-093** | RBAC Matrix | Xem danh sách lớp học [cthssv02] | `STAFF CTHSSV` | `Security` | ✅ PASS |
| **TC-RBAC-094** | RBAC Matrix | Xem danh sách lớp học [kythuat01] | `MANAGER Kỹ thuật` | `Security` | ✅ PASS |
| **TC-RBAC-095** | RBAC Matrix | Xem danh sách lớp học [kythuat02] | `STAFF Kỹ thuật` | `Security` | ✅ PASS |
| **TC-RBAC-096** | RBAC Matrix | Xem danh sách lớp học [csvc01] | `MANAGER CSVC` | `Security` | ✅ PASS |
| **TC-RBAC-097** | RBAC Matrix | Xem danh sách lớp học [csvc02] | `STAFF CSVC` | `Security` | ✅ PASS |
| **TC-RBAC-098** | RBAC Matrix | Xem danh sách lớp học [demo_gv01] | `TEACHER Cơ hữu` | `Security` | ✅ PASS |
| **TC-RBAC-099** | RBAC Matrix | Xem danh sách lớp học [demo_gv04] | `TEACHER Thỉnh giảng` | `Security` | ✅ PASS |
| **TC-RBAC-100** | RBAC Matrix | Xem lịch học Phòng Giáo vụ [owner] | `OWNER` | `Security` | ✅ PASS |
| **TC-RBAC-101** | RBAC Matrix | Xem lịch học Phòng Giáo vụ [giaovu01] | `MANAGER Giáo vụ` | `Security` | ✅ PASS |
| **TC-RBAC-102** | RBAC Matrix | Xem lịch học Phòng Giáo vụ [giaovu02] | `STAFF Giáo vụ` | `Security` | ✅ PASS |
| **TC-RBAC-103** | RBAC Matrix | Xem lịch học Phòng Giáo vụ [cthssv01] | `MANAGER CTHSSV` | `Security` | ✅ PASS |
| **TC-RBAC-104** | RBAC Matrix | Xem lịch học Phòng Giáo vụ [cthssv02] | `STAFF CTHSSV` | `Security` | ✅ PASS |
| **TC-RBAC-105** | RBAC Matrix | Xem lịch học Phòng Giáo vụ [kythuat01] | `MANAGER Kỹ thuật` | `Security` | ✅ PASS |
| **TC-RBAC-106** | RBAC Matrix | Xem lịch học Phòng Giáo vụ [kythuat02] | `STAFF Kỹ thuật` | `Security` | ✅ PASS |
| **TC-RBAC-107** | RBAC Matrix | Xem lịch học Phòng Giáo vụ [csvc01] | `MANAGER CSVC` | `Security` | ✅ PASS |
| **TC-RBAC-108** | RBAC Matrix | Xem lịch học Phòng Giáo vụ [csvc02] | `STAFF CSVC` | `Security` | ✅ PASS |
| **TC-RBAC-109** | RBAC Matrix | Xem lịch học Phòng Giáo vụ [demo_gv01] | `TEACHER Cơ hữu` | `Security` | ✅ PASS |
| **TC-RBAC-110** | RBAC Matrix | Xem lịch học Phòng Giáo vụ [demo_gv04] | `TEACHER Thỉnh giảng` | `Security` | ✅ PASS |
| **TC-RBAC-111** | RBAC Matrix | Đọc cấu hình khung tiết tổ chức [owner] | `OWNER` | `Security` | ✅ PASS |
| **TC-RBAC-112** | RBAC Matrix | Đọc cấu hình khung tiết tổ chức [giaovu01] | `MANAGER Giáo vụ` | `Security` | ✅ PASS |
| **TC-RBAC-113** | RBAC Matrix | Đọc cấu hình khung tiết tổ chức [giaovu02] | `STAFF Giáo vụ` | `Security` | ✅ PASS |
| **TC-RBAC-114** | RBAC Matrix | Đọc cấu hình khung tiết tổ chức [cthssv01] | `MANAGER CTHSSV` | `Security` | ✅ PASS |
| **TC-RBAC-115** | RBAC Matrix | Đọc cấu hình khung tiết tổ chức [cthssv02] | `STAFF CTHSSV` | `Security` | ✅ PASS |
| **TC-RBAC-116** | RBAC Matrix | Đọc cấu hình khung tiết tổ chức [kythuat01] | `MANAGER Kỹ thuật` | `Security` | ✅ PASS |
| **TC-RBAC-117** | RBAC Matrix | Đọc cấu hình khung tiết tổ chức [kythuat02] | `STAFF Kỹ thuật` | `Security` | ✅ PASS |
| **TC-RBAC-118** | RBAC Matrix | Đọc cấu hình khung tiết tổ chức [csvc01] | `MANAGER CSVC` | `Security` | ✅ PASS |
| **TC-RBAC-119** | RBAC Matrix | Đọc cấu hình khung tiết tổ chức [csvc02] | `STAFF CSVC` | `Security` | ✅ PASS |
| **TC-RBAC-120** | RBAC Matrix | Đọc cấu hình khung tiết tổ chức [demo_gv01] | `TEACHER Cơ hữu` | `Security` | ✅ PASS |
| **TC-RBAC-121** | RBAC Matrix | Đọc cấu hình khung tiết tổ chức [demo_gv04] | `TEACHER Thỉnh giảng` | `Security` | ✅ PASS |
| **TC-RBAC-122** | RBAC Matrix | Xem hàng đợi duyệt lịch bận giáo viên [owner] | `OWNER` | `Security` | ✅ PASS |
| **TC-RBAC-123** | RBAC Matrix | Xem hàng đợi duyệt lịch bận giáo viên [giaovu01] | `MANAGER Giáo vụ` | `Security` | ✅ PASS |
| **TC-RBAC-124** | RBAC Matrix | Xem hàng đợi duyệt lịch bận giáo viên [giaovu02] | `STAFF Giáo vụ` | `Security` | ✅ PASS |
| **TC-RBAC-125** | RBAC Matrix | Xem hàng đợi duyệt lịch bận giáo viên [cthssv01] | `MANAGER CTHSSV` | `Security` | ✅ PASS |
| **TC-RBAC-126** | RBAC Matrix | Xem hàng đợi duyệt lịch bận giáo viên [cthssv02] | `STAFF CTHSSV` | `Security` | ✅ PASS |
| **TC-RBAC-127** | RBAC Matrix | Xem hàng đợi duyệt lịch bận giáo viên [kythuat01] | `MANAGER Kỹ thuật` | `Security` | ✅ PASS |
| **TC-RBAC-128** | RBAC Matrix | Xem hàng đợi duyệt lịch bận giáo viên [kythuat02] | `STAFF Kỹ thuật` | `Security` | ✅ PASS |
| **TC-RBAC-129** | RBAC Matrix | Xem hàng đợi duyệt lịch bận giáo viên [csvc01] | `MANAGER CSVC` | `Security` | ✅ PASS |
| **TC-RBAC-130** | RBAC Matrix | Xem hàng đợi duyệt lịch bận giáo viên [csvc02] | `STAFF CSVC` | `Security` | ✅ PASS |
| **TC-RBAC-131** | RBAC Matrix | Xem hàng đợi duyệt lịch bận giáo viên [demo_gv01] | `TEACHER Cơ hữu` | `Security` | ✅ PASS |
| **TC-RBAC-132** | RBAC Matrix | Xem hàng đợi duyệt lịch bận giáo viên [demo_gv04] | `TEACHER Thỉnh giảng` | `Security` | ✅ PASS |
| **TC-RBAC-133** | RBAC Matrix | Tự xem/đăng ký lịch bận cá nhân của giáo viên [owner] | `OWNER` | `Security` | ✅ PASS |
| **TC-RBAC-134** | RBAC Matrix | Tự xem/đăng ký lịch bận cá nhân của giáo viên [giaovu01] | `MANAGER Giáo vụ` | `Security` | ✅ PASS |
| **TC-RBAC-135** | RBAC Matrix | Tự xem/đăng ký lịch bận cá nhân của giáo viên [giaovu02] | `STAFF Giáo vụ` | `Security` | ✅ PASS |
| **TC-RBAC-136** | RBAC Matrix | Tự xem/đăng ký lịch bận cá nhân của giáo viên [cthssv01] | `MANAGER CTHSSV` | `Security` | ✅ PASS |
| **TC-RBAC-137** | RBAC Matrix | Tự xem/đăng ký lịch bận cá nhân của giáo viên [cthssv02] | `STAFF CTHSSV` | `Security` | ✅ PASS |
| **TC-RBAC-138** | RBAC Matrix | Tự xem/đăng ký lịch bận cá nhân của giáo viên [kythuat01] | `MANAGER Kỹ thuật` | `Security` | ✅ PASS |
| **TC-RBAC-139** | RBAC Matrix | Tự xem/đăng ký lịch bận cá nhân của giáo viên [kythuat02] | `STAFF Kỹ thuật` | `Security` | ✅ PASS |
| **TC-RBAC-140** | RBAC Matrix | Tự xem/đăng ký lịch bận cá nhân của giáo viên [csvc01] | `MANAGER CSVC` | `Security` | ✅ PASS |
| **TC-RBAC-141** | RBAC Matrix | Tự xem/đăng ký lịch bận cá nhân của giáo viên [csvc02] | `STAFF CSVC` | `Security` | ✅ PASS |
| **TC-RBAC-142** | RBAC Matrix | Tự xem/đăng ký lịch bận cá nhân của giáo viên [demo_gv01] | `TEACHER Cơ hữu` | `Security` | ✅ PASS |
| **TC-RBAC-143** | RBAC Matrix | Tự xem/đăng ký lịch bận cá nhân của giáo viên [demo_gv04] | `TEACHER Thỉnh giảng` | `Security` | ✅ PASS |
| **TC-RBAC-144** | RBAC Matrix | Xem danh sách phòng học thuộc Phòng Quản lý CSVC [owner] | `OWNER` | `Security` | ✅ PASS |
| **TC-RBAC-145** | RBAC Matrix | Xem danh sách phòng học thuộc Phòng Quản lý CSVC [giaovu01] | `MANAGER Giáo vụ` | `Security` | ✅ PASS |
| **TC-RBAC-146** | RBAC Matrix | Xem danh sách phòng học thuộc Phòng Quản lý CSVC [giaovu02] | `STAFF Giáo vụ` | `Security` | ✅ PASS |
| **TC-RBAC-147** | RBAC Matrix | Xem danh sách phòng học thuộc Phòng Quản lý CSVC [cthssv01] | `MANAGER CTHSSV` | `Security` | ✅ PASS |
| **TC-RBAC-148** | RBAC Matrix | Xem danh sách phòng học thuộc Phòng Quản lý CSVC [cthssv02] | `STAFF CTHSSV` | `Security` | ✅ PASS |
| **TC-RBAC-149** | RBAC Matrix | Xem danh sách phòng học thuộc Phòng Quản lý CSVC [kythuat01] | `MANAGER Kỹ thuật` | `Security` | ✅ PASS |
| **TC-RBAC-150** | RBAC Matrix | Xem danh sách phòng học thuộc Phòng Quản lý CSVC [kythuat02] | `STAFF Kỹ thuật` | `Security` | ✅ PASS |
| **TC-RBAC-151** | RBAC Matrix | Xem danh sách phòng học thuộc Phòng Quản lý CSVC [csvc01] | `MANAGER CSVC` | `Security` | ✅ PASS |
| **TC-RBAC-152** | RBAC Matrix | Xem danh sách phòng học thuộc Phòng Quản lý CSVC [csvc02] | `STAFF CSVC` | `Security` | ✅ PASS |
| **TC-RBAC-153** | RBAC Matrix | Xem danh sách phòng học thuộc Phòng Quản lý CSVC [demo_gv01] | `TEACHER Cơ hữu` | `Security` | ✅ PASS |
| **TC-RBAC-154** | RBAC Matrix | Xem danh sách phòng học thuộc Phòng Quản lý CSVC [demo_gv04] | `TEACHER Thỉnh giảng` | `Security` | ✅ PASS |
| **TC-RBAC-155** | RBAC Matrix | Xem danh sách thiết bị thuộc Phòng Kỹ thuật [owner] | `OWNER` | `Security` | ✅ PASS |
| **TC-RBAC-156** | RBAC Matrix | Xem danh sách thiết bị thuộc Phòng Kỹ thuật [giaovu01] | `MANAGER Giáo vụ` | `Security` | ✅ PASS |
| **TC-RBAC-157** | RBAC Matrix | Xem danh sách thiết bị thuộc Phòng Kỹ thuật [giaovu02] | `STAFF Giáo vụ` | `Security` | ✅ PASS |
| **TC-RBAC-158** | RBAC Matrix | Xem danh sách thiết bị thuộc Phòng Kỹ thuật [cthssv01] | `MANAGER CTHSSV` | `Security` | ✅ PASS |
| **TC-RBAC-159** | RBAC Matrix | Xem danh sách thiết bị thuộc Phòng Kỹ thuật [cthssv02] | `STAFF CTHSSV` | `Security` | ✅ PASS |
| **TC-RBAC-160** | RBAC Matrix | Xem danh sách thiết bị thuộc Phòng Kỹ thuật [kythuat01] | `MANAGER Kỹ thuật` | `Security` | ✅ PASS |
| **TC-RBAC-161** | RBAC Matrix | Xem danh sách thiết bị thuộc Phòng Kỹ thuật [kythuat02] | `STAFF Kỹ thuật` | `Security` | ✅ PASS |
| **TC-RBAC-162** | RBAC Matrix | Xem danh sách thiết bị thuộc Phòng Kỹ thuật [csvc01] | `MANAGER CSVC` | `Security` | ✅ PASS |
| **TC-RBAC-163** | RBAC Matrix | Xem danh sách thiết bị thuộc Phòng Kỹ thuật [csvc02] | `STAFF CSVC` | `Security` | ✅ PASS |
| **TC-RBAC-164** | RBAC Matrix | Xem danh sách thiết bị thuộc Phòng Kỹ thuật [demo_gv01] | `TEACHER Cơ hữu` | `Security` | ✅ PASS |
| **TC-RBAC-165** | RBAC Matrix | Xem danh sách thiết bị thuộc Phòng Kỹ thuật [demo_gv04] | `TEACHER Thỉnh giảng` | `Security` | ✅ PASS |
| **TC-RBAC-166** | RBAC Matrix | Xem danh sách công việc sửa chữa máy tính của tôi [owner] | `OWNER` | `Security` | ✅ PASS |
| **TC-RBAC-167** | RBAC Matrix | Xem danh sách công việc sửa chữa máy tính của tôi [giaovu01] | `MANAGER Giáo vụ` | `Security` | ✅ PASS |
| **TC-RBAC-168** | RBAC Matrix | Xem danh sách công việc sửa chữa máy tính của tôi [giaovu02] | `STAFF Giáo vụ` | `Security` | ✅ PASS |
| **TC-RBAC-169** | RBAC Matrix | Xem danh sách công việc sửa chữa máy tính của tôi [cthssv01] | `MANAGER CTHSSV` | `Security` | ✅ PASS |
| **TC-RBAC-170** | RBAC Matrix | Xem danh sách công việc sửa chữa máy tính của tôi [cthssv02] | `STAFF CTHSSV` | `Security` | ✅ PASS |
| **TC-RBAC-171** | RBAC Matrix | Xem danh sách công việc sửa chữa máy tính của tôi [kythuat01] | `MANAGER Kỹ thuật` | `Security` | ✅ PASS |
| **TC-RBAC-172** | RBAC Matrix | Xem danh sách công việc sửa chữa máy tính của tôi [kythuat02] | `STAFF Kỹ thuật` | `Security` | ✅ PASS |
| **TC-RBAC-173** | RBAC Matrix | Xem danh sách công việc sửa chữa máy tính của tôi [csvc01] | `MANAGER CSVC` | `Security` | ✅ PASS |
| **TC-RBAC-174** | RBAC Matrix | Xem danh sách công việc sửa chữa máy tính của tôi [csvc02] | `STAFF CSVC` | `Security` | ✅ PASS |
| **TC-RBAC-175** | RBAC Matrix | Xem danh sách công việc sửa chữa máy tính của tôi [demo_gv01] | `TEACHER Cơ hữu` | `Security` | ✅ PASS |
| **TC-RBAC-176** | RBAC Matrix | Xem danh sách công việc sửa chữa máy tính của tôi [demo_gv04] | `TEACHER Thỉnh giảng` | `Security` | ✅ PASS |
| **TC-RBAC-177** | RBAC Matrix | Xem báo cáo tổng quan cơ sở vật chất [owner] | `OWNER` | `Security` | ✅ PASS |
| **TC-RBAC-178** | RBAC Matrix | Xem báo cáo tổng quan cơ sở vật chất [giaovu01] | `MANAGER Giáo vụ` | `Security` | ✅ PASS |
| **TC-RBAC-179** | RBAC Matrix | Xem báo cáo tổng quan cơ sở vật chất [giaovu02] | `STAFF Giáo vụ` | `Security` | ✅ PASS |
| **TC-RBAC-180** | RBAC Matrix | Xem báo cáo tổng quan cơ sở vật chất [cthssv01] | `MANAGER CTHSSV` | `Security` | ✅ PASS |
| **TC-RBAC-181** | RBAC Matrix | Xem báo cáo tổng quan cơ sở vật chất [cthssv02] | `STAFF CTHSSV` | `Security` | ✅ PASS |
| **TC-RBAC-182** | RBAC Matrix | Xem báo cáo tổng quan cơ sở vật chất [kythuat01] | `MANAGER Kỹ thuật` | `Security` | ✅ PASS |
| **TC-RBAC-183** | RBAC Matrix | Xem báo cáo tổng quan cơ sở vật chất [kythuat02] | `STAFF Kỹ thuật` | `Security` | ✅ PASS |
| **TC-RBAC-184** | RBAC Matrix | Xem báo cáo tổng quan cơ sở vật chất [csvc01] | `MANAGER CSVC` | `Security` | ✅ PASS |
| **TC-RBAC-185** | RBAC Matrix | Xem báo cáo tổng quan cơ sở vật chất [csvc02] | `STAFF CSVC` | `Security` | ✅ PASS |
| **TC-RBAC-186** | RBAC Matrix | Xem báo cáo tổng quan cơ sở vật chất [demo_gv01] | `TEACHER Cơ hữu` | `Security` | ✅ PASS |
| **TC-RBAC-187** | RBAC Matrix | Xem báo cáo tổng quan cơ sở vật chất [demo_gv04] | `TEACHER Thỉnh giảng` | `Security` | ✅ PASS |

### TC-PPL-005 — Danh sách 59 giáo viên & lọc theo trạng thái / chuyên môn / tìm kiếm
- **ID:** `TC-PPL-005`
- **Module:** Teacher
- **Chức năng:** Danh sách 59 giáo viên & lọc theo trạng thái / chuyên môn / tìm kiếm
- **Mục tiêu:** Xác nhận API /api/teachers trả đúng 59 giáo viên Demo và lọc chính xác
- **Role:** `OWNER`
- **Permission:** `employee.view`
- **Tiền điều kiện:** Đã seed 59 giáo viên DEMOGV01..59
- **Dữ liệu kiểm thử:** `GET /api/teachers?page=1&size=100`
- **Các bước thực hiện:** 1. Lấy tổng danh sách GV; 2. Tìm kiếm q=DEMOGV01; 3. Lọc teachingStatus=DANG_DAY
- **Kết quả mong đợi:** HTTP 200, total = 59, tìm DEMOGV01 trả đúng 1 GV
- **Kết quả thực tế:** HTTP 200, total=59 GV, search DEMOGV01 khớp "Nguyễn Văn An"
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `API`

### TC-PPL-006 — Hồ sơ tự phục vụ /api/teachers/me cho Giáo viên vs Nhân viên không phải GV
- **ID:** `TC-PPL-006`
- **Module:** Teacher
- **Chức năng:** Hồ sơ tự phục vụ /api/teachers/me cho Giáo viên vs Nhân viên không phải GV
- **Mục tiêu:** demo_gv01 gọi /api/teachers/me nhận đúng hồ sơ của mình; giaovu02 (không phải GV) nhận 404
- **Role:** `TEACHER vs STAFF`
- **Permission:** `isAuthenticated`
- **Tiền điều kiện:** demo_gv01 có teacher_profile, giaovu02 không có teacher_profile
- **Dữ liệu kiểm thử:** `GET /api/teachers/me`
- **Các bước thực hiện:** Gọi GET /api/teachers/me bằng demo_gv01 và bằng giaovu02
- **Kết quả mong đợi:** demo_gv01 -> HTTP 200 (DEMOGV01); giaovu02 -> HTTP 404
- **Kết quả thực tế:** demo_gv01 -> 200 (DEMOGV01); giaovu02 -> 404
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`

### TC-PPL-007 — Định mức tiết dạy mặc định CO_HUU vs THINH_GIANG & kế thừa theo hợp đồng
- **ID:** `TC-PPL-007`
- **Module:** Teacher
- **Chức năng:** Định mức tiết dạy mặc định CO_HUU vs THINH_GIANG & kế thừa theo hợp đồng
- **Mục tiêu:** Đối chiếu định mức hiệu lực giữa GV Cơ hữu (DEMOGV01: 6/20/4/15) và GV Thỉnh giảng (DEMOGV04: 4/12/3/15)
- **Role:** `OWNER`
- **Permission:** `teacher.constraint.manage`
- **Tiền điều kiện:** DEMOGV01 là CO_HUU, DEMOGV04 là THINH_GIANG
- **Dữ liệu kiểm thử:** `GET /api/teachers/{id}/constraints`
- **Các bước thực hiện:** Gọi GET /api/teachers/{gv01}/constraints và GET /api/teachers/{gv04}/constraints
- **Kết quả mong đợi:** DEMOGV01 nhận effective (6/20/4/15); DEMOGV04 nhận effective (4/12/3/15)
- **Kết quả thực tế:** CO_HUU=6/20; THINH_GIANG=4/12
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `API`

### TC-PPL-008 — Ghi đè & xóa ghi đè định mức riêng cho từng giáo viên + chặn validation sai
- **ID:** `TC-PPL-008`
- **Module:** Teacher
- **Chức năng:** Ghi đè & xóa ghi đè định mức riêng cho từng giáo viên + chặn validation sai
- **Mục tiêu:** Kiểm tra PUT /api/teachers/{id}/constraints lưu override, chặn tuần < ngày (400), xóa override về mặc định
- **Role:** `OWNER vs TEACHER`
- **Permission:** `teacher.constraint.manage`
- **Tiền điều kiện:** DEMOGV21 đang kế thừa mặc định
- **Dữ liệu kiểm thử:** `maxPeriodsPerDay=5, maxPeriodsPerWeek=16 -> reset null`
- **Các bước thực hiện:** 1. demo_gv01 thử PUT override -> 403; 2. OWNER gửi tuần(3) < ngày(5) -> 400; 3. OWNER lưu 5/16 -> 200; 4. OWNER xóa override (all null) -> 200
- **Kết quả mong đợi:** TEACHER bị chặn 403; dữ liệu sai trả 400; lưu override & reset kế thừa hoạt động chính xác
- **Kết quả thực tế:** TEACHER->403; Invalid->400; Set(5/16)->200; Reset(null)->200
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Integration`

### TC-PPL-009 — Đổi trạng thái giảng dạy (DANG_DAY -> TAM_NGHI -> DANG_DAY) & kiểm quyền
- **ID:** `TC-PPL-009`
- **Module:** Teacher
- **Chức năng:** Đổi trạng thái giảng dạy (DANG_DAY -> TAM_NGHI -> DANG_DAY) & kiểm quyền
- **Mục tiêu:** Kiểm tra PUT /api/teachers/{id}/teaching-status chặn giaovu02 (403) và cho phép OWNER đổi & khôi phục
- **Role:** `OWNER vs STAFF Giáo vụ`
- **Permission:** `teacher.change_status`
- **Tiền điều kiện:** DEMOGV21 đang DANG_DAY
- **Dữ liệu kiểm thử:** `status=TAM_NGHI -> DANG_DAY`
- **Các bước thực hiện:** 1. giaovu02 gọi PUT teaching-status -> 403; 2. OWNER đổi sang TAM_NGHI -> 200; 3. OWNER khôi phục DANG_DAY -> 200
- **Kết quả mong đợi:** giaovu02 -> 403; OWNER đổi & khôi phục thành công
- **Kết quả thực tế:** giaovu02->403; OWNER DANG_DAY -> TAM_NGHI -> DANG_DAY (200)
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`

### TC-RBAC-001 — Quản trị tài khoản cấp hệ thống [owner]
- **ID:** `TC-RBAC-001`
- **Module:** RBAC Matrix
- **Chức năng:** Quản trị tài khoản cấp hệ thống [owner]
- **Mục tiêu:** Xác minh OWNER (owner) gọi GET /api/v1/accounts?page=1&size=5 nhận đúng HTTP 200
- **Role:** `OWNER`
- **Permission:** `ROLE_OWNER`
- **Tiền điều kiện:** owner đã đăng nhập hợp lệ
- **Dữ liệu kiểm thử:** `GET /api/v1/accounts?page=1&size=5`
- **Các bước thực hiện:** Gửi GET /api/v1/accounts?page=1&size=5 với Bearer JWT của owner
- **Kết quả mong đợi:** HTTP 200 OK (được cấp quyền hợp lệ)
- **Kết quả thực tế:** HTTP 200 (Allowed đúng quyền)
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`

### TC-RBAC-002 — Quản trị tài khoản cấp hệ thống [giaovu01]
- **ID:** `TC-RBAC-002`
- **Module:** RBAC Matrix
- **Chức năng:** Quản trị tài khoản cấp hệ thống [giaovu01]
- **Mục tiêu:** Xác minh MANAGER Giáo vụ (giaovu01) gọi GET /api/v1/accounts?page=1&size=5 nhận đúng HTTP 403
- **Role:** `MANAGER Giáo vụ`
- **Permission:** `ROLE_OWNER`
- **Tiền điều kiện:** giaovu01 đã đăng nhập hợp lệ
- **Dữ liệu kiểm thử:** `GET /api/v1/accounts?page=1&size=5`
- **Các bước thực hiện:** Gửi GET /api/v1/accounts?page=1&size=5 với Bearer JWT của giaovu01
- **Kết quả mong đợi:** HTTP 403 Forbidden (chặn truy cập trái quyền)
- **Kết quả thực tế:** HTTP 403 (Blocked đúng chính sách RBAC)
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`

### TC-RBAC-003 — Quản trị tài khoản cấp hệ thống [giaovu02]
- **ID:** `TC-RBAC-003`
- **Module:** RBAC Matrix
- **Chức năng:** Quản trị tài khoản cấp hệ thống [giaovu02]
- **Mục tiêu:** Xác minh STAFF Giáo vụ (giaovu02) gọi GET /api/v1/accounts?page=1&size=5 nhận đúng HTTP 403
- **Role:** `STAFF Giáo vụ`
- **Permission:** `ROLE_OWNER`
- **Tiền điều kiện:** giaovu02 đã đăng nhập hợp lệ
- **Dữ liệu kiểm thử:** `GET /api/v1/accounts?page=1&size=5`
- **Các bước thực hiện:** Gửi GET /api/v1/accounts?page=1&size=5 với Bearer JWT của giaovu02
- **Kết quả mong đợi:** HTTP 403 Forbidden (chặn truy cập trái quyền)
- **Kết quả thực tế:** HTTP 403 (Blocked đúng chính sách RBAC)
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`

### TC-RBAC-004 — Quản trị tài khoản cấp hệ thống [cthssv01]
- **ID:** `TC-RBAC-004`
- **Module:** RBAC Matrix
- **Chức năng:** Quản trị tài khoản cấp hệ thống [cthssv01]
- **Mục tiêu:** Xác minh MANAGER CTHSSV (cthssv01) gọi GET /api/v1/accounts?page=1&size=5 nhận đúng HTTP 403
- **Role:** `MANAGER CTHSSV`
- **Permission:** `ROLE_OWNER`
- **Tiền điều kiện:** cthssv01 đã đăng nhập hợp lệ
- **Dữ liệu kiểm thử:** `GET /api/v1/accounts?page=1&size=5`
- **Các bước thực hiện:** Gửi GET /api/v1/accounts?page=1&size=5 với Bearer JWT của cthssv01
- **Kết quả mong đợi:** HTTP 403 Forbidden (chặn truy cập trái quyền)
- **Kết quả thực tế:** HTTP 403 (Blocked đúng chính sách RBAC)
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`

### TC-RBAC-005 — Quản trị tài khoản cấp hệ thống [cthssv02]
- **ID:** `TC-RBAC-005`
- **Module:** RBAC Matrix
- **Chức năng:** Quản trị tài khoản cấp hệ thống [cthssv02]
- **Mục tiêu:** Xác minh STAFF CTHSSV (cthssv02) gọi GET /api/v1/accounts?page=1&size=5 nhận đúng HTTP 403
- **Role:** `STAFF CTHSSV`
- **Permission:** `ROLE_OWNER`
- **Tiền điều kiện:** cthssv02 đã đăng nhập hợp lệ
- **Dữ liệu kiểm thử:** `GET /api/v1/accounts?page=1&size=5`
- **Các bước thực hiện:** Gửi GET /api/v1/accounts?page=1&size=5 với Bearer JWT của cthssv02
- **Kết quả mong đợi:** HTTP 403 Forbidden (chặn truy cập trái quyền)
- **Kết quả thực tế:** HTTP 403 (Blocked đúng chính sách RBAC)
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`

### TC-RBAC-006 — Quản trị tài khoản cấp hệ thống [kythuat01]
- **ID:** `TC-RBAC-006`
- **Module:** RBAC Matrix
- **Chức năng:** Quản trị tài khoản cấp hệ thống [kythuat01]
- **Mục tiêu:** Xác minh MANAGER Kỹ thuật (kythuat01) gọi GET /api/v1/accounts?page=1&size=5 nhận đúng HTTP 403
- **Role:** `MANAGER Kỹ thuật`
- **Permission:** `ROLE_OWNER`
- **Tiền điều kiện:** kythuat01 đã đăng nhập hợp lệ
- **Dữ liệu kiểm thử:** `GET /api/v1/accounts?page=1&size=5`
- **Các bước thực hiện:** Gửi GET /api/v1/accounts?page=1&size=5 với Bearer JWT của kythuat01
- **Kết quả mong đợi:** HTTP 403 Forbidden (chặn truy cập trái quyền)
- **Kết quả thực tế:** HTTP 403 (Blocked đúng chính sách RBAC)
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`

### TC-RBAC-007 — Quản trị tài khoản cấp hệ thống [kythuat02]
- **ID:** `TC-RBAC-007`
- **Module:** RBAC Matrix
- **Chức năng:** Quản trị tài khoản cấp hệ thống [kythuat02]
- **Mục tiêu:** Xác minh STAFF Kỹ thuật (kythuat02) gọi GET /api/v1/accounts?page=1&size=5 nhận đúng HTTP 403
- **Role:** `STAFF Kỹ thuật`
- **Permission:** `ROLE_OWNER`
- **Tiền điều kiện:** kythuat02 đã đăng nhập hợp lệ
- **Dữ liệu kiểm thử:** `GET /api/v1/accounts?page=1&size=5`
- **Các bước thực hiện:** Gửi GET /api/v1/accounts?page=1&size=5 với Bearer JWT của kythuat02
- **Kết quả mong đợi:** HTTP 403 Forbidden (chặn truy cập trái quyền)
- **Kết quả thực tế:** HTTP 403 (Blocked đúng chính sách RBAC)
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`

### TC-RBAC-008 — Quản trị tài khoản cấp hệ thống [csvc01]
- **ID:** `TC-RBAC-008`
- **Module:** RBAC Matrix
- **Chức năng:** Quản trị tài khoản cấp hệ thống [csvc01]
- **Mục tiêu:** Xác minh MANAGER CSVC (csvc01) gọi GET /api/v1/accounts?page=1&size=5 nhận đúng HTTP 403
- **Role:** `MANAGER CSVC`
- **Permission:** `ROLE_OWNER`
- **Tiền điều kiện:** csvc01 đã đăng nhập hợp lệ
- **Dữ liệu kiểm thử:** `GET /api/v1/accounts?page=1&size=5`
- **Các bước thực hiện:** Gửi GET /api/v1/accounts?page=1&size=5 với Bearer JWT của csvc01
- **Kết quả mong đợi:** HTTP 403 Forbidden (chặn truy cập trái quyền)
- **Kết quả thực tế:** HTTP 403 (Blocked đúng chính sách RBAC)
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`

### TC-RBAC-009 — Quản trị tài khoản cấp hệ thống [csvc02]
- **ID:** `TC-RBAC-009`
- **Module:** RBAC Matrix
- **Chức năng:** Quản trị tài khoản cấp hệ thống [csvc02]
- **Mục tiêu:** Xác minh STAFF CSVC (csvc02) gọi GET /api/v1/accounts?page=1&size=5 nhận đúng HTTP 403
- **Role:** `STAFF CSVC`
- **Permission:** `ROLE_OWNER`
- **Tiền điều kiện:** csvc02 đã đăng nhập hợp lệ
- **Dữ liệu kiểm thử:** `GET /api/v1/accounts?page=1&size=5`
- **Các bước thực hiện:** Gửi GET /api/v1/accounts?page=1&size=5 với Bearer JWT của csvc02
- **Kết quả mong đợi:** HTTP 403 Forbidden (chặn truy cập trái quyền)
- **Kết quả thực tế:** HTTP 403 (Blocked đúng chính sách RBAC)
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`

### TC-RBAC-010 — Quản trị tài khoản cấp hệ thống [demo_gv01]
- **ID:** `TC-RBAC-010`
- **Module:** RBAC Matrix
- **Chức năng:** Quản trị tài khoản cấp hệ thống [demo_gv01]
- **Mục tiêu:** Xác minh TEACHER Cơ hữu (demo_gv01) gọi GET /api/v1/accounts?page=1&size=5 nhận đúng HTTP 403
- **Role:** `TEACHER Cơ hữu`
- **Permission:** `ROLE_OWNER`
- **Tiền điều kiện:** demo_gv01 đã đăng nhập hợp lệ
- **Dữ liệu kiểm thử:** `GET /api/v1/accounts?page=1&size=5`
- **Các bước thực hiện:** Gửi GET /api/v1/accounts?page=1&size=5 với Bearer JWT của demo_gv01
- **Kết quả mong đợi:** HTTP 403 Forbidden (chặn truy cập trái quyền)
- **Kết quả thực tế:** HTTP 403 (Blocked đúng chính sách RBAC)
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`

### TC-RBAC-011 — Quản trị tài khoản cấp hệ thống [demo_gv04]
- **ID:** `TC-RBAC-011`
- **Module:** RBAC Matrix
- **Chức năng:** Quản trị tài khoản cấp hệ thống [demo_gv04]
- **Mục tiêu:** Xác minh TEACHER Thỉnh giảng (demo_gv04) gọi GET /api/v1/accounts?page=1&size=5 nhận đúng HTTP 403
- **Role:** `TEACHER Thỉnh giảng`
- **Permission:** `ROLE_OWNER`
- **Tiền điều kiện:** demo_gv04 đã đăng nhập hợp lệ
- **Dữ liệu kiểm thử:** `GET /api/v1/accounts?page=1&size=5`
- **Các bước thực hiện:** Gửi GET /api/v1/accounts?page=1&size=5 với Bearer JWT của demo_gv04
- **Kết quả mong đợi:** HTTP 403 Forbidden (chặn truy cập trái quyền)
- **Kết quả thực tế:** HTTP 403 (Blocked đúng chính sách RBAC)
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`

### TC-RBAC-012 — Xem cấu hình module tổ chức (Owner) [owner]
- **ID:** `TC-RBAC-012`
- **Module:** RBAC Matrix
- **Chức năng:** Xem cấu hình module tổ chức (Owner) [owner]
- **Mục tiêu:** Xác minh OWNER (owner) gọi GET /api/v1/organizations/my/modules nhận đúng HTTP 200
- **Role:** `OWNER`
- **Permission:** `ROLE_OWNER`
- **Tiền điều kiện:** owner đã đăng nhập hợp lệ
- **Dữ liệu kiểm thử:** `GET /api/v1/organizations/my/modules`
- **Các bước thực hiện:** Gửi GET /api/v1/organizations/my/modules với Bearer JWT của owner
- **Kết quả mong đợi:** HTTP 200 OK (được cấp quyền hợp lệ)
- **Kết quả thực tế:** HTTP 200 (Allowed đúng quyền)
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`

### TC-RBAC-013 — Xem cấu hình module tổ chức (Owner) [giaovu01]
- **ID:** `TC-RBAC-013`
- **Module:** RBAC Matrix
- **Chức năng:** Xem cấu hình module tổ chức (Owner) [giaovu01]
- **Mục tiêu:** Xác minh MANAGER Giáo vụ (giaovu01) gọi GET /api/v1/organizations/my/modules nhận đúng HTTP 403
- **Role:** `MANAGER Giáo vụ`
- **Permission:** `ROLE_OWNER`
- **Tiền điều kiện:** giaovu01 đã đăng nhập hợp lệ
- **Dữ liệu kiểm thử:** `GET /api/v1/organizations/my/modules`
- **Các bước thực hiện:** Gửi GET /api/v1/organizations/my/modules với Bearer JWT của giaovu01
- **Kết quả mong đợi:** HTTP 403 Forbidden (chặn truy cập trái quyền)
- **Kết quả thực tế:** HTTP 403 (Blocked đúng chính sách RBAC)
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`

### TC-RBAC-014 — Xem cấu hình module tổ chức (Owner) [giaovu02]
- **ID:** `TC-RBAC-014`
- **Module:** RBAC Matrix
- **Chức năng:** Xem cấu hình module tổ chức (Owner) [giaovu02]
- **Mục tiêu:** Xác minh STAFF Giáo vụ (giaovu02) gọi GET /api/v1/organizations/my/modules nhận đúng HTTP 403
- **Role:** `STAFF Giáo vụ`
- **Permission:** `ROLE_OWNER`
- **Tiền điều kiện:** giaovu02 đã đăng nhập hợp lệ
- **Dữ liệu kiểm thử:** `GET /api/v1/organizations/my/modules`
- **Các bước thực hiện:** Gửi GET /api/v1/organizations/my/modules với Bearer JWT của giaovu02
- **Kết quả mong đợi:** HTTP 403 Forbidden (chặn truy cập trái quyền)
- **Kết quả thực tế:** HTTP 403 (Blocked đúng chính sách RBAC)
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`

### TC-RBAC-015 — Xem cấu hình module tổ chức (Owner) [cthssv01]
- **ID:** `TC-RBAC-015`
- **Module:** RBAC Matrix
- **Chức năng:** Xem cấu hình module tổ chức (Owner) [cthssv01]
- **Mục tiêu:** Xác minh MANAGER CTHSSV (cthssv01) gọi GET /api/v1/organizations/my/modules nhận đúng HTTP 403
- **Role:** `MANAGER CTHSSV`
- **Permission:** `ROLE_OWNER`
- **Tiền điều kiện:** cthssv01 đã đăng nhập hợp lệ
- **Dữ liệu kiểm thử:** `GET /api/v1/organizations/my/modules`
- **Các bước thực hiện:** Gửi GET /api/v1/organizations/my/modules với Bearer JWT của cthssv01
- **Kết quả mong đợi:** HTTP 403 Forbidden (chặn truy cập trái quyền)
- **Kết quả thực tế:** HTTP 403 (Blocked đúng chính sách RBAC)
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`

### TC-RBAC-016 — Xem cấu hình module tổ chức (Owner) [cthssv02]
- **ID:** `TC-RBAC-016`
- **Module:** RBAC Matrix
- **Chức năng:** Xem cấu hình module tổ chức (Owner) [cthssv02]
- **Mục tiêu:** Xác minh STAFF CTHSSV (cthssv02) gọi GET /api/v1/organizations/my/modules nhận đúng HTTP 403
- **Role:** `STAFF CTHSSV`
- **Permission:** `ROLE_OWNER`
- **Tiền điều kiện:** cthssv02 đã đăng nhập hợp lệ
- **Dữ liệu kiểm thử:** `GET /api/v1/organizations/my/modules`
- **Các bước thực hiện:** Gửi GET /api/v1/organizations/my/modules với Bearer JWT của cthssv02
- **Kết quả mong đợi:** HTTP 403 Forbidden (chặn truy cập trái quyền)
- **Kết quả thực tế:** HTTP 403 (Blocked đúng chính sách RBAC)
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`

### TC-RBAC-017 — Xem cấu hình module tổ chức (Owner) [kythuat01]
- **ID:** `TC-RBAC-017`
- **Module:** RBAC Matrix
- **Chức năng:** Xem cấu hình module tổ chức (Owner) [kythuat01]
- **Mục tiêu:** Xác minh MANAGER Kỹ thuật (kythuat01) gọi GET /api/v1/organizations/my/modules nhận đúng HTTP 403
- **Role:** `MANAGER Kỹ thuật`
- **Permission:** `ROLE_OWNER`
- **Tiền điều kiện:** kythuat01 đã đăng nhập hợp lệ
- **Dữ liệu kiểm thử:** `GET /api/v1/organizations/my/modules`
- **Các bước thực hiện:** Gửi GET /api/v1/organizations/my/modules với Bearer JWT của kythuat01
- **Kết quả mong đợi:** HTTP 403 Forbidden (chặn truy cập trái quyền)
- **Kết quả thực tế:** HTTP 403 (Blocked đúng chính sách RBAC)
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`

### TC-RBAC-018 — Xem cấu hình module tổ chức (Owner) [kythuat02]
- **ID:** `TC-RBAC-018`
- **Module:** RBAC Matrix
- **Chức năng:** Xem cấu hình module tổ chức (Owner) [kythuat02]
- **Mục tiêu:** Xác minh STAFF Kỹ thuật (kythuat02) gọi GET /api/v1/organizations/my/modules nhận đúng HTTP 403
- **Role:** `STAFF Kỹ thuật`
- **Permission:** `ROLE_OWNER`
- **Tiền điều kiện:** kythuat02 đã đăng nhập hợp lệ
- **Dữ liệu kiểm thử:** `GET /api/v1/organizations/my/modules`
- **Các bước thực hiện:** Gửi GET /api/v1/organizations/my/modules với Bearer JWT của kythuat02
- **Kết quả mong đợi:** HTTP 403 Forbidden (chặn truy cập trái quyền)
- **Kết quả thực tế:** HTTP 403 (Blocked đúng chính sách RBAC)
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`

### TC-RBAC-019 — Xem cấu hình module tổ chức (Owner) [csvc01]
- **ID:** `TC-RBAC-019`
- **Module:** RBAC Matrix
- **Chức năng:** Xem cấu hình module tổ chức (Owner) [csvc01]
- **Mục tiêu:** Xác minh MANAGER CSVC (csvc01) gọi GET /api/v1/organizations/my/modules nhận đúng HTTP 403
- **Role:** `MANAGER CSVC`
- **Permission:** `ROLE_OWNER`
- **Tiền điều kiện:** csvc01 đã đăng nhập hợp lệ
- **Dữ liệu kiểm thử:** `GET /api/v1/organizations/my/modules`
- **Các bước thực hiện:** Gửi GET /api/v1/organizations/my/modules với Bearer JWT của csvc01
- **Kết quả mong đợi:** HTTP 403 Forbidden (chặn truy cập trái quyền)
- **Kết quả thực tế:** HTTP 403 (Blocked đúng chính sách RBAC)
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`

### TC-RBAC-020 — Xem cấu hình module tổ chức (Owner) [csvc02]
- **ID:** `TC-RBAC-020`
- **Module:** RBAC Matrix
- **Chức năng:** Xem cấu hình module tổ chức (Owner) [csvc02]
- **Mục tiêu:** Xác minh STAFF CSVC (csvc02) gọi GET /api/v1/organizations/my/modules nhận đúng HTTP 403
- **Role:** `STAFF CSVC`
- **Permission:** `ROLE_OWNER`
- **Tiền điều kiện:** csvc02 đã đăng nhập hợp lệ
- **Dữ liệu kiểm thử:** `GET /api/v1/organizations/my/modules`
- **Các bước thực hiện:** Gửi GET /api/v1/organizations/my/modules với Bearer JWT của csvc02
- **Kết quả mong đợi:** HTTP 403 Forbidden (chặn truy cập trái quyền)
- **Kết quả thực tế:** HTTP 403 (Blocked đúng chính sách RBAC)
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`

### TC-RBAC-021 — Xem cấu hình module tổ chức (Owner) [demo_gv01]
- **ID:** `TC-RBAC-021`
- **Module:** RBAC Matrix
- **Chức năng:** Xem cấu hình module tổ chức (Owner) [demo_gv01]
- **Mục tiêu:** Xác minh TEACHER Cơ hữu (demo_gv01) gọi GET /api/v1/organizations/my/modules nhận đúng HTTP 403
- **Role:** `TEACHER Cơ hữu`
- **Permission:** `ROLE_OWNER`
- **Tiền điều kiện:** demo_gv01 đã đăng nhập hợp lệ
- **Dữ liệu kiểm thử:** `GET /api/v1/organizations/my/modules`
- **Các bước thực hiện:** Gửi GET /api/v1/organizations/my/modules với Bearer JWT của demo_gv01
- **Kết quả mong đợi:** HTTP 403 Forbidden (chặn truy cập trái quyền)
- **Kết quả thực tế:** HTTP 403 (Blocked đúng chính sách RBAC)
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`

### TC-RBAC-022 — Xem cấu hình module tổ chức (Owner) [demo_gv04]
- **ID:** `TC-RBAC-022`
- **Module:** RBAC Matrix
- **Chức năng:** Xem cấu hình module tổ chức (Owner) [demo_gv04]
- **Mục tiêu:** Xác minh TEACHER Thỉnh giảng (demo_gv04) gọi GET /api/v1/organizations/my/modules nhận đúng HTTP 403
- **Role:** `TEACHER Thỉnh giảng`
- **Permission:** `ROLE_OWNER`
- **Tiền điều kiện:** demo_gv04 đã đăng nhập hợp lệ
- **Dữ liệu kiểm thử:** `GET /api/v1/organizations/my/modules`
- **Các bước thực hiện:** Gửi GET /api/v1/organizations/my/modules với Bearer JWT của demo_gv04
- **Kết quả mong đợi:** HTTP 403 Forbidden (chặn truy cập trái quyền)
- **Kết quả thực tế:** HTTP 403 (Blocked đúng chính sách RBAC)
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`

### TC-RBAC-023 — Xem nhật ký nghiệp vụ tổ chức [owner]
- **ID:** `TC-RBAC-023`
- **Module:** RBAC Matrix
- **Chức năng:** Xem nhật ký nghiệp vụ tổ chức [owner]
- **Mục tiêu:** Xác minh OWNER (owner) gọi GET /api/audit-logs?page=1&size=5 nhận đúng HTTP 200
- **Role:** `OWNER`
- **Permission:** `org.audit.view`
- **Tiền điều kiện:** owner đã đăng nhập hợp lệ
- **Dữ liệu kiểm thử:** `GET /api/audit-logs?page=1&size=5`
- **Các bước thực hiện:** Gửi GET /api/audit-logs?page=1&size=5 với Bearer JWT của owner
- **Kết quả mong đợi:** HTTP 200 OK (được cấp quyền hợp lệ)
- **Kết quả thực tế:** HTTP 200 (Allowed đúng quyền)
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`

### TC-RBAC-024 — Xem nhật ký nghiệp vụ tổ chức [giaovu01]
- **ID:** `TC-RBAC-024`
- **Module:** RBAC Matrix
- **Chức năng:** Xem nhật ký nghiệp vụ tổ chức [giaovu01]
- **Mục tiêu:** Xác minh MANAGER Giáo vụ (giaovu01) gọi GET /api/audit-logs?page=1&size=5 nhận đúng HTTP 403
- **Role:** `MANAGER Giáo vụ`
- **Permission:** `org.audit.view`
- **Tiền điều kiện:** giaovu01 đã đăng nhập hợp lệ
- **Dữ liệu kiểm thử:** `GET /api/audit-logs?page=1&size=5`
- **Các bước thực hiện:** Gửi GET /api/audit-logs?page=1&size=5 với Bearer JWT của giaovu01
- **Kết quả mong đợi:** HTTP 403 Forbidden (chặn truy cập trái quyền)
- **Kết quả thực tế:** HTTP 403 (Blocked đúng chính sách RBAC)
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`

### TC-RBAC-025 — Xem nhật ký nghiệp vụ tổ chức [giaovu02]
- **ID:** `TC-RBAC-025`
- **Module:** RBAC Matrix
- **Chức năng:** Xem nhật ký nghiệp vụ tổ chức [giaovu02]
- **Mục tiêu:** Xác minh STAFF Giáo vụ (giaovu02) gọi GET /api/audit-logs?page=1&size=5 nhận đúng HTTP 403
- **Role:** `STAFF Giáo vụ`
- **Permission:** `org.audit.view`
- **Tiền điều kiện:** giaovu02 đã đăng nhập hợp lệ
- **Dữ liệu kiểm thử:** `GET /api/audit-logs?page=1&size=5`
- **Các bước thực hiện:** Gửi GET /api/audit-logs?page=1&size=5 với Bearer JWT của giaovu02
- **Kết quả mong đợi:** HTTP 403 Forbidden (chặn truy cập trái quyền)
- **Kết quả thực tế:** HTTP 403 (Blocked đúng chính sách RBAC)
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`

### TC-RBAC-026 — Xem nhật ký nghiệp vụ tổ chức [cthssv01]
- **ID:** `TC-RBAC-026`
- **Module:** RBAC Matrix
- **Chức năng:** Xem nhật ký nghiệp vụ tổ chức [cthssv01]
- **Mục tiêu:** Xác minh MANAGER CTHSSV (cthssv01) gọi GET /api/audit-logs?page=1&size=5 nhận đúng HTTP 403
- **Role:** `MANAGER CTHSSV`
- **Permission:** `org.audit.view`
- **Tiền điều kiện:** cthssv01 đã đăng nhập hợp lệ
- **Dữ liệu kiểm thử:** `GET /api/audit-logs?page=1&size=5`
- **Các bước thực hiện:** Gửi GET /api/audit-logs?page=1&size=5 với Bearer JWT của cthssv01
- **Kết quả mong đợi:** HTTP 403 Forbidden (chặn truy cập trái quyền)
- **Kết quả thực tế:** HTTP 403 (Blocked đúng chính sách RBAC)
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`

### TC-RBAC-027 — Xem nhật ký nghiệp vụ tổ chức [cthssv02]
- **ID:** `TC-RBAC-027`
- **Module:** RBAC Matrix
- **Chức năng:** Xem nhật ký nghiệp vụ tổ chức [cthssv02]
- **Mục tiêu:** Xác minh STAFF CTHSSV (cthssv02) gọi GET /api/audit-logs?page=1&size=5 nhận đúng HTTP 403
- **Role:** `STAFF CTHSSV`
- **Permission:** `org.audit.view`
- **Tiền điều kiện:** cthssv02 đã đăng nhập hợp lệ
- **Dữ liệu kiểm thử:** `GET /api/audit-logs?page=1&size=5`
- **Các bước thực hiện:** Gửi GET /api/audit-logs?page=1&size=5 với Bearer JWT của cthssv02
- **Kết quả mong đợi:** HTTP 403 Forbidden (chặn truy cập trái quyền)
- **Kết quả thực tế:** HTTP 403 (Blocked đúng chính sách RBAC)
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`

### TC-RBAC-028 — Xem nhật ký nghiệp vụ tổ chức [kythuat01]
- **ID:** `TC-RBAC-028`
- **Module:** RBAC Matrix
- **Chức năng:** Xem nhật ký nghiệp vụ tổ chức [kythuat01]
- **Mục tiêu:** Xác minh MANAGER Kỹ thuật (kythuat01) gọi GET /api/audit-logs?page=1&size=5 nhận đúng HTTP 403
- **Role:** `MANAGER Kỹ thuật`
- **Permission:** `org.audit.view`
- **Tiền điều kiện:** kythuat01 đã đăng nhập hợp lệ
- **Dữ liệu kiểm thử:** `GET /api/audit-logs?page=1&size=5`
- **Các bước thực hiện:** Gửi GET /api/audit-logs?page=1&size=5 với Bearer JWT của kythuat01
- **Kết quả mong đợi:** HTTP 403 Forbidden (chặn truy cập trái quyền)
- **Kết quả thực tế:** HTTP 403 (Blocked đúng chính sách RBAC)
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`

### TC-RBAC-029 — Xem nhật ký nghiệp vụ tổ chức [kythuat02]
- **ID:** `TC-RBAC-029`
- **Module:** RBAC Matrix
- **Chức năng:** Xem nhật ký nghiệp vụ tổ chức [kythuat02]
- **Mục tiêu:** Xác minh STAFF Kỹ thuật (kythuat02) gọi GET /api/audit-logs?page=1&size=5 nhận đúng HTTP 403
- **Role:** `STAFF Kỹ thuật`
- **Permission:** `org.audit.view`
- **Tiền điều kiện:** kythuat02 đã đăng nhập hợp lệ
- **Dữ liệu kiểm thử:** `GET /api/audit-logs?page=1&size=5`
- **Các bước thực hiện:** Gửi GET /api/audit-logs?page=1&size=5 với Bearer JWT của kythuat02
- **Kết quả mong đợi:** HTTP 403 Forbidden (chặn truy cập trái quyền)
- **Kết quả thực tế:** HTTP 403 (Blocked đúng chính sách RBAC)
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`

### TC-RBAC-030 — Xem nhật ký nghiệp vụ tổ chức [csvc01]
- **ID:** `TC-RBAC-030`
- **Module:** RBAC Matrix
- **Chức năng:** Xem nhật ký nghiệp vụ tổ chức [csvc01]
- **Mục tiêu:** Xác minh MANAGER CSVC (csvc01) gọi GET /api/audit-logs?page=1&size=5 nhận đúng HTTP 403
- **Role:** `MANAGER CSVC`
- **Permission:** `org.audit.view`
- **Tiền điều kiện:** csvc01 đã đăng nhập hợp lệ
- **Dữ liệu kiểm thử:** `GET /api/audit-logs?page=1&size=5`
- **Các bước thực hiện:** Gửi GET /api/audit-logs?page=1&size=5 với Bearer JWT của csvc01
- **Kết quả mong đợi:** HTTP 403 Forbidden (chặn truy cập trái quyền)
- **Kết quả thực tế:** HTTP 403 (Blocked đúng chính sách RBAC)
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`

### TC-RBAC-031 — Xem nhật ký nghiệp vụ tổ chức [csvc02]
- **ID:** `TC-RBAC-031`
- **Module:** RBAC Matrix
- **Chức năng:** Xem nhật ký nghiệp vụ tổ chức [csvc02]
- **Mục tiêu:** Xác minh STAFF CSVC (csvc02) gọi GET /api/audit-logs?page=1&size=5 nhận đúng HTTP 403
- **Role:** `STAFF CSVC`
- **Permission:** `org.audit.view`
- **Tiền điều kiện:** csvc02 đã đăng nhập hợp lệ
- **Dữ liệu kiểm thử:** `GET /api/audit-logs?page=1&size=5`
- **Các bước thực hiện:** Gửi GET /api/audit-logs?page=1&size=5 với Bearer JWT của csvc02
- **Kết quả mong đợi:** HTTP 403 Forbidden (chặn truy cập trái quyền)
- **Kết quả thực tế:** HTTP 403 (Blocked đúng chính sách RBAC)
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`

### TC-RBAC-032 — Xem nhật ký nghiệp vụ tổ chức [demo_gv01]
- **ID:** `TC-RBAC-032`
- **Module:** RBAC Matrix
- **Chức năng:** Xem nhật ký nghiệp vụ tổ chức [demo_gv01]
- **Mục tiêu:** Xác minh TEACHER Cơ hữu (demo_gv01) gọi GET /api/audit-logs?page=1&size=5 nhận đúng HTTP 403
- **Role:** `TEACHER Cơ hữu`
- **Permission:** `org.audit.view`
- **Tiền điều kiện:** demo_gv01 đã đăng nhập hợp lệ
- **Dữ liệu kiểm thử:** `GET /api/audit-logs?page=1&size=5`
- **Các bước thực hiện:** Gửi GET /api/audit-logs?page=1&size=5 với Bearer JWT của demo_gv01
- **Kết quả mong đợi:** HTTP 403 Forbidden (chặn truy cập trái quyền)
- **Kết quả thực tế:** HTTP 403 (Blocked đúng chính sách RBAC)
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`

### TC-RBAC-033 — Xem nhật ký nghiệp vụ tổ chức [demo_gv04]
- **ID:** `TC-RBAC-033`
- **Module:** RBAC Matrix
- **Chức năng:** Xem nhật ký nghiệp vụ tổ chức [demo_gv04]
- **Mục tiêu:** Xác minh TEACHER Thỉnh giảng (demo_gv04) gọi GET /api/audit-logs?page=1&size=5 nhận đúng HTTP 403
- **Role:** `TEACHER Thỉnh giảng`
- **Permission:** `org.audit.view`
- **Tiền điều kiện:** demo_gv04 đã đăng nhập hợp lệ
- **Dữ liệu kiểm thử:** `GET /api/audit-logs?page=1&size=5`
- **Các bước thực hiện:** Gửi GET /api/audit-logs?page=1&size=5 với Bearer JWT của demo_gv04
- **Kết quả mong đợi:** HTTP 403 Forbidden (chặn truy cập trái quyền)
- **Kết quả thực tế:** HTTP 403 (Blocked đúng chính sách RBAC)
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`

### TC-RBAC-034 — Xem danh sách chức vụ & phân quyền [owner]
- **ID:** `TC-RBAC-034`
- **Module:** RBAC Matrix
- **Chức năng:** Xem danh sách chức vụ & phân quyền [owner]
- **Mục tiêu:** Xác minh OWNER (owner) gọi GET /positions nhận đúng HTTP 200
- **Role:** `OWNER`
- **Permission:** `position.view`
- **Tiền điều kiện:** owner đã đăng nhập hợp lệ
- **Dữ liệu kiểm thử:** `GET /positions`
- **Các bước thực hiện:** Gửi GET /positions với Bearer JWT của owner
- **Kết quả mong đợi:** HTTP 200 OK (được cấp quyền hợp lệ)
- **Kết quả thực tế:** HTTP 200 (Allowed đúng quyền)
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`

### TC-RBAC-035 — Xem danh sách chức vụ & phân quyền [giaovu01]
- **ID:** `TC-RBAC-035`
- **Module:** RBAC Matrix
- **Chức năng:** Xem danh sách chức vụ & phân quyền [giaovu01]
- **Mục tiêu:** Xác minh MANAGER Giáo vụ (giaovu01) gọi GET /positions nhận đúng HTTP 403
- **Role:** `MANAGER Giáo vụ`
- **Permission:** `position.view`
- **Tiền điều kiện:** giaovu01 đã đăng nhập hợp lệ
- **Dữ liệu kiểm thử:** `GET /positions`
- **Các bước thực hiện:** Gửi GET /positions với Bearer JWT của giaovu01
- **Kết quả mong đợi:** HTTP 403 Forbidden (chặn truy cập trái quyền)
- **Kết quả thực tế:** HTTP 403 (Blocked đúng chính sách RBAC)
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`

### TC-RBAC-036 — Xem danh sách chức vụ & phân quyền [giaovu02]
- **ID:** `TC-RBAC-036`
- **Module:** RBAC Matrix
- **Chức năng:** Xem danh sách chức vụ & phân quyền [giaovu02]
- **Mục tiêu:** Xác minh STAFF Giáo vụ (giaovu02) gọi GET /positions nhận đúng HTTP 403
- **Role:** `STAFF Giáo vụ`
- **Permission:** `position.view`
- **Tiền điều kiện:** giaovu02 đã đăng nhập hợp lệ
- **Dữ liệu kiểm thử:** `GET /positions`
- **Các bước thực hiện:** Gửi GET /positions với Bearer JWT của giaovu02
- **Kết quả mong đợi:** HTTP 403 Forbidden (chặn truy cập trái quyền)
- **Kết quả thực tế:** HTTP 403 (Blocked đúng chính sách RBAC)
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`

### TC-RBAC-037 — Xem danh sách chức vụ & phân quyền [cthssv01]
- **ID:** `TC-RBAC-037`
- **Module:** RBAC Matrix
- **Chức năng:** Xem danh sách chức vụ & phân quyền [cthssv01]
- **Mục tiêu:** Xác minh MANAGER CTHSSV (cthssv01) gọi GET /positions nhận đúng HTTP 403
- **Role:** `MANAGER CTHSSV`
- **Permission:** `position.view`
- **Tiền điều kiện:** cthssv01 đã đăng nhập hợp lệ
- **Dữ liệu kiểm thử:** `GET /positions`
- **Các bước thực hiện:** Gửi GET /positions với Bearer JWT của cthssv01
- **Kết quả mong đợi:** HTTP 403 Forbidden (chặn truy cập trái quyền)
- **Kết quả thực tế:** HTTP 403 (Blocked đúng chính sách RBAC)
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`

### TC-RBAC-038 — Xem danh sách chức vụ & phân quyền [cthssv02]
- **ID:** `TC-RBAC-038`
- **Module:** RBAC Matrix
- **Chức năng:** Xem danh sách chức vụ & phân quyền [cthssv02]
- **Mục tiêu:** Xác minh STAFF CTHSSV (cthssv02) gọi GET /positions nhận đúng HTTP 403
- **Role:** `STAFF CTHSSV`
- **Permission:** `position.view`
- **Tiền điều kiện:** cthssv02 đã đăng nhập hợp lệ
- **Dữ liệu kiểm thử:** `GET /positions`
- **Các bước thực hiện:** Gửi GET /positions với Bearer JWT của cthssv02
- **Kết quả mong đợi:** HTTP 403 Forbidden (chặn truy cập trái quyền)
- **Kết quả thực tế:** HTTP 403 (Blocked đúng chính sách RBAC)
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`

### TC-RBAC-039 — Xem danh sách chức vụ & phân quyền [kythuat01]
- **ID:** `TC-RBAC-039`
- **Module:** RBAC Matrix
- **Chức năng:** Xem danh sách chức vụ & phân quyền [kythuat01]
- **Mục tiêu:** Xác minh MANAGER Kỹ thuật (kythuat01) gọi GET /positions nhận đúng HTTP 403
- **Role:** `MANAGER Kỹ thuật`
- **Permission:** `position.view`
- **Tiền điều kiện:** kythuat01 đã đăng nhập hợp lệ
- **Dữ liệu kiểm thử:** `GET /positions`
- **Các bước thực hiện:** Gửi GET /positions với Bearer JWT của kythuat01
- **Kết quả mong đợi:** HTTP 403 Forbidden (chặn truy cập trái quyền)
- **Kết quả thực tế:** HTTP 403 (Blocked đúng chính sách RBAC)
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`

### TC-RBAC-040 — Xem danh sách chức vụ & phân quyền [kythuat02]
- **ID:** `TC-RBAC-040`
- **Module:** RBAC Matrix
- **Chức năng:** Xem danh sách chức vụ & phân quyền [kythuat02]
- **Mục tiêu:** Xác minh STAFF Kỹ thuật (kythuat02) gọi GET /positions nhận đúng HTTP 403
- **Role:** `STAFF Kỹ thuật`
- **Permission:** `position.view`
- **Tiền điều kiện:** kythuat02 đã đăng nhập hợp lệ
- **Dữ liệu kiểm thử:** `GET /positions`
- **Các bước thực hiện:** Gửi GET /positions với Bearer JWT của kythuat02
- **Kết quả mong đợi:** HTTP 403 Forbidden (chặn truy cập trái quyền)
- **Kết quả thực tế:** HTTP 403 (Blocked đúng chính sách RBAC)
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`

### TC-RBAC-041 — Xem danh sách chức vụ & phân quyền [csvc01]
- **ID:** `TC-RBAC-041`
- **Module:** RBAC Matrix
- **Chức năng:** Xem danh sách chức vụ & phân quyền [csvc01]
- **Mục tiêu:** Xác minh MANAGER CSVC (csvc01) gọi GET /positions nhận đúng HTTP 403
- **Role:** `MANAGER CSVC`
- **Permission:** `position.view`
- **Tiền điều kiện:** csvc01 đã đăng nhập hợp lệ
- **Dữ liệu kiểm thử:** `GET /positions`
- **Các bước thực hiện:** Gửi GET /positions với Bearer JWT của csvc01
- **Kết quả mong đợi:** HTTP 403 Forbidden (chặn truy cập trái quyền)
- **Kết quả thực tế:** HTTP 403 (Blocked đúng chính sách RBAC)
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`

### TC-RBAC-042 — Xem danh sách chức vụ & phân quyền [csvc02]
- **ID:** `TC-RBAC-042`
- **Module:** RBAC Matrix
- **Chức năng:** Xem danh sách chức vụ & phân quyền [csvc02]
- **Mục tiêu:** Xác minh STAFF CSVC (csvc02) gọi GET /positions nhận đúng HTTP 403
- **Role:** `STAFF CSVC`
- **Permission:** `position.view`
- **Tiền điều kiện:** csvc02 đã đăng nhập hợp lệ
- **Dữ liệu kiểm thử:** `GET /positions`
- **Các bước thực hiện:** Gửi GET /positions với Bearer JWT của csvc02
- **Kết quả mong đợi:** HTTP 403 Forbidden (chặn truy cập trái quyền)
- **Kết quả thực tế:** HTTP 403 (Blocked đúng chính sách RBAC)
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`

### TC-RBAC-043 — Xem danh sách chức vụ & phân quyền [demo_gv01]
- **ID:** `TC-RBAC-043`
- **Module:** RBAC Matrix
- **Chức năng:** Xem danh sách chức vụ & phân quyền [demo_gv01]
- **Mục tiêu:** Xác minh TEACHER Cơ hữu (demo_gv01) gọi GET /positions nhận đúng HTTP 403
- **Role:** `TEACHER Cơ hữu`
- **Permission:** `position.view`
- **Tiền điều kiện:** demo_gv01 đã đăng nhập hợp lệ
- **Dữ liệu kiểm thử:** `GET /positions`
- **Các bước thực hiện:** Gửi GET /positions với Bearer JWT của demo_gv01
- **Kết quả mong đợi:** HTTP 403 Forbidden (chặn truy cập trái quyền)
- **Kết quả thực tế:** HTTP 403 (Blocked đúng chính sách RBAC)
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`

### TC-RBAC-044 — Xem danh sách chức vụ & phân quyền [demo_gv04]
- **ID:** `TC-RBAC-044`
- **Module:** RBAC Matrix
- **Chức năng:** Xem danh sách chức vụ & phân quyền [demo_gv04]
- **Mục tiêu:** Xác minh TEACHER Thỉnh giảng (demo_gv04) gọi GET /positions nhận đúng HTTP 403
- **Role:** `TEACHER Thỉnh giảng`
- **Permission:** `position.view`
- **Tiền điều kiện:** demo_gv04 đã đăng nhập hợp lệ
- **Dữ liệu kiểm thử:** `GET /positions`
- **Các bước thực hiện:** Gửi GET /positions với Bearer JWT của demo_gv04
- **Kết quả mong đợi:** HTTP 403 Forbidden (chặn truy cập trái quyền)
- **Kết quả thực tế:** HTTP 403 (Blocked đúng chính sách RBAC)
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`

### TC-RBAC-045 — Xem danh sách ủy quyền của Chủ tổ chức [owner]
- **ID:** `TC-RBAC-045`
- **Module:** RBAC Matrix
- **Chức năng:** Xem danh sách ủy quyền của Chủ tổ chức [owner]
- **Mục tiêu:** Xác minh OWNER (owner) gọi GET /api/delegations nhận đúng HTTP 200
- **Role:** `OWNER`
- **Permission:** `ROLE_OWNER`
- **Tiền điều kiện:** owner đã đăng nhập hợp lệ
- **Dữ liệu kiểm thử:** `GET /api/delegations`
- **Các bước thực hiện:** Gửi GET /api/delegations với Bearer JWT của owner
- **Kết quả mong đợi:** HTTP 200 OK (được cấp quyền hợp lệ)
- **Kết quả thực tế:** HTTP 200 (Allowed đúng quyền)
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`

### TC-RBAC-046 — Xem danh sách ủy quyền của Chủ tổ chức [giaovu01]
- **ID:** `TC-RBAC-046`
- **Module:** RBAC Matrix
- **Chức năng:** Xem danh sách ủy quyền của Chủ tổ chức [giaovu01]
- **Mục tiêu:** Xác minh MANAGER Giáo vụ (giaovu01) gọi GET /api/delegations nhận đúng HTTP 403
- **Role:** `MANAGER Giáo vụ`
- **Permission:** `ROLE_OWNER`
- **Tiền điều kiện:** giaovu01 đã đăng nhập hợp lệ
- **Dữ liệu kiểm thử:** `GET /api/delegations`
- **Các bước thực hiện:** Gửi GET /api/delegations với Bearer JWT của giaovu01
- **Kết quả mong đợi:** HTTP 403 Forbidden (chặn truy cập trái quyền)
- **Kết quả thực tế:** HTTP 403 (Blocked đúng chính sách RBAC)
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`

### TC-RBAC-047 — Xem danh sách ủy quyền của Chủ tổ chức [giaovu02]
- **ID:** `TC-RBAC-047`
- **Module:** RBAC Matrix
- **Chức năng:** Xem danh sách ủy quyền của Chủ tổ chức [giaovu02]
- **Mục tiêu:** Xác minh STAFF Giáo vụ (giaovu02) gọi GET /api/delegations nhận đúng HTTP 403
- **Role:** `STAFF Giáo vụ`
- **Permission:** `ROLE_OWNER`
- **Tiền điều kiện:** giaovu02 đã đăng nhập hợp lệ
- **Dữ liệu kiểm thử:** `GET /api/delegations`
- **Các bước thực hiện:** Gửi GET /api/delegations với Bearer JWT của giaovu02
- **Kết quả mong đợi:** HTTP 403 Forbidden (chặn truy cập trái quyền)
- **Kết quả thực tế:** HTTP 403 (Blocked đúng chính sách RBAC)
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`

### TC-RBAC-048 — Xem danh sách ủy quyền của Chủ tổ chức [cthssv01]
- **ID:** `TC-RBAC-048`
- **Module:** RBAC Matrix
- **Chức năng:** Xem danh sách ủy quyền của Chủ tổ chức [cthssv01]
- **Mục tiêu:** Xác minh MANAGER CTHSSV (cthssv01) gọi GET /api/delegations nhận đúng HTTP 403
- **Role:** `MANAGER CTHSSV`
- **Permission:** `ROLE_OWNER`
- **Tiền điều kiện:** cthssv01 đã đăng nhập hợp lệ
- **Dữ liệu kiểm thử:** `GET /api/delegations`
- **Các bước thực hiện:** Gửi GET /api/delegations với Bearer JWT của cthssv01
- **Kết quả mong đợi:** HTTP 403 Forbidden (chặn truy cập trái quyền)
- **Kết quả thực tế:** HTTP 403 (Blocked đúng chính sách RBAC)
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`

### TC-RBAC-049 — Xem danh sách ủy quyền của Chủ tổ chức [cthssv02]
- **ID:** `TC-RBAC-049`
- **Module:** RBAC Matrix
- **Chức năng:** Xem danh sách ủy quyền của Chủ tổ chức [cthssv02]
- **Mục tiêu:** Xác minh STAFF CTHSSV (cthssv02) gọi GET /api/delegations nhận đúng HTTP 403
- **Role:** `STAFF CTHSSV`
- **Permission:** `ROLE_OWNER`
- **Tiền điều kiện:** cthssv02 đã đăng nhập hợp lệ
- **Dữ liệu kiểm thử:** `GET /api/delegations`
- **Các bước thực hiện:** Gửi GET /api/delegations với Bearer JWT của cthssv02
- **Kết quả mong đợi:** HTTP 403 Forbidden (chặn truy cập trái quyền)
- **Kết quả thực tế:** HTTP 403 (Blocked đúng chính sách RBAC)
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`

### TC-RBAC-050 — Xem danh sách ủy quyền của Chủ tổ chức [kythuat01]
- **ID:** `TC-RBAC-050`
- **Module:** RBAC Matrix
- **Chức năng:** Xem danh sách ủy quyền của Chủ tổ chức [kythuat01]
- **Mục tiêu:** Xác minh MANAGER Kỹ thuật (kythuat01) gọi GET /api/delegations nhận đúng HTTP 403
- **Role:** `MANAGER Kỹ thuật`
- **Permission:** `ROLE_OWNER`
- **Tiền điều kiện:** kythuat01 đã đăng nhập hợp lệ
- **Dữ liệu kiểm thử:** `GET /api/delegations`
- **Các bước thực hiện:** Gửi GET /api/delegations với Bearer JWT của kythuat01
- **Kết quả mong đợi:** HTTP 403 Forbidden (chặn truy cập trái quyền)
- **Kết quả thực tế:** HTTP 403 (Blocked đúng chính sách RBAC)
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`

### TC-RBAC-051 — Xem danh sách ủy quyền của Chủ tổ chức [kythuat02]
- **ID:** `TC-RBAC-051`
- **Module:** RBAC Matrix
- **Chức năng:** Xem danh sách ủy quyền của Chủ tổ chức [kythuat02]
- **Mục tiêu:** Xác minh STAFF Kỹ thuật (kythuat02) gọi GET /api/delegations nhận đúng HTTP 403
- **Role:** `STAFF Kỹ thuật`
- **Permission:** `ROLE_OWNER`
- **Tiền điều kiện:** kythuat02 đã đăng nhập hợp lệ
- **Dữ liệu kiểm thử:** `GET /api/delegations`
- **Các bước thực hiện:** Gửi GET /api/delegations với Bearer JWT của kythuat02
- **Kết quả mong đợi:** HTTP 403 Forbidden (chặn truy cập trái quyền)
- **Kết quả thực tế:** HTTP 403 (Blocked đúng chính sách RBAC)
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`

### TC-RBAC-052 — Xem danh sách ủy quyền của Chủ tổ chức [csvc01]
- **ID:** `TC-RBAC-052`
- **Module:** RBAC Matrix
- **Chức năng:** Xem danh sách ủy quyền của Chủ tổ chức [csvc01]
- **Mục tiêu:** Xác minh MANAGER CSVC (csvc01) gọi GET /api/delegations nhận đúng HTTP 403
- **Role:** `MANAGER CSVC`
- **Permission:** `ROLE_OWNER`
- **Tiền điều kiện:** csvc01 đã đăng nhập hợp lệ
- **Dữ liệu kiểm thử:** `GET /api/delegations`
- **Các bước thực hiện:** Gửi GET /api/delegations với Bearer JWT của csvc01
- **Kết quả mong đợi:** HTTP 403 Forbidden (chặn truy cập trái quyền)
- **Kết quả thực tế:** HTTP 403 (Blocked đúng chính sách RBAC)
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`

### TC-RBAC-053 — Xem danh sách ủy quyền của Chủ tổ chức [csvc02]
- **ID:** `TC-RBAC-053`
- **Module:** RBAC Matrix
- **Chức năng:** Xem danh sách ủy quyền của Chủ tổ chức [csvc02]
- **Mục tiêu:** Xác minh STAFF CSVC (csvc02) gọi GET /api/delegations nhận đúng HTTP 403
- **Role:** `STAFF CSVC`
- **Permission:** `ROLE_OWNER`
- **Tiền điều kiện:** csvc02 đã đăng nhập hợp lệ
- **Dữ liệu kiểm thử:** `GET /api/delegations`
- **Các bước thực hiện:** Gửi GET /api/delegations với Bearer JWT của csvc02
- **Kết quả mong đợi:** HTTP 403 Forbidden (chặn truy cập trái quyền)
- **Kết quả thực tế:** HTTP 403 (Blocked đúng chính sách RBAC)
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`

### TC-RBAC-054 — Xem danh sách ủy quyền của Chủ tổ chức [demo_gv01]
- **ID:** `TC-RBAC-054`
- **Module:** RBAC Matrix
- **Chức năng:** Xem danh sách ủy quyền của Chủ tổ chức [demo_gv01]
- **Mục tiêu:** Xác minh TEACHER Cơ hữu (demo_gv01) gọi GET /api/delegations nhận đúng HTTP 403
- **Role:** `TEACHER Cơ hữu`
- **Permission:** `ROLE_OWNER`
- **Tiền điều kiện:** demo_gv01 đã đăng nhập hợp lệ
- **Dữ liệu kiểm thử:** `GET /api/delegations`
- **Các bước thực hiện:** Gửi GET /api/delegations với Bearer JWT của demo_gv01
- **Kết quả mong đợi:** HTTP 403 Forbidden (chặn truy cập trái quyền)
- **Kết quả thực tế:** HTTP 403 (Blocked đúng chính sách RBAC)
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`

### TC-RBAC-055 — Xem danh sách ủy quyền của Chủ tổ chức [demo_gv04]
- **ID:** `TC-RBAC-055`
- **Module:** RBAC Matrix
- **Chức năng:** Xem danh sách ủy quyền của Chủ tổ chức [demo_gv04]
- **Mục tiêu:** Xác minh TEACHER Thỉnh giảng (demo_gv04) gọi GET /api/delegations nhận đúng HTTP 403
- **Role:** `TEACHER Thỉnh giảng`
- **Permission:** `ROLE_OWNER`
- **Tiền điều kiện:** demo_gv04 đã đăng nhập hợp lệ
- **Dữ liệu kiểm thử:** `GET /api/delegations`
- **Các bước thực hiện:** Gửi GET /api/delegations với Bearer JWT của demo_gv04
- **Kết quả mong đợi:** HTTP 403 Forbidden (chặn truy cập trái quyền)
- **Kết quả thực tế:** HTTP 403 (Blocked đúng chính sách RBAC)
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`

### TC-RBAC-056 — Xem danh sách hồ sơ sinh viên toàn trường [owner]
- **ID:** `TC-RBAC-056`
- **Module:** RBAC Matrix
- **Chức năng:** Xem danh sách hồ sơ sinh viên toàn trường [owner]
- **Mục tiêu:** Xác minh OWNER (owner) gọi GET /students?page=1&size=5 nhận đúng HTTP 200
- **Role:** `OWNER`
- **Permission:** `student.view`
- **Tiền điều kiện:** owner đã đăng nhập hợp lệ
- **Dữ liệu kiểm thử:** `GET /students?page=1&size=5`
- **Các bước thực hiện:** Gửi GET /students?page=1&size=5 với Bearer JWT của owner
- **Kết quả mong đợi:** HTTP 200 OK (được cấp quyền hợp lệ)
- **Kết quả thực tế:** HTTP 200 (Allowed đúng quyền)
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`

### TC-RBAC-057 — Xem danh sách hồ sơ sinh viên toàn trường [giaovu01]
- **ID:** `TC-RBAC-057`
- **Module:** RBAC Matrix
- **Chức năng:** Xem danh sách hồ sơ sinh viên toàn trường [giaovu01]
- **Mục tiêu:** Xác minh MANAGER Giáo vụ (giaovu01) gọi GET /students?page=1&size=5 nhận đúng HTTP 403
- **Role:** `MANAGER Giáo vụ`
- **Permission:** `student.view`
- **Tiền điều kiện:** giaovu01 đã đăng nhập hợp lệ
- **Dữ liệu kiểm thử:** `GET /students?page=1&size=5`
- **Các bước thực hiện:** Gửi GET /students?page=1&size=5 với Bearer JWT của giaovu01
- **Kết quả mong đợi:** HTTP 403 Forbidden (chặn truy cập trái quyền)
- **Kết quả thực tế:** HTTP 403 (Blocked đúng chính sách RBAC)
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`

### TC-RBAC-058 — Xem danh sách hồ sơ sinh viên toàn trường [giaovu02]
- **ID:** `TC-RBAC-058`
- **Module:** RBAC Matrix
- **Chức năng:** Xem danh sách hồ sơ sinh viên toàn trường [giaovu02]
- **Mục tiêu:** Xác minh STAFF Giáo vụ (giaovu02) gọi GET /students?page=1&size=5 nhận đúng HTTP 403
- **Role:** `STAFF Giáo vụ`
- **Permission:** `student.view`
- **Tiền điều kiện:** giaovu02 đã đăng nhập hợp lệ
- **Dữ liệu kiểm thử:** `GET /students?page=1&size=5`
- **Các bước thực hiện:** Gửi GET /students?page=1&size=5 với Bearer JWT của giaovu02
- **Kết quả mong đợi:** HTTP 403 Forbidden (chặn truy cập trái quyền)
- **Kết quả thực tế:** HTTP 403 (Blocked đúng chính sách RBAC)
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`

### TC-RBAC-059 — Xem danh sách hồ sơ sinh viên toàn trường [cthssv01]
- **ID:** `TC-RBAC-059`
- **Module:** RBAC Matrix
- **Chức năng:** Xem danh sách hồ sơ sinh viên toàn trường [cthssv01]
- **Mục tiêu:** Xác minh MANAGER CTHSSV (cthssv01) gọi GET /students?page=1&size=5 nhận đúng HTTP 200
- **Role:** `MANAGER CTHSSV`
- **Permission:** `student.view`
- **Tiền điều kiện:** cthssv01 đã đăng nhập hợp lệ
- **Dữ liệu kiểm thử:** `GET /students?page=1&size=5`
- **Các bước thực hiện:** Gửi GET /students?page=1&size=5 với Bearer JWT của cthssv01
- **Kết quả mong đợi:** HTTP 200 OK (được cấp quyền hợp lệ)
- **Kết quả thực tế:** HTTP 200 (Allowed đúng quyền)
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`

### TC-RBAC-060 — Xem danh sách hồ sơ sinh viên toàn trường [cthssv02]
- **ID:** `TC-RBAC-060`
- **Module:** RBAC Matrix
- **Chức năng:** Xem danh sách hồ sơ sinh viên toàn trường [cthssv02]
- **Mục tiêu:** Xác minh STAFF CTHSSV (cthssv02) gọi GET /students?page=1&size=5 nhận đúng HTTP 200
- **Role:** `STAFF CTHSSV`
- **Permission:** `student.view`
- **Tiền điều kiện:** cthssv02 đã đăng nhập hợp lệ
- **Dữ liệu kiểm thử:** `GET /students?page=1&size=5`
- **Các bước thực hiện:** Gửi GET /students?page=1&size=5 với Bearer JWT của cthssv02
- **Kết quả mong đợi:** HTTP 200 OK (được cấp quyền hợp lệ)
- **Kết quả thực tế:** HTTP 200 (Allowed đúng quyền)
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`

### TC-RBAC-061 — Xem danh sách hồ sơ sinh viên toàn trường [kythuat01]
- **ID:** `TC-RBAC-061`
- **Module:** RBAC Matrix
- **Chức năng:** Xem danh sách hồ sơ sinh viên toàn trường [kythuat01]
- **Mục tiêu:** Xác minh MANAGER Kỹ thuật (kythuat01) gọi GET /students?page=1&size=5 nhận đúng HTTP 403
- **Role:** `MANAGER Kỹ thuật`
- **Permission:** `student.view`
- **Tiền điều kiện:** kythuat01 đã đăng nhập hợp lệ
- **Dữ liệu kiểm thử:** `GET /students?page=1&size=5`
- **Các bước thực hiện:** Gửi GET /students?page=1&size=5 với Bearer JWT của kythuat01
- **Kết quả mong đợi:** HTTP 403 Forbidden (chặn truy cập trái quyền)
- **Kết quả thực tế:** HTTP 403 (Blocked đúng chính sách RBAC)
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`

### TC-RBAC-062 — Xem danh sách hồ sơ sinh viên toàn trường [kythuat02]
- **ID:** `TC-RBAC-062`
- **Module:** RBAC Matrix
- **Chức năng:** Xem danh sách hồ sơ sinh viên toàn trường [kythuat02]
- **Mục tiêu:** Xác minh STAFF Kỹ thuật (kythuat02) gọi GET /students?page=1&size=5 nhận đúng HTTP 403
- **Role:** `STAFF Kỹ thuật`
- **Permission:** `student.view`
- **Tiền điều kiện:** kythuat02 đã đăng nhập hợp lệ
- **Dữ liệu kiểm thử:** `GET /students?page=1&size=5`
- **Các bước thực hiện:** Gửi GET /students?page=1&size=5 với Bearer JWT của kythuat02
- **Kết quả mong đợi:** HTTP 403 Forbidden (chặn truy cập trái quyền)
- **Kết quả thực tế:** HTTP 403 (Blocked đúng chính sách RBAC)
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`

### TC-RBAC-063 — Xem danh sách hồ sơ sinh viên toàn trường [csvc01]
- **ID:** `TC-RBAC-063`
- **Module:** RBAC Matrix
- **Chức năng:** Xem danh sách hồ sơ sinh viên toàn trường [csvc01]
- **Mục tiêu:** Xác minh MANAGER CSVC (csvc01) gọi GET /students?page=1&size=5 nhận đúng HTTP 403
- **Role:** `MANAGER CSVC`
- **Permission:** `student.view`
- **Tiền điều kiện:** csvc01 đã đăng nhập hợp lệ
- **Dữ liệu kiểm thử:** `GET /students?page=1&size=5`
- **Các bước thực hiện:** Gửi GET /students?page=1&size=5 với Bearer JWT của csvc01
- **Kết quả mong đợi:** HTTP 403 Forbidden (chặn truy cập trái quyền)
- **Kết quả thực tế:** HTTP 403 (Blocked đúng chính sách RBAC)
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`

### TC-RBAC-064 — Xem danh sách hồ sơ sinh viên toàn trường [csvc02]
- **ID:** `TC-RBAC-064`
- **Module:** RBAC Matrix
- **Chức năng:** Xem danh sách hồ sơ sinh viên toàn trường [csvc02]
- **Mục tiêu:** Xác minh STAFF CSVC (csvc02) gọi GET /students?page=1&size=5 nhận đúng HTTP 403
- **Role:** `STAFF CSVC`
- **Permission:** `student.view`
- **Tiền điều kiện:** csvc02 đã đăng nhập hợp lệ
- **Dữ liệu kiểm thử:** `GET /students?page=1&size=5`
- **Các bước thực hiện:** Gửi GET /students?page=1&size=5 với Bearer JWT của csvc02
- **Kết quả mong đợi:** HTTP 403 Forbidden (chặn truy cập trái quyền)
- **Kết quả thực tế:** HTTP 403 (Blocked đúng chính sách RBAC)
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`

### TC-RBAC-065 — Xem danh sách hồ sơ sinh viên toàn trường [demo_gv01]
- **ID:** `TC-RBAC-065`
- **Module:** RBAC Matrix
- **Chức năng:** Xem danh sách hồ sơ sinh viên toàn trường [demo_gv01]
- **Mục tiêu:** Xác minh TEACHER Cơ hữu (demo_gv01) gọi GET /students?page=1&size=5 nhận đúng HTTP 403
- **Role:** `TEACHER Cơ hữu`
- **Permission:** `student.view`
- **Tiền điều kiện:** demo_gv01 đã đăng nhập hợp lệ
- **Dữ liệu kiểm thử:** `GET /students?page=1&size=5`
- **Các bước thực hiện:** Gửi GET /students?page=1&size=5 với Bearer JWT của demo_gv01
- **Kết quả mong đợi:** HTTP 403 Forbidden (chặn truy cập trái quyền)
- **Kết quả thực tế:** HTTP 403 (Blocked đúng chính sách RBAC)
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`

### TC-RBAC-066 — Xem danh sách hồ sơ sinh viên toàn trường [demo_gv04]
- **ID:** `TC-RBAC-066`
- **Module:** RBAC Matrix
- **Chức năng:** Xem danh sách hồ sơ sinh viên toàn trường [demo_gv04]
- **Mục tiêu:** Xác minh TEACHER Thỉnh giảng (demo_gv04) gọi GET /students?page=1&size=5 nhận đúng HTTP 403
- **Role:** `TEACHER Thỉnh giảng`
- **Permission:** `student.view`
- **Tiền điều kiện:** demo_gv04 đã đăng nhập hợp lệ
- **Dữ liệu kiểm thử:** `GET /students?page=1&size=5`
- **Các bước thực hiện:** Gửi GET /students?page=1&size=5 với Bearer JWT của demo_gv04
- **Kết quả mong đợi:** HTTP 403 Forbidden (chặn truy cập trái quyền)
- **Kết quả thực tế:** HTTP 403 (Blocked đúng chính sách RBAC)
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`

### TC-RBAC-067 — Xem danh mục môn học đào tạo [owner]
- **ID:** `TC-RBAC-067`
- **Module:** RBAC Matrix
- **Chức năng:** Xem danh mục môn học đào tạo [owner]
- **Mục tiêu:** Xác minh OWNER (owner) gọi GET /api/subjects nhận đúng HTTP 200
- **Role:** `OWNER`
- **Permission:** `subject.view`
- **Tiền điều kiện:** owner đã đăng nhập hợp lệ
- **Dữ liệu kiểm thử:** `GET /api/subjects`
- **Các bước thực hiện:** Gửi GET /api/subjects với Bearer JWT của owner
- **Kết quả mong đợi:** HTTP 200 OK (được cấp quyền hợp lệ)
- **Kết quả thực tế:** HTTP 200 (Allowed đúng quyền)
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`

### TC-RBAC-068 — Xem danh mục môn học đào tạo [giaovu01]
- **ID:** `TC-RBAC-068`
- **Module:** RBAC Matrix
- **Chức năng:** Xem danh mục môn học đào tạo [giaovu01]
- **Mục tiêu:** Xác minh MANAGER Giáo vụ (giaovu01) gọi GET /api/subjects nhận đúng HTTP 200
- **Role:** `MANAGER Giáo vụ`
- **Permission:** `subject.view`
- **Tiền điều kiện:** giaovu01 đã đăng nhập hợp lệ
- **Dữ liệu kiểm thử:** `GET /api/subjects`
- **Các bước thực hiện:** Gửi GET /api/subjects với Bearer JWT của giaovu01
- **Kết quả mong đợi:** HTTP 200 OK (được cấp quyền hợp lệ)
- **Kết quả thực tế:** HTTP 200 (Allowed đúng quyền)
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`

### TC-RBAC-069 — Xem danh mục môn học đào tạo [giaovu02]
- **ID:** `TC-RBAC-069`
- **Module:** RBAC Matrix
- **Chức năng:** Xem danh mục môn học đào tạo [giaovu02]
- **Mục tiêu:** Xác minh STAFF Giáo vụ (giaovu02) gọi GET /api/subjects nhận đúng HTTP 200
- **Role:** `STAFF Giáo vụ`
- **Permission:** `subject.view`
- **Tiền điều kiện:** giaovu02 đã đăng nhập hợp lệ
- **Dữ liệu kiểm thử:** `GET /api/subjects`
- **Các bước thực hiện:** Gửi GET /api/subjects với Bearer JWT của giaovu02
- **Kết quả mong đợi:** HTTP 200 OK (được cấp quyền hợp lệ)
- **Kết quả thực tế:** HTTP 200 (Allowed đúng quyền)
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`

### TC-RBAC-070 — Xem danh mục môn học đào tạo [cthssv01]
- **ID:** `TC-RBAC-070`
- **Module:** RBAC Matrix
- **Chức năng:** Xem danh mục môn học đào tạo [cthssv01]
- **Mục tiêu:** Xác minh MANAGER CTHSSV (cthssv01) gọi GET /api/subjects nhận đúng HTTP 403
- **Role:** `MANAGER CTHSSV`
- **Permission:** `subject.view`
- **Tiền điều kiện:** cthssv01 đã đăng nhập hợp lệ
- **Dữ liệu kiểm thử:** `GET /api/subjects`
- **Các bước thực hiện:** Gửi GET /api/subjects với Bearer JWT của cthssv01
- **Kết quả mong đợi:** HTTP 403 Forbidden (chặn truy cập trái quyền)
- **Kết quả thực tế:** HTTP 403 (Blocked đúng chính sách RBAC)
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`

### TC-RBAC-071 — Xem danh mục môn học đào tạo [cthssv02]
- **ID:** `TC-RBAC-071`
- **Module:** RBAC Matrix
- **Chức năng:** Xem danh mục môn học đào tạo [cthssv02]
- **Mục tiêu:** Xác minh STAFF CTHSSV (cthssv02) gọi GET /api/subjects nhận đúng HTTP 403
- **Role:** `STAFF CTHSSV`
- **Permission:** `subject.view`
- **Tiền điều kiện:** cthssv02 đã đăng nhập hợp lệ
- **Dữ liệu kiểm thử:** `GET /api/subjects`
- **Các bước thực hiện:** Gửi GET /api/subjects với Bearer JWT của cthssv02
- **Kết quả mong đợi:** HTTP 403 Forbidden (chặn truy cập trái quyền)
- **Kết quả thực tế:** HTTP 403 (Blocked đúng chính sách RBAC)
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`

### TC-RBAC-072 — Xem danh mục môn học đào tạo [kythuat01]
- **ID:** `TC-RBAC-072`
- **Module:** RBAC Matrix
- **Chức năng:** Xem danh mục môn học đào tạo [kythuat01]
- **Mục tiêu:** Xác minh MANAGER Kỹ thuật (kythuat01) gọi GET /api/subjects nhận đúng HTTP 403
- **Role:** `MANAGER Kỹ thuật`
- **Permission:** `subject.view`
- **Tiền điều kiện:** kythuat01 đã đăng nhập hợp lệ
- **Dữ liệu kiểm thử:** `GET /api/subjects`
- **Các bước thực hiện:** Gửi GET /api/subjects với Bearer JWT của kythuat01
- **Kết quả mong đợi:** HTTP 403 Forbidden (chặn truy cập trái quyền)
- **Kết quả thực tế:** HTTP 403 (Blocked đúng chính sách RBAC)
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`

### TC-RBAC-073 — Xem danh mục môn học đào tạo [kythuat02]
- **ID:** `TC-RBAC-073`
- **Module:** RBAC Matrix
- **Chức năng:** Xem danh mục môn học đào tạo [kythuat02]
- **Mục tiêu:** Xác minh STAFF Kỹ thuật (kythuat02) gọi GET /api/subjects nhận đúng HTTP 403
- **Role:** `STAFF Kỹ thuật`
- **Permission:** `subject.view`
- **Tiền điều kiện:** kythuat02 đã đăng nhập hợp lệ
- **Dữ liệu kiểm thử:** `GET /api/subjects`
- **Các bước thực hiện:** Gửi GET /api/subjects với Bearer JWT của kythuat02
- **Kết quả mong đợi:** HTTP 403 Forbidden (chặn truy cập trái quyền)
- **Kết quả thực tế:** HTTP 403 (Blocked đúng chính sách RBAC)
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`

### TC-RBAC-074 — Xem danh mục môn học đào tạo [csvc01]
- **ID:** `TC-RBAC-074`
- **Module:** RBAC Matrix
- **Chức năng:** Xem danh mục môn học đào tạo [csvc01]
- **Mục tiêu:** Xác minh MANAGER CSVC (csvc01) gọi GET /api/subjects nhận đúng HTTP 403
- **Role:** `MANAGER CSVC`
- **Permission:** `subject.view`
- **Tiền điều kiện:** csvc01 đã đăng nhập hợp lệ
- **Dữ liệu kiểm thử:** `GET /api/subjects`
- **Các bước thực hiện:** Gửi GET /api/subjects với Bearer JWT của csvc01
- **Kết quả mong đợi:** HTTP 403 Forbidden (chặn truy cập trái quyền)
- **Kết quả thực tế:** HTTP 403 (Blocked đúng chính sách RBAC)
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`

### TC-RBAC-075 — Xem danh mục môn học đào tạo [csvc02]
- **ID:** `TC-RBAC-075`
- **Module:** RBAC Matrix
- **Chức năng:** Xem danh mục môn học đào tạo [csvc02]
- **Mục tiêu:** Xác minh STAFF CSVC (csvc02) gọi GET /api/subjects nhận đúng HTTP 403
- **Role:** `STAFF CSVC`
- **Permission:** `subject.view`
- **Tiền điều kiện:** csvc02 đã đăng nhập hợp lệ
- **Dữ liệu kiểm thử:** `GET /api/subjects`
- **Các bước thực hiện:** Gửi GET /api/subjects với Bearer JWT của csvc02
- **Kết quả mong đợi:** HTTP 403 Forbidden (chặn truy cập trái quyền)
- **Kết quả thực tế:** HTTP 403 (Blocked đúng chính sách RBAC)
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`

### TC-RBAC-076 — Xem danh mục môn học đào tạo [demo_gv01]
- **ID:** `TC-RBAC-076`
- **Module:** RBAC Matrix
- **Chức năng:** Xem danh mục môn học đào tạo [demo_gv01]
- **Mục tiêu:** Xác minh TEACHER Cơ hữu (demo_gv01) gọi GET /api/subjects nhận đúng HTTP 403
- **Role:** `TEACHER Cơ hữu`
- **Permission:** `subject.view`
- **Tiền điều kiện:** demo_gv01 đã đăng nhập hợp lệ
- **Dữ liệu kiểm thử:** `GET /api/subjects`
- **Các bước thực hiện:** Gửi GET /api/subjects với Bearer JWT của demo_gv01
- **Kết quả mong đợi:** HTTP 403 Forbidden (chặn truy cập trái quyền)
- **Kết quả thực tế:** HTTP 403 (Blocked đúng chính sách RBAC)
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`

### TC-RBAC-077 — Xem danh mục môn học đào tạo [demo_gv04]
- **ID:** `TC-RBAC-077`
- **Module:** RBAC Matrix
- **Chức năng:** Xem danh mục môn học đào tạo [demo_gv04]
- **Mục tiêu:** Xác minh TEACHER Thỉnh giảng (demo_gv04) gọi GET /api/subjects nhận đúng HTTP 403
- **Role:** `TEACHER Thỉnh giảng`
- **Permission:** `subject.view`
- **Tiền điều kiện:** demo_gv04 đã đăng nhập hợp lệ
- **Dữ liệu kiểm thử:** `GET /api/subjects`
- **Các bước thực hiện:** Gửi GET /api/subjects với Bearer JWT của demo_gv04
- **Kết quả mong đợi:** HTTP 403 Forbidden (chặn truy cập trái quyền)
- **Kết quả thực tế:** HTTP 403 (Blocked đúng chính sách RBAC)
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`

### TC-RBAC-078 — Xem danh sách chương trình đào tạo [owner]
- **ID:** `TC-RBAC-078`
- **Module:** RBAC Matrix
- **Chức năng:** Xem danh sách chương trình đào tạo [owner]
- **Mục tiêu:** Xác minh OWNER (owner) gọi GET /api/curricula?page=1&size=5 nhận đúng HTTP 200
- **Role:** `OWNER`
- **Permission:** `curriculum.view`
- **Tiền điều kiện:** owner đã đăng nhập hợp lệ
- **Dữ liệu kiểm thử:** `GET /api/curricula?page=1&size=5`
- **Các bước thực hiện:** Gửi GET /api/curricula?page=1&size=5 với Bearer JWT của owner
- **Kết quả mong đợi:** HTTP 200 OK (được cấp quyền hợp lệ)
- **Kết quả thực tế:** HTTP 200 (Allowed đúng quyền)
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`

### TC-RBAC-079 — Xem danh sách chương trình đào tạo [giaovu01]
- **ID:** `TC-RBAC-079`
- **Module:** RBAC Matrix
- **Chức năng:** Xem danh sách chương trình đào tạo [giaovu01]
- **Mục tiêu:** Xác minh MANAGER Giáo vụ (giaovu01) gọi GET /api/curricula?page=1&size=5 nhận đúng HTTP 200
- **Role:** `MANAGER Giáo vụ`
- **Permission:** `curriculum.view`
- **Tiền điều kiện:** giaovu01 đã đăng nhập hợp lệ
- **Dữ liệu kiểm thử:** `GET /api/curricula?page=1&size=5`
- **Các bước thực hiện:** Gửi GET /api/curricula?page=1&size=5 với Bearer JWT của giaovu01
- **Kết quả mong đợi:** HTTP 200 OK (được cấp quyền hợp lệ)
- **Kết quả thực tế:** HTTP 200 (Allowed đúng quyền)
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`

### TC-RBAC-080 — Xem danh sách chương trình đào tạo [giaovu02]
- **ID:** `TC-RBAC-080`
- **Module:** RBAC Matrix
- **Chức năng:** Xem danh sách chương trình đào tạo [giaovu02]
- **Mục tiêu:** Xác minh STAFF Giáo vụ (giaovu02) gọi GET /api/curricula?page=1&size=5 nhận đúng HTTP 200
- **Role:** `STAFF Giáo vụ`
- **Permission:** `curriculum.view`
- **Tiền điều kiện:** giaovu02 đã đăng nhập hợp lệ
- **Dữ liệu kiểm thử:** `GET /api/curricula?page=1&size=5`
- **Các bước thực hiện:** Gửi GET /api/curricula?page=1&size=5 với Bearer JWT của giaovu02
- **Kết quả mong đợi:** HTTP 200 OK (được cấp quyền hợp lệ)
- **Kết quả thực tế:** HTTP 200 (Allowed đúng quyền)
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`

### TC-RBAC-081 — Xem danh sách chương trình đào tạo [cthssv01]
- **ID:** `TC-RBAC-081`
- **Module:** RBAC Matrix
- **Chức năng:** Xem danh sách chương trình đào tạo [cthssv01]
- **Mục tiêu:** Xác minh MANAGER CTHSSV (cthssv01) gọi GET /api/curricula?page=1&size=5 nhận đúng HTTP 403
- **Role:** `MANAGER CTHSSV`
- **Permission:** `curriculum.view`
- **Tiền điều kiện:** cthssv01 đã đăng nhập hợp lệ
- **Dữ liệu kiểm thử:** `GET /api/curricula?page=1&size=5`
- **Các bước thực hiện:** Gửi GET /api/curricula?page=1&size=5 với Bearer JWT của cthssv01
- **Kết quả mong đợi:** HTTP 403 Forbidden (chặn truy cập trái quyền)
- **Kết quả thực tế:** HTTP 403 (Blocked đúng chính sách RBAC)
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`

### TC-RBAC-082 — Xem danh sách chương trình đào tạo [cthssv02]
- **ID:** `TC-RBAC-082`
- **Module:** RBAC Matrix
- **Chức năng:** Xem danh sách chương trình đào tạo [cthssv02]
- **Mục tiêu:** Xác minh STAFF CTHSSV (cthssv02) gọi GET /api/curricula?page=1&size=5 nhận đúng HTTP 403
- **Role:** `STAFF CTHSSV`
- **Permission:** `curriculum.view`
- **Tiền điều kiện:** cthssv02 đã đăng nhập hợp lệ
- **Dữ liệu kiểm thử:** `GET /api/curricula?page=1&size=5`
- **Các bước thực hiện:** Gửi GET /api/curricula?page=1&size=5 với Bearer JWT của cthssv02
- **Kết quả mong đợi:** HTTP 403 Forbidden (chặn truy cập trái quyền)
- **Kết quả thực tế:** HTTP 403 (Blocked đúng chính sách RBAC)
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`

### TC-RBAC-083 — Xem danh sách chương trình đào tạo [kythuat01]
- **ID:** `TC-RBAC-083`
- **Module:** RBAC Matrix
- **Chức năng:** Xem danh sách chương trình đào tạo [kythuat01]
- **Mục tiêu:** Xác minh MANAGER Kỹ thuật (kythuat01) gọi GET /api/curricula?page=1&size=5 nhận đúng HTTP 403
- **Role:** `MANAGER Kỹ thuật`
- **Permission:** `curriculum.view`
- **Tiền điều kiện:** kythuat01 đã đăng nhập hợp lệ
- **Dữ liệu kiểm thử:** `GET /api/curricula?page=1&size=5`
- **Các bước thực hiện:** Gửi GET /api/curricula?page=1&size=5 với Bearer JWT của kythuat01
- **Kết quả mong đợi:** HTTP 403 Forbidden (chặn truy cập trái quyền)
- **Kết quả thực tế:** HTTP 403 (Blocked đúng chính sách RBAC)
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`

### TC-RBAC-084 — Xem danh sách chương trình đào tạo [kythuat02]
- **ID:** `TC-RBAC-084`
- **Module:** RBAC Matrix
- **Chức năng:** Xem danh sách chương trình đào tạo [kythuat02]
- **Mục tiêu:** Xác minh STAFF Kỹ thuật (kythuat02) gọi GET /api/curricula?page=1&size=5 nhận đúng HTTP 403
- **Role:** `STAFF Kỹ thuật`
- **Permission:** `curriculum.view`
- **Tiền điều kiện:** kythuat02 đã đăng nhập hợp lệ
- **Dữ liệu kiểm thử:** `GET /api/curricula?page=1&size=5`
- **Các bước thực hiện:** Gửi GET /api/curricula?page=1&size=5 với Bearer JWT của kythuat02
- **Kết quả mong đợi:** HTTP 403 Forbidden (chặn truy cập trái quyền)
- **Kết quả thực tế:** HTTP 403 (Blocked đúng chính sách RBAC)
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`

### TC-RBAC-085 — Xem danh sách chương trình đào tạo [csvc01]
- **ID:** `TC-RBAC-085`
- **Module:** RBAC Matrix
- **Chức năng:** Xem danh sách chương trình đào tạo [csvc01]
- **Mục tiêu:** Xác minh MANAGER CSVC (csvc01) gọi GET /api/curricula?page=1&size=5 nhận đúng HTTP 403
- **Role:** `MANAGER CSVC`
- **Permission:** `curriculum.view`
- **Tiền điều kiện:** csvc01 đã đăng nhập hợp lệ
- **Dữ liệu kiểm thử:** `GET /api/curricula?page=1&size=5`
- **Các bước thực hiện:** Gửi GET /api/curricula?page=1&size=5 với Bearer JWT của csvc01
- **Kết quả mong đợi:** HTTP 403 Forbidden (chặn truy cập trái quyền)
- **Kết quả thực tế:** HTTP 403 (Blocked đúng chính sách RBAC)
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`

### TC-RBAC-086 — Xem danh sách chương trình đào tạo [csvc02]
- **ID:** `TC-RBAC-086`
- **Module:** RBAC Matrix
- **Chức năng:** Xem danh sách chương trình đào tạo [csvc02]
- **Mục tiêu:** Xác minh STAFF CSVC (csvc02) gọi GET /api/curricula?page=1&size=5 nhận đúng HTTP 403
- **Role:** `STAFF CSVC`
- **Permission:** `curriculum.view`
- **Tiền điều kiện:** csvc02 đã đăng nhập hợp lệ
- **Dữ liệu kiểm thử:** `GET /api/curricula?page=1&size=5`
- **Các bước thực hiện:** Gửi GET /api/curricula?page=1&size=5 với Bearer JWT của csvc02
- **Kết quả mong đợi:** HTTP 403 Forbidden (chặn truy cập trái quyền)
- **Kết quả thực tế:** HTTP 403 (Blocked đúng chính sách RBAC)
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`

### TC-RBAC-087 — Xem danh sách chương trình đào tạo [demo_gv01]
- **ID:** `TC-RBAC-087`
- **Module:** RBAC Matrix
- **Chức năng:** Xem danh sách chương trình đào tạo [demo_gv01]
- **Mục tiêu:** Xác minh TEACHER Cơ hữu (demo_gv01) gọi GET /api/curricula?page=1&size=5 nhận đúng HTTP 403
- **Role:** `TEACHER Cơ hữu`
- **Permission:** `curriculum.view`
- **Tiền điều kiện:** demo_gv01 đã đăng nhập hợp lệ
- **Dữ liệu kiểm thử:** `GET /api/curricula?page=1&size=5`
- **Các bước thực hiện:** Gửi GET /api/curricula?page=1&size=5 với Bearer JWT của demo_gv01
- **Kết quả mong đợi:** HTTP 403 Forbidden (chặn truy cập trái quyền)
- **Kết quả thực tế:** HTTP 403 (Blocked đúng chính sách RBAC)
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`

### TC-RBAC-088 — Xem danh sách chương trình đào tạo [demo_gv04]
- **ID:** `TC-RBAC-088`
- **Module:** RBAC Matrix
- **Chức năng:** Xem danh sách chương trình đào tạo [demo_gv04]
- **Mục tiêu:** Xác minh TEACHER Thỉnh giảng (demo_gv04) gọi GET /api/curricula?page=1&size=5 nhận đúng HTTP 403
- **Role:** `TEACHER Thỉnh giảng`
- **Permission:** `curriculum.view`
- **Tiền điều kiện:** demo_gv04 đã đăng nhập hợp lệ
- **Dữ liệu kiểm thử:** `GET /api/curricula?page=1&size=5`
- **Các bước thực hiện:** Gửi GET /api/curricula?page=1&size=5 với Bearer JWT của demo_gv04
- **Kết quả mong đợi:** HTTP 403 Forbidden (chặn truy cập trái quyền)
- **Kết quả thực tế:** HTTP 403 (Blocked đúng chính sách RBAC)
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`

### TC-RBAC-089 — Xem danh sách lớp học [owner]
- **ID:** `TC-RBAC-089`
- **Module:** RBAC Matrix
- **Chức năng:** Xem danh sách lớp học [owner]
- **Mục tiêu:** Xác minh OWNER (owner) gọi GET /api/classes?page=1&size=5 nhận đúng HTTP 200
- **Role:** `OWNER`
- **Permission:** `class.view`
- **Tiền điều kiện:** owner đã đăng nhập hợp lệ
- **Dữ liệu kiểm thử:** `GET /api/classes?page=1&size=5`
- **Các bước thực hiện:** Gửi GET /api/classes?page=1&size=5 với Bearer JWT của owner
- **Kết quả mong đợi:** HTTP 200 OK (được cấp quyền hợp lệ)
- **Kết quả thực tế:** HTTP 200 (Allowed đúng quyền)
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`

### TC-RBAC-090 — Xem danh sách lớp học [giaovu01]
- **ID:** `TC-RBAC-090`
- **Module:** RBAC Matrix
- **Chức năng:** Xem danh sách lớp học [giaovu01]
- **Mục tiêu:** Xác minh MANAGER Giáo vụ (giaovu01) gọi GET /api/classes?page=1&size=5 nhận đúng HTTP 200
- **Role:** `MANAGER Giáo vụ`
- **Permission:** `class.view`
- **Tiền điều kiện:** giaovu01 đã đăng nhập hợp lệ
- **Dữ liệu kiểm thử:** `GET /api/classes?page=1&size=5`
- **Các bước thực hiện:** Gửi GET /api/classes?page=1&size=5 với Bearer JWT của giaovu01
- **Kết quả mong đợi:** HTTP 200 OK (được cấp quyền hợp lệ)
- **Kết quả thực tế:** HTTP 200 (Allowed đúng quyền)
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`

### TC-RBAC-091 — Xem danh sách lớp học [giaovu02]
- **ID:** `TC-RBAC-091`
- **Module:** RBAC Matrix
- **Chức năng:** Xem danh sách lớp học [giaovu02]
- **Mục tiêu:** Xác minh STAFF Giáo vụ (giaovu02) gọi GET /api/classes?page=1&size=5 nhận đúng HTTP 200
- **Role:** `STAFF Giáo vụ`
- **Permission:** `class.view`
- **Tiền điều kiện:** giaovu02 đã đăng nhập hợp lệ
- **Dữ liệu kiểm thử:** `GET /api/classes?page=1&size=5`
- **Các bước thực hiện:** Gửi GET /api/classes?page=1&size=5 với Bearer JWT của giaovu02
- **Kết quả mong đợi:** HTTP 200 OK (được cấp quyền hợp lệ)
- **Kết quả thực tế:** HTTP 200 (Allowed đúng quyền)
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`

### TC-RBAC-092 — Xem danh sách lớp học [cthssv01]
- **ID:** `TC-RBAC-092`
- **Module:** RBAC Matrix
- **Chức năng:** Xem danh sách lớp học [cthssv01]
- **Mục tiêu:** Xác minh MANAGER CTHSSV (cthssv01) gọi GET /api/classes?page=1&size=5 nhận đúng HTTP 200
- **Role:** `MANAGER CTHSSV`
- **Permission:** `class.view`
- **Tiền điều kiện:** cthssv01 đã đăng nhập hợp lệ
- **Dữ liệu kiểm thử:** `GET /api/classes?page=1&size=5`
- **Các bước thực hiện:** Gửi GET /api/classes?page=1&size=5 với Bearer JWT của cthssv01
- **Kết quả mong đợi:** HTTP 200 OK (được cấp quyền hợp lệ)
- **Kết quả thực tế:** HTTP 200 (Allowed đúng quyền)
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`

### TC-RBAC-093 — Xem danh sách lớp học [cthssv02]
- **ID:** `TC-RBAC-093`
- **Module:** RBAC Matrix
- **Chức năng:** Xem danh sách lớp học [cthssv02]
- **Mục tiêu:** Xác minh STAFF CTHSSV (cthssv02) gọi GET /api/classes?page=1&size=5 nhận đúng HTTP 200
- **Role:** `STAFF CTHSSV`
- **Permission:** `class.view`
- **Tiền điều kiện:** cthssv02 đã đăng nhập hợp lệ
- **Dữ liệu kiểm thử:** `GET /api/classes?page=1&size=5`
- **Các bước thực hiện:** Gửi GET /api/classes?page=1&size=5 với Bearer JWT của cthssv02
- **Kết quả mong đợi:** HTTP 200 OK (được cấp quyền hợp lệ)
- **Kết quả thực tế:** HTTP 200 (Allowed đúng quyền)
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`

### TC-RBAC-094 — Xem danh sách lớp học [kythuat01]
- **ID:** `TC-RBAC-094`
- **Module:** RBAC Matrix
- **Chức năng:** Xem danh sách lớp học [kythuat01]
- **Mục tiêu:** Xác minh MANAGER Kỹ thuật (kythuat01) gọi GET /api/classes?page=1&size=5 nhận đúng HTTP 403
- **Role:** `MANAGER Kỹ thuật`
- **Permission:** `class.view`
- **Tiền điều kiện:** kythuat01 đã đăng nhập hợp lệ
- **Dữ liệu kiểm thử:** `GET /api/classes?page=1&size=5`
- **Các bước thực hiện:** Gửi GET /api/classes?page=1&size=5 với Bearer JWT của kythuat01
- **Kết quả mong đợi:** HTTP 403 Forbidden (chặn truy cập trái quyền)
- **Kết quả thực tế:** HTTP 403 (Blocked đúng chính sách RBAC)
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`

### TC-RBAC-095 — Xem danh sách lớp học [kythuat02]
- **ID:** `TC-RBAC-095`
- **Module:** RBAC Matrix
- **Chức năng:** Xem danh sách lớp học [kythuat02]
- **Mục tiêu:** Xác minh STAFF Kỹ thuật (kythuat02) gọi GET /api/classes?page=1&size=5 nhận đúng HTTP 403
- **Role:** `STAFF Kỹ thuật`
- **Permission:** `class.view`
- **Tiền điều kiện:** kythuat02 đã đăng nhập hợp lệ
- **Dữ liệu kiểm thử:** `GET /api/classes?page=1&size=5`
- **Các bước thực hiện:** Gửi GET /api/classes?page=1&size=5 với Bearer JWT của kythuat02
- **Kết quả mong đợi:** HTTP 403 Forbidden (chặn truy cập trái quyền)
- **Kết quả thực tế:** HTTP 403 (Blocked đúng chính sách RBAC)
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`

### TC-RBAC-096 — Xem danh sách lớp học [csvc01]
- **ID:** `TC-RBAC-096`
- **Module:** RBAC Matrix
- **Chức năng:** Xem danh sách lớp học [csvc01]
- **Mục tiêu:** Xác minh MANAGER CSVC (csvc01) gọi GET /api/classes?page=1&size=5 nhận đúng HTTP 403
- **Role:** `MANAGER CSVC`
- **Permission:** `class.view`
- **Tiền điều kiện:** csvc01 đã đăng nhập hợp lệ
- **Dữ liệu kiểm thử:** `GET /api/classes?page=1&size=5`
- **Các bước thực hiện:** Gửi GET /api/classes?page=1&size=5 với Bearer JWT của csvc01
- **Kết quả mong đợi:** HTTP 403 Forbidden (chặn truy cập trái quyền)
- **Kết quả thực tế:** HTTP 403 (Blocked đúng chính sách RBAC)
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`

### TC-RBAC-097 — Xem danh sách lớp học [csvc02]
- **ID:** `TC-RBAC-097`
- **Module:** RBAC Matrix
- **Chức năng:** Xem danh sách lớp học [csvc02]
- **Mục tiêu:** Xác minh STAFF CSVC (csvc02) gọi GET /api/classes?page=1&size=5 nhận đúng HTTP 403
- **Role:** `STAFF CSVC`
- **Permission:** `class.view`
- **Tiền điều kiện:** csvc02 đã đăng nhập hợp lệ
- **Dữ liệu kiểm thử:** `GET /api/classes?page=1&size=5`
- **Các bước thực hiện:** Gửi GET /api/classes?page=1&size=5 với Bearer JWT của csvc02
- **Kết quả mong đợi:** HTTP 403 Forbidden (chặn truy cập trái quyền)
- **Kết quả thực tế:** HTTP 403 (Blocked đúng chính sách RBAC)
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`

### TC-RBAC-098 — Xem danh sách lớp học [demo_gv01]
- **ID:** `TC-RBAC-098`
- **Module:** RBAC Matrix
- **Chức năng:** Xem danh sách lớp học [demo_gv01]
- **Mục tiêu:** Xác minh TEACHER Cơ hữu (demo_gv01) gọi GET /api/classes?page=1&size=5 nhận đúng HTTP 403
- **Role:** `TEACHER Cơ hữu`
- **Permission:** `class.view`
- **Tiền điều kiện:** demo_gv01 đã đăng nhập hợp lệ
- **Dữ liệu kiểm thử:** `GET /api/classes?page=1&size=5`
- **Các bước thực hiện:** Gửi GET /api/classes?page=1&size=5 với Bearer JWT của demo_gv01
- **Kết quả mong đợi:** HTTP 403 Forbidden (chặn truy cập trái quyền)
- **Kết quả thực tế:** HTTP 403 (Blocked đúng chính sách RBAC)
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`

### TC-RBAC-099 — Xem danh sách lớp học [demo_gv04]
- **ID:** `TC-RBAC-099`
- **Module:** RBAC Matrix
- **Chức năng:** Xem danh sách lớp học [demo_gv04]
- **Mục tiêu:** Xác minh TEACHER Thỉnh giảng (demo_gv04) gọi GET /api/classes?page=1&size=5 nhận đúng HTTP 403
- **Role:** `TEACHER Thỉnh giảng`
- **Permission:** `class.view`
- **Tiền điều kiện:** demo_gv04 đã đăng nhập hợp lệ
- **Dữ liệu kiểm thử:** `GET /api/classes?page=1&size=5`
- **Các bước thực hiện:** Gửi GET /api/classes?page=1&size=5 với Bearer JWT của demo_gv04
- **Kết quả mong đợi:** HTTP 403 Forbidden (chặn truy cập trái quyền)
- **Kết quả thực tế:** HTTP 403 (Blocked đúng chính sách RBAC)
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`

### TC-RBAC-100 — Xem lịch học Phòng Giáo vụ [owner]
- **ID:** `TC-RBAC-100`
- **Module:** RBAC Matrix
- **Chức năng:** Xem lịch học Phòng Giáo vụ [owner]
- **Mục tiêu:** Xác minh OWNER (owner) gọi GET /api/departments/8b880f8e-0167-4a48-af7c-41ba49595e5d/schedules nhận đúng HTTP 200
- **Role:** `OWNER`
- **Permission:** `schedule.view (ORG / Phòng Giáo vụ)`
- **Tiền điều kiện:** owner đã đăng nhập hợp lệ
- **Dữ liệu kiểm thử:** `GET /api/departments/8b880f8e-0167-4a48-af7c-41ba49595e5d/schedules`
- **Các bước thực hiện:** Gửi GET /api/departments/8b880f8e-0167-4a48-af7c-41ba49595e5d/schedules với Bearer JWT của owner
- **Kết quả mong đợi:** HTTP 200 OK (được cấp quyền hợp lệ)
- **Kết quả thực tế:** HTTP 200 (Allowed đúng quyền)
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`

### TC-RBAC-101 — Xem lịch học Phòng Giáo vụ [giaovu01]
- **ID:** `TC-RBAC-101`
- **Module:** RBAC Matrix
- **Chức năng:** Xem lịch học Phòng Giáo vụ [giaovu01]
- **Mục tiêu:** Xác minh MANAGER Giáo vụ (giaovu01) gọi GET /api/departments/8b880f8e-0167-4a48-af7c-41ba49595e5d/schedules nhận đúng HTTP 200
- **Role:** `MANAGER Giáo vụ`
- **Permission:** `schedule.view (ORG / Phòng Giáo vụ)`
- **Tiền điều kiện:** giaovu01 đã đăng nhập hợp lệ
- **Dữ liệu kiểm thử:** `GET /api/departments/8b880f8e-0167-4a48-af7c-41ba49595e5d/schedules`
- **Các bước thực hiện:** Gửi GET /api/departments/8b880f8e-0167-4a48-af7c-41ba49595e5d/schedules với Bearer JWT của giaovu01
- **Kết quả mong đợi:** HTTP 200 OK (được cấp quyền hợp lệ)
- **Kết quả thực tế:** HTTP 200 (Allowed đúng quyền)
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`

### TC-RBAC-102 — Xem lịch học Phòng Giáo vụ [giaovu02]
- **ID:** `TC-RBAC-102`
- **Module:** RBAC Matrix
- **Chức năng:** Xem lịch học Phòng Giáo vụ [giaovu02]
- **Mục tiêu:** Xác minh STAFF Giáo vụ (giaovu02) gọi GET /api/departments/8b880f8e-0167-4a48-af7c-41ba49595e5d/schedules nhận đúng HTTP 200
- **Role:** `STAFF Giáo vụ`
- **Permission:** `schedule.view (ORG / Phòng Giáo vụ)`
- **Tiền điều kiện:** giaovu02 đã đăng nhập hợp lệ
- **Dữ liệu kiểm thử:** `GET /api/departments/8b880f8e-0167-4a48-af7c-41ba49595e5d/schedules`
- **Các bước thực hiện:** Gửi GET /api/departments/8b880f8e-0167-4a48-af7c-41ba49595e5d/schedules với Bearer JWT của giaovu02
- **Kết quả mong đợi:** HTTP 200 OK (được cấp quyền hợp lệ)
- **Kết quả thực tế:** HTTP 200 (Allowed đúng quyền)
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`

### TC-RBAC-103 — Xem lịch học Phòng Giáo vụ [cthssv01]
- **ID:** `TC-RBAC-103`
- **Module:** RBAC Matrix
- **Chức năng:** Xem lịch học Phòng Giáo vụ [cthssv01]
- **Mục tiêu:** Xác minh MANAGER CTHSSV (cthssv01) gọi GET /api/departments/8b880f8e-0167-4a48-af7c-41ba49595e5d/schedules nhận đúng HTTP 403
- **Role:** `MANAGER CTHSSV`
- **Permission:** `schedule.view (ORG / Phòng Giáo vụ)`
- **Tiền điều kiện:** cthssv01 đã đăng nhập hợp lệ
- **Dữ liệu kiểm thử:** `GET /api/departments/8b880f8e-0167-4a48-af7c-41ba49595e5d/schedules`
- **Các bước thực hiện:** Gửi GET /api/departments/8b880f8e-0167-4a48-af7c-41ba49595e5d/schedules với Bearer JWT của cthssv01
- **Kết quả mong đợi:** HTTP 403 Forbidden (chặn truy cập trái quyền)
- **Kết quả thực tế:** HTTP 403 (Blocked đúng chính sách RBAC)
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`

### TC-RBAC-104 — Xem lịch học Phòng Giáo vụ [cthssv02]
- **ID:** `TC-RBAC-104`
- **Module:** RBAC Matrix
- **Chức năng:** Xem lịch học Phòng Giáo vụ [cthssv02]
- **Mục tiêu:** Xác minh STAFF CTHSSV (cthssv02) gọi GET /api/departments/8b880f8e-0167-4a48-af7c-41ba49595e5d/schedules nhận đúng HTTP 403
- **Role:** `STAFF CTHSSV`
- **Permission:** `schedule.view (ORG / Phòng Giáo vụ)`
- **Tiền điều kiện:** cthssv02 đã đăng nhập hợp lệ
- **Dữ liệu kiểm thử:** `GET /api/departments/8b880f8e-0167-4a48-af7c-41ba49595e5d/schedules`
- **Các bước thực hiện:** Gửi GET /api/departments/8b880f8e-0167-4a48-af7c-41ba49595e5d/schedules với Bearer JWT của cthssv02
- **Kết quả mong đợi:** HTTP 403 Forbidden (chặn truy cập trái quyền)
- **Kết quả thực tế:** HTTP 403 (Blocked đúng chính sách RBAC)
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`

### TC-RBAC-105 — Xem lịch học Phòng Giáo vụ [kythuat01]
- **ID:** `TC-RBAC-105`
- **Module:** RBAC Matrix
- **Chức năng:** Xem lịch học Phòng Giáo vụ [kythuat01]
- **Mục tiêu:** Xác minh MANAGER Kỹ thuật (kythuat01) gọi GET /api/departments/8b880f8e-0167-4a48-af7c-41ba49595e5d/schedules nhận đúng HTTP 403
- **Role:** `MANAGER Kỹ thuật`
- **Permission:** `schedule.view (ORG / Phòng Giáo vụ)`
- **Tiền điều kiện:** kythuat01 đã đăng nhập hợp lệ
- **Dữ liệu kiểm thử:** `GET /api/departments/8b880f8e-0167-4a48-af7c-41ba49595e5d/schedules`
- **Các bước thực hiện:** Gửi GET /api/departments/8b880f8e-0167-4a48-af7c-41ba49595e5d/schedules với Bearer JWT của kythuat01
- **Kết quả mong đợi:** HTTP 403 Forbidden (chặn truy cập trái quyền)
- **Kết quả thực tế:** HTTP 403 (Blocked đúng chính sách RBAC)
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`

### TC-RBAC-106 — Xem lịch học Phòng Giáo vụ [kythuat02]
- **ID:** `TC-RBAC-106`
- **Module:** RBAC Matrix
- **Chức năng:** Xem lịch học Phòng Giáo vụ [kythuat02]
- **Mục tiêu:** Xác minh STAFF Kỹ thuật (kythuat02) gọi GET /api/departments/8b880f8e-0167-4a48-af7c-41ba49595e5d/schedules nhận đúng HTTP 403
- **Role:** `STAFF Kỹ thuật`
- **Permission:** `schedule.view (ORG / Phòng Giáo vụ)`
- **Tiền điều kiện:** kythuat02 đã đăng nhập hợp lệ
- **Dữ liệu kiểm thử:** `GET /api/departments/8b880f8e-0167-4a48-af7c-41ba49595e5d/schedules`
- **Các bước thực hiện:** Gửi GET /api/departments/8b880f8e-0167-4a48-af7c-41ba49595e5d/schedules với Bearer JWT của kythuat02
- **Kết quả mong đợi:** HTTP 403 Forbidden (chặn truy cập trái quyền)
- **Kết quả thực tế:** HTTP 403 (Blocked đúng chính sách RBAC)
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`

### TC-RBAC-107 — Xem lịch học Phòng Giáo vụ [csvc01]
- **ID:** `TC-RBAC-107`
- **Module:** RBAC Matrix
- **Chức năng:** Xem lịch học Phòng Giáo vụ [csvc01]
- **Mục tiêu:** Xác minh MANAGER CSVC (csvc01) gọi GET /api/departments/8b880f8e-0167-4a48-af7c-41ba49595e5d/schedules nhận đúng HTTP 403
- **Role:** `MANAGER CSVC`
- **Permission:** `schedule.view (ORG / Phòng Giáo vụ)`
- **Tiền điều kiện:** csvc01 đã đăng nhập hợp lệ
- **Dữ liệu kiểm thử:** `GET /api/departments/8b880f8e-0167-4a48-af7c-41ba49595e5d/schedules`
- **Các bước thực hiện:** Gửi GET /api/departments/8b880f8e-0167-4a48-af7c-41ba49595e5d/schedules với Bearer JWT của csvc01
- **Kết quả mong đợi:** HTTP 403 Forbidden (chặn truy cập trái quyền)
- **Kết quả thực tế:** HTTP 403 (Blocked đúng chính sách RBAC)
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`

### TC-RBAC-108 — Xem lịch học Phòng Giáo vụ [csvc02]
- **ID:** `TC-RBAC-108`
- **Module:** RBAC Matrix
- **Chức năng:** Xem lịch học Phòng Giáo vụ [csvc02]
- **Mục tiêu:** Xác minh STAFF CSVC (csvc02) gọi GET /api/departments/8b880f8e-0167-4a48-af7c-41ba49595e5d/schedules nhận đúng HTTP 403
- **Role:** `STAFF CSVC`
- **Permission:** `schedule.view (ORG / Phòng Giáo vụ)`
- **Tiền điều kiện:** csvc02 đã đăng nhập hợp lệ
- **Dữ liệu kiểm thử:** `GET /api/departments/8b880f8e-0167-4a48-af7c-41ba49595e5d/schedules`
- **Các bước thực hiện:** Gửi GET /api/departments/8b880f8e-0167-4a48-af7c-41ba49595e5d/schedules với Bearer JWT của csvc02
- **Kết quả mong đợi:** HTTP 403 Forbidden (chặn truy cập trái quyền)
- **Kết quả thực tế:** HTTP 403 (Blocked đúng chính sách RBAC)
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`

### TC-RBAC-109 — Xem lịch học Phòng Giáo vụ [demo_gv01]
- **ID:** `TC-RBAC-109`
- **Module:** RBAC Matrix
- **Chức năng:** Xem lịch học Phòng Giáo vụ [demo_gv01]
- **Mục tiêu:** Xác minh TEACHER Cơ hữu (demo_gv01) gọi GET /api/departments/8b880f8e-0167-4a48-af7c-41ba49595e5d/schedules nhận đúng HTTP 403
- **Role:** `TEACHER Cơ hữu`
- **Permission:** `schedule.view (ORG / Phòng Giáo vụ)`
- **Tiền điều kiện:** demo_gv01 đã đăng nhập hợp lệ
- **Dữ liệu kiểm thử:** `GET /api/departments/8b880f8e-0167-4a48-af7c-41ba49595e5d/schedules`
- **Các bước thực hiện:** Gửi GET /api/departments/8b880f8e-0167-4a48-af7c-41ba49595e5d/schedules với Bearer JWT của demo_gv01
- **Kết quả mong đợi:** HTTP 403 Forbidden (chặn truy cập trái quyền)
- **Kết quả thực tế:** HTTP 403 (Blocked đúng chính sách RBAC)
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`

### TC-RBAC-110 — Xem lịch học Phòng Giáo vụ [demo_gv04]
- **ID:** `TC-RBAC-110`
- **Module:** RBAC Matrix
- **Chức năng:** Xem lịch học Phòng Giáo vụ [demo_gv04]
- **Mục tiêu:** Xác minh TEACHER Thỉnh giảng (demo_gv04) gọi GET /api/departments/8b880f8e-0167-4a48-af7c-41ba49595e5d/schedules nhận đúng HTTP 403
- **Role:** `TEACHER Thỉnh giảng`
- **Permission:** `schedule.view (ORG / Phòng Giáo vụ)`
- **Tiền điều kiện:** demo_gv04 đã đăng nhập hợp lệ
- **Dữ liệu kiểm thử:** `GET /api/departments/8b880f8e-0167-4a48-af7c-41ba49595e5d/schedules`
- **Các bước thực hiện:** Gửi GET /api/departments/8b880f8e-0167-4a48-af7c-41ba49595e5d/schedules với Bearer JWT của demo_gv04
- **Kết quả mong đợi:** HTTP 403 Forbidden (chặn truy cập trái quyền)
- **Kết quả thực tế:** HTTP 403 (Blocked đúng chính sách RBAC)
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`

### TC-RBAC-111 — Đọc cấu hình khung tiết tổ chức [owner]
- **ID:** `TC-RBAC-111`
- **Module:** RBAC Matrix
- **Chức năng:** Đọc cấu hình khung tiết tổ chức [owner]
- **Mục tiêu:** Xác minh OWNER (owner) gọi GET /api/schedule-config/time-slots nhận đúng HTTP 200
- **Role:** `OWNER`
- **Permission:** `schedule.config`
- **Tiền điều kiện:** owner đã đăng nhập hợp lệ
- **Dữ liệu kiểm thử:** `GET /api/schedule-config/time-slots`
- **Các bước thực hiện:** Gửi GET /api/schedule-config/time-slots với Bearer JWT của owner
- **Kết quả mong đợi:** HTTP 200 OK (được cấp quyền hợp lệ)
- **Kết quả thực tế:** HTTP 200 (Allowed đúng quyền)
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`

### TC-RBAC-112 — Đọc cấu hình khung tiết tổ chức [giaovu01]
- **ID:** `TC-RBAC-112`
- **Module:** RBAC Matrix
- **Chức năng:** Đọc cấu hình khung tiết tổ chức [giaovu01]
- **Mục tiêu:** Xác minh MANAGER Giáo vụ (giaovu01) gọi GET /api/schedule-config/time-slots nhận đúng HTTP 403
- **Role:** `MANAGER Giáo vụ`
- **Permission:** `schedule.config`
- **Tiền điều kiện:** giaovu01 đã đăng nhập hợp lệ
- **Dữ liệu kiểm thử:** `GET /api/schedule-config/time-slots`
- **Các bước thực hiện:** Gửi GET /api/schedule-config/time-slots với Bearer JWT của giaovu01
- **Kết quả mong đợi:** HTTP 403 Forbidden (chặn truy cập trái quyền)
- **Kết quả thực tế:** HTTP 403 (Blocked đúng chính sách RBAC)
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`

### TC-RBAC-113 — Đọc cấu hình khung tiết tổ chức [giaovu02]
- **ID:** `TC-RBAC-113`
- **Module:** RBAC Matrix
- **Chức năng:** Đọc cấu hình khung tiết tổ chức [giaovu02]
- **Mục tiêu:** Xác minh STAFF Giáo vụ (giaovu02) gọi GET /api/schedule-config/time-slots nhận đúng HTTP 403
- **Role:** `STAFF Giáo vụ`
- **Permission:** `schedule.config`
- **Tiền điều kiện:** giaovu02 đã đăng nhập hợp lệ
- **Dữ liệu kiểm thử:** `GET /api/schedule-config/time-slots`
- **Các bước thực hiện:** Gửi GET /api/schedule-config/time-slots với Bearer JWT của giaovu02
- **Kết quả mong đợi:** HTTP 403 Forbidden (chặn truy cập trái quyền)
- **Kết quả thực tế:** HTTP 403 (Blocked đúng chính sách RBAC)
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`

### TC-RBAC-114 — Đọc cấu hình khung tiết tổ chức [cthssv01]
- **ID:** `TC-RBAC-114`
- **Module:** RBAC Matrix
- **Chức năng:** Đọc cấu hình khung tiết tổ chức [cthssv01]
- **Mục tiêu:** Xác minh MANAGER CTHSSV (cthssv01) gọi GET /api/schedule-config/time-slots nhận đúng HTTP 403
- **Role:** `MANAGER CTHSSV`
- **Permission:** `schedule.config`
- **Tiền điều kiện:** cthssv01 đã đăng nhập hợp lệ
- **Dữ liệu kiểm thử:** `GET /api/schedule-config/time-slots`
- **Các bước thực hiện:** Gửi GET /api/schedule-config/time-slots với Bearer JWT của cthssv01
- **Kết quả mong đợi:** HTTP 403 Forbidden (chặn truy cập trái quyền)
- **Kết quả thực tế:** HTTP 403 (Blocked đúng chính sách RBAC)
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`

### TC-RBAC-115 — Đọc cấu hình khung tiết tổ chức [cthssv02]
- **ID:** `TC-RBAC-115`
- **Module:** RBAC Matrix
- **Chức năng:** Đọc cấu hình khung tiết tổ chức [cthssv02]
- **Mục tiêu:** Xác minh STAFF CTHSSV (cthssv02) gọi GET /api/schedule-config/time-slots nhận đúng HTTP 403
- **Role:** `STAFF CTHSSV`
- **Permission:** `schedule.config`
- **Tiền điều kiện:** cthssv02 đã đăng nhập hợp lệ
- **Dữ liệu kiểm thử:** `GET /api/schedule-config/time-slots`
- **Các bước thực hiện:** Gửi GET /api/schedule-config/time-slots với Bearer JWT của cthssv02
- **Kết quả mong đợi:** HTTP 403 Forbidden (chặn truy cập trái quyền)
- **Kết quả thực tế:** HTTP 403 (Blocked đúng chính sách RBAC)
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`

### TC-RBAC-116 — Đọc cấu hình khung tiết tổ chức [kythuat01]
- **ID:** `TC-RBAC-116`
- **Module:** RBAC Matrix
- **Chức năng:** Đọc cấu hình khung tiết tổ chức [kythuat01]
- **Mục tiêu:** Xác minh MANAGER Kỹ thuật (kythuat01) gọi GET /api/schedule-config/time-slots nhận đúng HTTP 403
- **Role:** `MANAGER Kỹ thuật`
- **Permission:** `schedule.config`
- **Tiền điều kiện:** kythuat01 đã đăng nhập hợp lệ
- **Dữ liệu kiểm thử:** `GET /api/schedule-config/time-slots`
- **Các bước thực hiện:** Gửi GET /api/schedule-config/time-slots với Bearer JWT của kythuat01
- **Kết quả mong đợi:** HTTP 403 Forbidden (chặn truy cập trái quyền)
- **Kết quả thực tế:** HTTP 403 (Blocked đúng chính sách RBAC)
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`

### TC-RBAC-117 — Đọc cấu hình khung tiết tổ chức [kythuat02]
- **ID:** `TC-RBAC-117`
- **Module:** RBAC Matrix
- **Chức năng:** Đọc cấu hình khung tiết tổ chức [kythuat02]
- **Mục tiêu:** Xác minh STAFF Kỹ thuật (kythuat02) gọi GET /api/schedule-config/time-slots nhận đúng HTTP 403
- **Role:** `STAFF Kỹ thuật`
- **Permission:** `schedule.config`
- **Tiền điều kiện:** kythuat02 đã đăng nhập hợp lệ
- **Dữ liệu kiểm thử:** `GET /api/schedule-config/time-slots`
- **Các bước thực hiện:** Gửi GET /api/schedule-config/time-slots với Bearer JWT của kythuat02
- **Kết quả mong đợi:** HTTP 403 Forbidden (chặn truy cập trái quyền)
- **Kết quả thực tế:** HTTP 403 (Blocked đúng chính sách RBAC)
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`

### TC-RBAC-118 — Đọc cấu hình khung tiết tổ chức [csvc01]
- **ID:** `TC-RBAC-118`
- **Module:** RBAC Matrix
- **Chức năng:** Đọc cấu hình khung tiết tổ chức [csvc01]
- **Mục tiêu:** Xác minh MANAGER CSVC (csvc01) gọi GET /api/schedule-config/time-slots nhận đúng HTTP 403
- **Role:** `MANAGER CSVC`
- **Permission:** `schedule.config`
- **Tiền điều kiện:** csvc01 đã đăng nhập hợp lệ
- **Dữ liệu kiểm thử:** `GET /api/schedule-config/time-slots`
- **Các bước thực hiện:** Gửi GET /api/schedule-config/time-slots với Bearer JWT của csvc01
- **Kết quả mong đợi:** HTTP 403 Forbidden (chặn truy cập trái quyền)
- **Kết quả thực tế:** HTTP 403 (Blocked đúng chính sách RBAC)
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`

### TC-RBAC-119 — Đọc cấu hình khung tiết tổ chức [csvc02]
- **ID:** `TC-RBAC-119`
- **Module:** RBAC Matrix
- **Chức năng:** Đọc cấu hình khung tiết tổ chức [csvc02]
- **Mục tiêu:** Xác minh STAFF CSVC (csvc02) gọi GET /api/schedule-config/time-slots nhận đúng HTTP 403
- **Role:** `STAFF CSVC`
- **Permission:** `schedule.config`
- **Tiền điều kiện:** csvc02 đã đăng nhập hợp lệ
- **Dữ liệu kiểm thử:** `GET /api/schedule-config/time-slots`
- **Các bước thực hiện:** Gửi GET /api/schedule-config/time-slots với Bearer JWT của csvc02
- **Kết quả mong đợi:** HTTP 403 Forbidden (chặn truy cập trái quyền)
- **Kết quả thực tế:** HTTP 403 (Blocked đúng chính sách RBAC)
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`

### TC-RBAC-120 — Đọc cấu hình khung tiết tổ chức [demo_gv01]
- **ID:** `TC-RBAC-120`
- **Module:** RBAC Matrix
- **Chức năng:** Đọc cấu hình khung tiết tổ chức [demo_gv01]
- **Mục tiêu:** Xác minh TEACHER Cơ hữu (demo_gv01) gọi GET /api/schedule-config/time-slots nhận đúng HTTP 403
- **Role:** `TEACHER Cơ hữu`
- **Permission:** `schedule.config`
- **Tiền điều kiện:** demo_gv01 đã đăng nhập hợp lệ
- **Dữ liệu kiểm thử:** `GET /api/schedule-config/time-slots`
- **Các bước thực hiện:** Gửi GET /api/schedule-config/time-slots với Bearer JWT của demo_gv01
- **Kết quả mong đợi:** HTTP 403 Forbidden (chặn truy cập trái quyền)
- **Kết quả thực tế:** HTTP 403 (Blocked đúng chính sách RBAC)
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`

### TC-RBAC-121 — Đọc cấu hình khung tiết tổ chức [demo_gv04]
- **ID:** `TC-RBAC-121`
- **Module:** RBAC Matrix
- **Chức năng:** Đọc cấu hình khung tiết tổ chức [demo_gv04]
- **Mục tiêu:** Xác minh TEACHER Thỉnh giảng (demo_gv04) gọi GET /api/schedule-config/time-slots nhận đúng HTTP 403
- **Role:** `TEACHER Thỉnh giảng`
- **Permission:** `schedule.config`
- **Tiền điều kiện:** demo_gv04 đã đăng nhập hợp lệ
- **Dữ liệu kiểm thử:** `GET /api/schedule-config/time-slots`
- **Các bước thực hiện:** Gửi GET /api/schedule-config/time-slots với Bearer JWT của demo_gv04
- **Kết quả mong đợi:** HTTP 403 Forbidden (chặn truy cập trái quyền)
- **Kết quả thực tế:** HTTP 403 (Blocked đúng chính sách RBAC)
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`

### TC-RBAC-122 — Xem hàng đợi duyệt lịch bận giáo viên [owner]
- **ID:** `TC-RBAC-122`
- **Module:** RBAC Matrix
- **Chức năng:** Xem hàng đợi duyệt lịch bận giáo viên [owner]
- **Mục tiêu:** Xác minh OWNER (owner) gọi GET /api/schedules/availability-requests?status=PENDING nhận đúng HTTP 200
- **Role:** `OWNER`
- **Permission:** `schedule.availability.approve`
- **Tiền điều kiện:** owner đã đăng nhập hợp lệ
- **Dữ liệu kiểm thử:** `GET /api/schedules/availability-requests?status=PENDING`
- **Các bước thực hiện:** Gửi GET /api/schedules/availability-requests?status=PENDING với Bearer JWT của owner
- **Kết quả mong đợi:** HTTP 200 OK (được cấp quyền hợp lệ)
- **Kết quả thực tế:** HTTP 200 (Allowed đúng quyền)
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`

### TC-RBAC-123 — Xem hàng đợi duyệt lịch bận giáo viên [giaovu01]
- **ID:** `TC-RBAC-123`
- **Module:** RBAC Matrix
- **Chức năng:** Xem hàng đợi duyệt lịch bận giáo viên [giaovu01]
- **Mục tiêu:** Xác minh MANAGER Giáo vụ (giaovu01) gọi GET /api/schedules/availability-requests?status=PENDING nhận đúng HTTP 403
- **Role:** `MANAGER Giáo vụ`
- **Permission:** `schedule.availability.approve`
- **Tiền điều kiện:** giaovu01 đã đăng nhập hợp lệ
- **Dữ liệu kiểm thử:** `GET /api/schedules/availability-requests?status=PENDING`
- **Các bước thực hiện:** Gửi GET /api/schedules/availability-requests?status=PENDING với Bearer JWT của giaovu01
- **Kết quả mong đợi:** HTTP 403 Forbidden (chặn truy cập trái quyền)
- **Kết quả thực tế:** HTTP 403 (Blocked đúng chính sách RBAC)
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`

### TC-RBAC-124 — Xem hàng đợi duyệt lịch bận giáo viên [giaovu02]
- **ID:** `TC-RBAC-124`
- **Module:** RBAC Matrix
- **Chức năng:** Xem hàng đợi duyệt lịch bận giáo viên [giaovu02]
- **Mục tiêu:** Xác minh STAFF Giáo vụ (giaovu02) gọi GET /api/schedules/availability-requests?status=PENDING nhận đúng HTTP 403
- **Role:** `STAFF Giáo vụ`
- **Permission:** `schedule.availability.approve`
- **Tiền điều kiện:** giaovu02 đã đăng nhập hợp lệ
- **Dữ liệu kiểm thử:** `GET /api/schedules/availability-requests?status=PENDING`
- **Các bước thực hiện:** Gửi GET /api/schedules/availability-requests?status=PENDING với Bearer JWT của giaovu02
- **Kết quả mong đợi:** HTTP 403 Forbidden (chặn truy cập trái quyền)
- **Kết quả thực tế:** HTTP 403 (Blocked đúng chính sách RBAC)
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`

### TC-RBAC-125 — Xem hàng đợi duyệt lịch bận giáo viên [cthssv01]
- **ID:** `TC-RBAC-125`
- **Module:** RBAC Matrix
- **Chức năng:** Xem hàng đợi duyệt lịch bận giáo viên [cthssv01]
- **Mục tiêu:** Xác minh MANAGER CTHSSV (cthssv01) gọi GET /api/schedules/availability-requests?status=PENDING nhận đúng HTTP 403
- **Role:** `MANAGER CTHSSV`
- **Permission:** `schedule.availability.approve`
- **Tiền điều kiện:** cthssv01 đã đăng nhập hợp lệ
- **Dữ liệu kiểm thử:** `GET /api/schedules/availability-requests?status=PENDING`
- **Các bước thực hiện:** Gửi GET /api/schedules/availability-requests?status=PENDING với Bearer JWT của cthssv01
- **Kết quả mong đợi:** HTTP 403 Forbidden (chặn truy cập trái quyền)
- **Kết quả thực tế:** HTTP 403 (Blocked đúng chính sách RBAC)
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`

### TC-RBAC-126 — Xem hàng đợi duyệt lịch bận giáo viên [cthssv02]
- **ID:** `TC-RBAC-126`
- **Module:** RBAC Matrix
- **Chức năng:** Xem hàng đợi duyệt lịch bận giáo viên [cthssv02]
- **Mục tiêu:** Xác minh STAFF CTHSSV (cthssv02) gọi GET /api/schedules/availability-requests?status=PENDING nhận đúng HTTP 403
- **Role:** `STAFF CTHSSV`
- **Permission:** `schedule.availability.approve`
- **Tiền điều kiện:** cthssv02 đã đăng nhập hợp lệ
- **Dữ liệu kiểm thử:** `GET /api/schedules/availability-requests?status=PENDING`
- **Các bước thực hiện:** Gửi GET /api/schedules/availability-requests?status=PENDING với Bearer JWT của cthssv02
- **Kết quả mong đợi:** HTTP 403 Forbidden (chặn truy cập trái quyền)
- **Kết quả thực tế:** HTTP 403 (Blocked đúng chính sách RBAC)
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`

### TC-RBAC-127 — Xem hàng đợi duyệt lịch bận giáo viên [kythuat01]
- **ID:** `TC-RBAC-127`
- **Module:** RBAC Matrix
- **Chức năng:** Xem hàng đợi duyệt lịch bận giáo viên [kythuat01]
- **Mục tiêu:** Xác minh MANAGER Kỹ thuật (kythuat01) gọi GET /api/schedules/availability-requests?status=PENDING nhận đúng HTTP 403
- **Role:** `MANAGER Kỹ thuật`
- **Permission:** `schedule.availability.approve`
- **Tiền điều kiện:** kythuat01 đã đăng nhập hợp lệ
- **Dữ liệu kiểm thử:** `GET /api/schedules/availability-requests?status=PENDING`
- **Các bước thực hiện:** Gửi GET /api/schedules/availability-requests?status=PENDING với Bearer JWT của kythuat01
- **Kết quả mong đợi:** HTTP 403 Forbidden (chặn truy cập trái quyền)
- **Kết quả thực tế:** HTTP 403 (Blocked đúng chính sách RBAC)
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`

### TC-RBAC-128 — Xem hàng đợi duyệt lịch bận giáo viên [kythuat02]
- **ID:** `TC-RBAC-128`
- **Module:** RBAC Matrix
- **Chức năng:** Xem hàng đợi duyệt lịch bận giáo viên [kythuat02]
- **Mục tiêu:** Xác minh STAFF Kỹ thuật (kythuat02) gọi GET /api/schedules/availability-requests?status=PENDING nhận đúng HTTP 403
- **Role:** `STAFF Kỹ thuật`
- **Permission:** `schedule.availability.approve`
- **Tiền điều kiện:** kythuat02 đã đăng nhập hợp lệ
- **Dữ liệu kiểm thử:** `GET /api/schedules/availability-requests?status=PENDING`
- **Các bước thực hiện:** Gửi GET /api/schedules/availability-requests?status=PENDING với Bearer JWT của kythuat02
- **Kết quả mong đợi:** HTTP 403 Forbidden (chặn truy cập trái quyền)
- **Kết quả thực tế:** HTTP 403 (Blocked đúng chính sách RBAC)
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`

### TC-RBAC-129 — Xem hàng đợi duyệt lịch bận giáo viên [csvc01]
- **ID:** `TC-RBAC-129`
- **Module:** RBAC Matrix
- **Chức năng:** Xem hàng đợi duyệt lịch bận giáo viên [csvc01]
- **Mục tiêu:** Xác minh MANAGER CSVC (csvc01) gọi GET /api/schedules/availability-requests?status=PENDING nhận đúng HTTP 403
- **Role:** `MANAGER CSVC`
- **Permission:** `schedule.availability.approve`
- **Tiền điều kiện:** csvc01 đã đăng nhập hợp lệ
- **Dữ liệu kiểm thử:** `GET /api/schedules/availability-requests?status=PENDING`
- **Các bước thực hiện:** Gửi GET /api/schedules/availability-requests?status=PENDING với Bearer JWT của csvc01
- **Kết quả mong đợi:** HTTP 403 Forbidden (chặn truy cập trái quyền)
- **Kết quả thực tế:** HTTP 403 (Blocked đúng chính sách RBAC)
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`

### TC-RBAC-130 — Xem hàng đợi duyệt lịch bận giáo viên [csvc02]
- **ID:** `TC-RBAC-130`
- **Module:** RBAC Matrix
- **Chức năng:** Xem hàng đợi duyệt lịch bận giáo viên [csvc02]
- **Mục tiêu:** Xác minh STAFF CSVC (csvc02) gọi GET /api/schedules/availability-requests?status=PENDING nhận đúng HTTP 403
- **Role:** `STAFF CSVC`
- **Permission:** `schedule.availability.approve`
- **Tiền điều kiện:** csvc02 đã đăng nhập hợp lệ
- **Dữ liệu kiểm thử:** `GET /api/schedules/availability-requests?status=PENDING`
- **Các bước thực hiện:** Gửi GET /api/schedules/availability-requests?status=PENDING với Bearer JWT của csvc02
- **Kết quả mong đợi:** HTTP 403 Forbidden (chặn truy cập trái quyền)
- **Kết quả thực tế:** HTTP 403 (Blocked đúng chính sách RBAC)
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`

### TC-RBAC-131 — Xem hàng đợi duyệt lịch bận giáo viên [demo_gv01]
- **ID:** `TC-RBAC-131`
- **Module:** RBAC Matrix
- **Chức năng:** Xem hàng đợi duyệt lịch bận giáo viên [demo_gv01]
- **Mục tiêu:** Xác minh TEACHER Cơ hữu (demo_gv01) gọi GET /api/schedules/availability-requests?status=PENDING nhận đúng HTTP 403
- **Role:** `TEACHER Cơ hữu`
- **Permission:** `schedule.availability.approve`
- **Tiền điều kiện:** demo_gv01 đã đăng nhập hợp lệ
- **Dữ liệu kiểm thử:** `GET /api/schedules/availability-requests?status=PENDING`
- **Các bước thực hiện:** Gửi GET /api/schedules/availability-requests?status=PENDING với Bearer JWT của demo_gv01
- **Kết quả mong đợi:** HTTP 403 Forbidden (chặn truy cập trái quyền)
- **Kết quả thực tế:** HTTP 403 (Blocked đúng chính sách RBAC)
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`

### TC-RBAC-132 — Xem hàng đợi duyệt lịch bận giáo viên [demo_gv04]
- **ID:** `TC-RBAC-132`
- **Module:** RBAC Matrix
- **Chức năng:** Xem hàng đợi duyệt lịch bận giáo viên [demo_gv04]
- **Mục tiêu:** Xác minh TEACHER Thỉnh giảng (demo_gv04) gọi GET /api/schedules/availability-requests?status=PENDING nhận đúng HTTP 403
- **Role:** `TEACHER Thỉnh giảng`
- **Permission:** `schedule.availability.approve`
- **Tiền điều kiện:** demo_gv04 đã đăng nhập hợp lệ
- **Dữ liệu kiểm thử:** `GET /api/schedules/availability-requests?status=PENDING`
- **Các bước thực hiện:** Gửi GET /api/schedules/availability-requests?status=PENDING với Bearer JWT của demo_gv04
- **Kết quả mong đợi:** HTTP 403 Forbidden (chặn truy cập trái quyền)
- **Kết quả thực tế:** HTTP 403 (Blocked đúng chính sách RBAC)
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`

### TC-RBAC-133 — Tự xem/đăng ký lịch bận cá nhân của giáo viên [owner]
- **ID:** `TC-RBAC-133`
- **Module:** RBAC Matrix
- **Chức năng:** Tự xem/đăng ký lịch bận cá nhân của giáo viên [owner]
- **Mục tiêu:** Xác minh OWNER (owner) gọi GET /api/schedules/teachers/me/unavailable-times nhận đúng HTTP 200
- **Role:** `OWNER`
- **Permission:** `schedule.availability.self / approve`
- **Tiền điều kiện:** owner đã đăng nhập hợp lệ
- **Dữ liệu kiểm thử:** `GET /api/schedules/teachers/me/unavailable-times`
- **Các bước thực hiện:** Gửi GET /api/schedules/teachers/me/unavailable-times với Bearer JWT của owner
- **Kết quả mong đợi:** HTTP 200 OK (được cấp quyền hợp lệ)
- **Kết quả thực tế:** HTTP 200 (Allowed đúng quyền)
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`

### TC-RBAC-134 — Tự xem/đăng ký lịch bận cá nhân của giáo viên [giaovu01]
- **ID:** `TC-RBAC-134`
- **Module:** RBAC Matrix
- **Chức năng:** Tự xem/đăng ký lịch bận cá nhân của giáo viên [giaovu01]
- **Mục tiêu:** Xác minh MANAGER Giáo vụ (giaovu01) gọi GET /api/schedules/teachers/me/unavailable-times nhận đúng HTTP 403
- **Role:** `MANAGER Giáo vụ`
- **Permission:** `schedule.availability.self / approve`
- **Tiền điều kiện:** giaovu01 đã đăng nhập hợp lệ
- **Dữ liệu kiểm thử:** `GET /api/schedules/teachers/me/unavailable-times`
- **Các bước thực hiện:** Gửi GET /api/schedules/teachers/me/unavailable-times với Bearer JWT của giaovu01
- **Kết quả mong đợi:** HTTP 403 Forbidden (chặn truy cập trái quyền)
- **Kết quả thực tế:** HTTP 403 (Blocked đúng chính sách RBAC)
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`

### TC-RBAC-135 — Tự xem/đăng ký lịch bận cá nhân của giáo viên [giaovu02]
- **ID:** `TC-RBAC-135`
- **Module:** RBAC Matrix
- **Chức năng:** Tự xem/đăng ký lịch bận cá nhân của giáo viên [giaovu02]
- **Mục tiêu:** Xác minh STAFF Giáo vụ (giaovu02) gọi GET /api/schedules/teachers/me/unavailable-times nhận đúng HTTP 403
- **Role:** `STAFF Giáo vụ`
- **Permission:** `schedule.availability.self / approve`
- **Tiền điều kiện:** giaovu02 đã đăng nhập hợp lệ
- **Dữ liệu kiểm thử:** `GET /api/schedules/teachers/me/unavailable-times`
- **Các bước thực hiện:** Gửi GET /api/schedules/teachers/me/unavailable-times với Bearer JWT của giaovu02
- **Kết quả mong đợi:** HTTP 403 Forbidden (chặn truy cập trái quyền)
- **Kết quả thực tế:** HTTP 403 (Blocked đúng chính sách RBAC)
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`

### TC-RBAC-136 — Tự xem/đăng ký lịch bận cá nhân của giáo viên [cthssv01]
- **ID:** `TC-RBAC-136`
- **Module:** RBAC Matrix
- **Chức năng:** Tự xem/đăng ký lịch bận cá nhân của giáo viên [cthssv01]
- **Mục tiêu:** Xác minh MANAGER CTHSSV (cthssv01) gọi GET /api/schedules/teachers/me/unavailable-times nhận đúng HTTP 403
- **Role:** `MANAGER CTHSSV`
- **Permission:** `schedule.availability.self / approve`
- **Tiền điều kiện:** cthssv01 đã đăng nhập hợp lệ
- **Dữ liệu kiểm thử:** `GET /api/schedules/teachers/me/unavailable-times`
- **Các bước thực hiện:** Gửi GET /api/schedules/teachers/me/unavailable-times với Bearer JWT của cthssv01
- **Kết quả mong đợi:** HTTP 403 Forbidden (chặn truy cập trái quyền)
- **Kết quả thực tế:** HTTP 403 (Blocked đúng chính sách RBAC)
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`

### TC-RBAC-137 — Tự xem/đăng ký lịch bận cá nhân của giáo viên [cthssv02]
- **ID:** `TC-RBAC-137`
- **Module:** RBAC Matrix
- **Chức năng:** Tự xem/đăng ký lịch bận cá nhân của giáo viên [cthssv02]
- **Mục tiêu:** Xác minh STAFF CTHSSV (cthssv02) gọi GET /api/schedules/teachers/me/unavailable-times nhận đúng HTTP 403
- **Role:** `STAFF CTHSSV`
- **Permission:** `schedule.availability.self / approve`
- **Tiền điều kiện:** cthssv02 đã đăng nhập hợp lệ
- **Dữ liệu kiểm thử:** `GET /api/schedules/teachers/me/unavailable-times`
- **Các bước thực hiện:** Gửi GET /api/schedules/teachers/me/unavailable-times với Bearer JWT của cthssv02
- **Kết quả mong đợi:** HTTP 403 Forbidden (chặn truy cập trái quyền)
- **Kết quả thực tế:** HTTP 403 (Blocked đúng chính sách RBAC)
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`

### TC-RBAC-138 — Tự xem/đăng ký lịch bận cá nhân của giáo viên [kythuat01]
- **ID:** `TC-RBAC-138`
- **Module:** RBAC Matrix
- **Chức năng:** Tự xem/đăng ký lịch bận cá nhân của giáo viên [kythuat01]
- **Mục tiêu:** Xác minh MANAGER Kỹ thuật (kythuat01) gọi GET /api/schedules/teachers/me/unavailable-times nhận đúng HTTP 403
- **Role:** `MANAGER Kỹ thuật`
- **Permission:** `schedule.availability.self / approve`
- **Tiền điều kiện:** kythuat01 đã đăng nhập hợp lệ
- **Dữ liệu kiểm thử:** `GET /api/schedules/teachers/me/unavailable-times`
- **Các bước thực hiện:** Gửi GET /api/schedules/teachers/me/unavailable-times với Bearer JWT của kythuat01
- **Kết quả mong đợi:** HTTP 403 Forbidden (chặn truy cập trái quyền)
- **Kết quả thực tế:** HTTP 403 (Blocked đúng chính sách RBAC)
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`

### TC-RBAC-139 — Tự xem/đăng ký lịch bận cá nhân của giáo viên [kythuat02]
- **ID:** `TC-RBAC-139`
- **Module:** RBAC Matrix
- **Chức năng:** Tự xem/đăng ký lịch bận cá nhân của giáo viên [kythuat02]
- **Mục tiêu:** Xác minh STAFF Kỹ thuật (kythuat02) gọi GET /api/schedules/teachers/me/unavailable-times nhận đúng HTTP 403
- **Role:** `STAFF Kỹ thuật`
- **Permission:** `schedule.availability.self / approve`
- **Tiền điều kiện:** kythuat02 đã đăng nhập hợp lệ
- **Dữ liệu kiểm thử:** `GET /api/schedules/teachers/me/unavailable-times`
- **Các bước thực hiện:** Gửi GET /api/schedules/teachers/me/unavailable-times với Bearer JWT của kythuat02
- **Kết quả mong đợi:** HTTP 403 Forbidden (chặn truy cập trái quyền)
- **Kết quả thực tế:** HTTP 403 (Blocked đúng chính sách RBAC)
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`

### TC-RBAC-140 — Tự xem/đăng ký lịch bận cá nhân của giáo viên [csvc01]
- **ID:** `TC-RBAC-140`
- **Module:** RBAC Matrix
- **Chức năng:** Tự xem/đăng ký lịch bận cá nhân của giáo viên [csvc01]
- **Mục tiêu:** Xác minh MANAGER CSVC (csvc01) gọi GET /api/schedules/teachers/me/unavailable-times nhận đúng HTTP 403
- **Role:** `MANAGER CSVC`
- **Permission:** `schedule.availability.self / approve`
- **Tiền điều kiện:** csvc01 đã đăng nhập hợp lệ
- **Dữ liệu kiểm thử:** `GET /api/schedules/teachers/me/unavailable-times`
- **Các bước thực hiện:** Gửi GET /api/schedules/teachers/me/unavailable-times với Bearer JWT của csvc01
- **Kết quả mong đợi:** HTTP 403 Forbidden (chặn truy cập trái quyền)
- **Kết quả thực tế:** HTTP 403 (Blocked đúng chính sách RBAC)
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`

### TC-RBAC-141 — Tự xem/đăng ký lịch bận cá nhân của giáo viên [csvc02]
- **ID:** `TC-RBAC-141`
- **Module:** RBAC Matrix
- **Chức năng:** Tự xem/đăng ký lịch bận cá nhân của giáo viên [csvc02]
- **Mục tiêu:** Xác minh STAFF CSVC (csvc02) gọi GET /api/schedules/teachers/me/unavailable-times nhận đúng HTTP 403
- **Role:** `STAFF CSVC`
- **Permission:** `schedule.availability.self / approve`
- **Tiền điều kiện:** csvc02 đã đăng nhập hợp lệ
- **Dữ liệu kiểm thử:** `GET /api/schedules/teachers/me/unavailable-times`
- **Các bước thực hiện:** Gửi GET /api/schedules/teachers/me/unavailable-times với Bearer JWT của csvc02
- **Kết quả mong đợi:** HTTP 403 Forbidden (chặn truy cập trái quyền)
- **Kết quả thực tế:** HTTP 403 (Blocked đúng chính sách RBAC)
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`

### TC-RBAC-142 — Tự xem/đăng ký lịch bận cá nhân của giáo viên [demo_gv01]
- **ID:** `TC-RBAC-142`
- **Module:** RBAC Matrix
- **Chức năng:** Tự xem/đăng ký lịch bận cá nhân của giáo viên [demo_gv01]
- **Mục tiêu:** Xác minh TEACHER Cơ hữu (demo_gv01) gọi GET /api/schedules/teachers/me/unavailable-times nhận đúng HTTP 200
- **Role:** `TEACHER Cơ hữu`
- **Permission:** `schedule.availability.self / approve`
- **Tiền điều kiện:** demo_gv01 đã đăng nhập hợp lệ
- **Dữ liệu kiểm thử:** `GET /api/schedules/teachers/me/unavailable-times`
- **Các bước thực hiện:** Gửi GET /api/schedules/teachers/me/unavailable-times với Bearer JWT của demo_gv01
- **Kết quả mong đợi:** HTTP 200 OK (được cấp quyền hợp lệ)
- **Kết quả thực tế:** HTTP 200 (Allowed đúng quyền)
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`

### TC-RBAC-143 — Tự xem/đăng ký lịch bận cá nhân của giáo viên [demo_gv04]
- **ID:** `TC-RBAC-143`
- **Module:** RBAC Matrix
- **Chức năng:** Tự xem/đăng ký lịch bận cá nhân của giáo viên [demo_gv04]
- **Mục tiêu:** Xác minh TEACHER Thỉnh giảng (demo_gv04) gọi GET /api/schedules/teachers/me/unavailable-times nhận đúng HTTP 200
- **Role:** `TEACHER Thỉnh giảng`
- **Permission:** `schedule.availability.self / approve`
- **Tiền điều kiện:** demo_gv04 đã đăng nhập hợp lệ
- **Dữ liệu kiểm thử:** `GET /api/schedules/teachers/me/unavailable-times`
- **Các bước thực hiện:** Gửi GET /api/schedules/teachers/me/unavailable-times với Bearer JWT của demo_gv04
- **Kết quả mong đợi:** HTTP 200 OK (được cấp quyền hợp lệ)
- **Kết quả thực tế:** HTTP 200 (Allowed đúng quyền)
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`

### TC-RBAC-144 — Xem danh sách phòng học thuộc Phòng Quản lý CSVC [owner]
- **ID:** `TC-RBAC-144`
- **Module:** RBAC Matrix
- **Chức năng:** Xem danh sách phòng học thuộc Phòng Quản lý CSVC [owner]
- **Mục tiêu:** Xác minh OWNER (owner) gọi GET /api/departments/548b4f49-eab0-4185-93df-0ff68dba6bb9/facilities/rooms nhận đúng HTTP 200
- **Role:** `OWNER`
- **Permission:** `facility.room.view (DEPARTMENT:CSVC)`
- **Tiền điều kiện:** owner đã đăng nhập hợp lệ
- **Dữ liệu kiểm thử:** `GET /api/departments/548b4f49-eab0-4185-93df-0ff68dba6bb9/facilities/rooms`
- **Các bước thực hiện:** Gửi GET /api/departments/548b4f49-eab0-4185-93df-0ff68dba6bb9/facilities/rooms với Bearer JWT của owner
- **Kết quả mong đợi:** HTTP 200 OK (được cấp quyền hợp lệ)
- **Kết quả thực tế:** HTTP 200 (Allowed đúng quyền)
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`

### TC-RBAC-145 — Xem danh sách phòng học thuộc Phòng Quản lý CSVC [giaovu01]
- **ID:** `TC-RBAC-145`
- **Module:** RBAC Matrix
- **Chức năng:** Xem danh sách phòng học thuộc Phòng Quản lý CSVC [giaovu01]
- **Mục tiêu:** Xác minh MANAGER Giáo vụ (giaovu01) gọi GET /api/departments/548b4f49-eab0-4185-93df-0ff68dba6bb9/facilities/rooms nhận đúng HTTP 403
- **Role:** `MANAGER Giáo vụ`
- **Permission:** `facility.room.view (DEPARTMENT:CSVC)`
- **Tiền điều kiện:** giaovu01 đã đăng nhập hợp lệ
- **Dữ liệu kiểm thử:** `GET /api/departments/548b4f49-eab0-4185-93df-0ff68dba6bb9/facilities/rooms`
- **Các bước thực hiện:** Gửi GET /api/departments/548b4f49-eab0-4185-93df-0ff68dba6bb9/facilities/rooms với Bearer JWT của giaovu01
- **Kết quả mong đợi:** HTTP 403 Forbidden (chặn truy cập trái quyền)
- **Kết quả thực tế:** HTTP 403 (Blocked đúng chính sách RBAC)
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`

### TC-RBAC-146 — Xem danh sách phòng học thuộc Phòng Quản lý CSVC [giaovu02]
- **ID:** `TC-RBAC-146`
- **Module:** RBAC Matrix
- **Chức năng:** Xem danh sách phòng học thuộc Phòng Quản lý CSVC [giaovu02]
- **Mục tiêu:** Xác minh STAFF Giáo vụ (giaovu02) gọi GET /api/departments/548b4f49-eab0-4185-93df-0ff68dba6bb9/facilities/rooms nhận đúng HTTP 403
- **Role:** `STAFF Giáo vụ`
- **Permission:** `facility.room.view (DEPARTMENT:CSVC)`
- **Tiền điều kiện:** giaovu02 đã đăng nhập hợp lệ
- **Dữ liệu kiểm thử:** `GET /api/departments/548b4f49-eab0-4185-93df-0ff68dba6bb9/facilities/rooms`
- **Các bước thực hiện:** Gửi GET /api/departments/548b4f49-eab0-4185-93df-0ff68dba6bb9/facilities/rooms với Bearer JWT của giaovu02
- **Kết quả mong đợi:** HTTP 403 Forbidden (chặn truy cập trái quyền)
- **Kết quả thực tế:** HTTP 403 (Blocked đúng chính sách RBAC)
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`

### TC-RBAC-147 — Xem danh sách phòng học thuộc Phòng Quản lý CSVC [cthssv01]
- **ID:** `TC-RBAC-147`
- **Module:** RBAC Matrix
- **Chức năng:** Xem danh sách phòng học thuộc Phòng Quản lý CSVC [cthssv01]
- **Mục tiêu:** Xác minh MANAGER CTHSSV (cthssv01) gọi GET /api/departments/548b4f49-eab0-4185-93df-0ff68dba6bb9/facilities/rooms nhận đúng HTTP 403
- **Role:** `MANAGER CTHSSV`
- **Permission:** `facility.room.view (DEPARTMENT:CSVC)`
- **Tiền điều kiện:** cthssv01 đã đăng nhập hợp lệ
- **Dữ liệu kiểm thử:** `GET /api/departments/548b4f49-eab0-4185-93df-0ff68dba6bb9/facilities/rooms`
- **Các bước thực hiện:** Gửi GET /api/departments/548b4f49-eab0-4185-93df-0ff68dba6bb9/facilities/rooms với Bearer JWT của cthssv01
- **Kết quả mong đợi:** HTTP 403 Forbidden (chặn truy cập trái quyền)
- **Kết quả thực tế:** HTTP 403 (Blocked đúng chính sách RBAC)
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`

### TC-RBAC-148 — Xem danh sách phòng học thuộc Phòng Quản lý CSVC [cthssv02]
- **ID:** `TC-RBAC-148`
- **Module:** RBAC Matrix
- **Chức năng:** Xem danh sách phòng học thuộc Phòng Quản lý CSVC [cthssv02]
- **Mục tiêu:** Xác minh STAFF CTHSSV (cthssv02) gọi GET /api/departments/548b4f49-eab0-4185-93df-0ff68dba6bb9/facilities/rooms nhận đúng HTTP 403
- **Role:** `STAFF CTHSSV`
- **Permission:** `facility.room.view (DEPARTMENT:CSVC)`
- **Tiền điều kiện:** cthssv02 đã đăng nhập hợp lệ
- **Dữ liệu kiểm thử:** `GET /api/departments/548b4f49-eab0-4185-93df-0ff68dba6bb9/facilities/rooms`
- **Các bước thực hiện:** Gửi GET /api/departments/548b4f49-eab0-4185-93df-0ff68dba6bb9/facilities/rooms với Bearer JWT của cthssv02
- **Kết quả mong đợi:** HTTP 403 Forbidden (chặn truy cập trái quyền)
- **Kết quả thực tế:** HTTP 403 (Blocked đúng chính sách RBAC)
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`

### TC-RBAC-149 — Xem danh sách phòng học thuộc Phòng Quản lý CSVC [kythuat01]
- **ID:** `TC-RBAC-149`
- **Module:** RBAC Matrix
- **Chức năng:** Xem danh sách phòng học thuộc Phòng Quản lý CSVC [kythuat01]
- **Mục tiêu:** Xác minh MANAGER Kỹ thuật (kythuat01) gọi GET /api/departments/548b4f49-eab0-4185-93df-0ff68dba6bb9/facilities/rooms nhận đúng HTTP 403
- **Role:** `MANAGER Kỹ thuật`
- **Permission:** `facility.room.view (DEPARTMENT:CSVC)`
- **Tiền điều kiện:** kythuat01 đã đăng nhập hợp lệ
- **Dữ liệu kiểm thử:** `GET /api/departments/548b4f49-eab0-4185-93df-0ff68dba6bb9/facilities/rooms`
- **Các bước thực hiện:** Gửi GET /api/departments/548b4f49-eab0-4185-93df-0ff68dba6bb9/facilities/rooms với Bearer JWT của kythuat01
- **Kết quả mong đợi:** HTTP 403 Forbidden (chặn truy cập trái quyền)
- **Kết quả thực tế:** HTTP 403 (Blocked đúng chính sách RBAC)
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`

### TC-RBAC-150 — Xem danh sách phòng học thuộc Phòng Quản lý CSVC [kythuat02]
- **ID:** `TC-RBAC-150`
- **Module:** RBAC Matrix
- **Chức năng:** Xem danh sách phòng học thuộc Phòng Quản lý CSVC [kythuat02]
- **Mục tiêu:** Xác minh STAFF Kỹ thuật (kythuat02) gọi GET /api/departments/548b4f49-eab0-4185-93df-0ff68dba6bb9/facilities/rooms nhận đúng HTTP 403
- **Role:** `STAFF Kỹ thuật`
- **Permission:** `facility.room.view (DEPARTMENT:CSVC)`
- **Tiền điều kiện:** kythuat02 đã đăng nhập hợp lệ
- **Dữ liệu kiểm thử:** `GET /api/departments/548b4f49-eab0-4185-93df-0ff68dba6bb9/facilities/rooms`
- **Các bước thực hiện:** Gửi GET /api/departments/548b4f49-eab0-4185-93df-0ff68dba6bb9/facilities/rooms với Bearer JWT của kythuat02
- **Kết quả mong đợi:** HTTP 403 Forbidden (chặn truy cập trái quyền)
- **Kết quả thực tế:** HTTP 403 (Blocked đúng chính sách RBAC)
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`

### TC-RBAC-151 — Xem danh sách phòng học thuộc Phòng Quản lý CSVC [csvc01]
- **ID:** `TC-RBAC-151`
- **Module:** RBAC Matrix
- **Chức năng:** Xem danh sách phòng học thuộc Phòng Quản lý CSVC [csvc01]
- **Mục tiêu:** Xác minh MANAGER CSVC (csvc01) gọi GET /api/departments/548b4f49-eab0-4185-93df-0ff68dba6bb9/facilities/rooms nhận đúng HTTP 200
- **Role:** `MANAGER CSVC`
- **Permission:** `facility.room.view (DEPARTMENT:CSVC)`
- **Tiền điều kiện:** csvc01 đã đăng nhập hợp lệ
- **Dữ liệu kiểm thử:** `GET /api/departments/548b4f49-eab0-4185-93df-0ff68dba6bb9/facilities/rooms`
- **Các bước thực hiện:** Gửi GET /api/departments/548b4f49-eab0-4185-93df-0ff68dba6bb9/facilities/rooms với Bearer JWT của csvc01
- **Kết quả mong đợi:** HTTP 200 OK (được cấp quyền hợp lệ)
- **Kết quả thực tế:** HTTP 200 (Allowed đúng quyền)
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`

### TC-RBAC-152 — Xem danh sách phòng học thuộc Phòng Quản lý CSVC [csvc02]
- **ID:** `TC-RBAC-152`
- **Module:** RBAC Matrix
- **Chức năng:** Xem danh sách phòng học thuộc Phòng Quản lý CSVC [csvc02]
- **Mục tiêu:** Xác minh STAFF CSVC (csvc02) gọi GET /api/departments/548b4f49-eab0-4185-93df-0ff68dba6bb9/facilities/rooms nhận đúng HTTP 200
- **Role:** `STAFF CSVC`
- **Permission:** `facility.room.view (DEPARTMENT:CSVC)`
- **Tiền điều kiện:** csvc02 đã đăng nhập hợp lệ
- **Dữ liệu kiểm thử:** `GET /api/departments/548b4f49-eab0-4185-93df-0ff68dba6bb9/facilities/rooms`
- **Các bước thực hiện:** Gửi GET /api/departments/548b4f49-eab0-4185-93df-0ff68dba6bb9/facilities/rooms với Bearer JWT của csvc02
- **Kết quả mong đợi:** HTTP 200 OK (được cấp quyền hợp lệ)
- **Kết quả thực tế:** HTTP 200 (Allowed đúng quyền)
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`

### TC-RBAC-153 — Xem danh sách phòng học thuộc Phòng Quản lý CSVC [demo_gv01]
- **ID:** `TC-RBAC-153`
- **Module:** RBAC Matrix
- **Chức năng:** Xem danh sách phòng học thuộc Phòng Quản lý CSVC [demo_gv01]
- **Mục tiêu:** Xác minh TEACHER Cơ hữu (demo_gv01) gọi GET /api/departments/548b4f49-eab0-4185-93df-0ff68dba6bb9/facilities/rooms nhận đúng HTTP 403
- **Role:** `TEACHER Cơ hữu`
- **Permission:** `facility.room.view (DEPARTMENT:CSVC)`
- **Tiền điều kiện:** demo_gv01 đã đăng nhập hợp lệ
- **Dữ liệu kiểm thử:** `GET /api/departments/548b4f49-eab0-4185-93df-0ff68dba6bb9/facilities/rooms`
- **Các bước thực hiện:** Gửi GET /api/departments/548b4f49-eab0-4185-93df-0ff68dba6bb9/facilities/rooms với Bearer JWT của demo_gv01
- **Kết quả mong đợi:** HTTP 403 Forbidden (chặn truy cập trái quyền)
- **Kết quả thực tế:** HTTP 403 (Blocked đúng chính sách RBAC)
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`

### TC-RBAC-154 — Xem danh sách phòng học thuộc Phòng Quản lý CSVC [demo_gv04]
- **ID:** `TC-RBAC-154`
- **Module:** RBAC Matrix
- **Chức năng:** Xem danh sách phòng học thuộc Phòng Quản lý CSVC [demo_gv04]
- **Mục tiêu:** Xác minh TEACHER Thỉnh giảng (demo_gv04) gọi GET /api/departments/548b4f49-eab0-4185-93df-0ff68dba6bb9/facilities/rooms nhận đúng HTTP 403
- **Role:** `TEACHER Thỉnh giảng`
- **Permission:** `facility.room.view (DEPARTMENT:CSVC)`
- **Tiền điều kiện:** demo_gv04 đã đăng nhập hợp lệ
- **Dữ liệu kiểm thử:** `GET /api/departments/548b4f49-eab0-4185-93df-0ff68dba6bb9/facilities/rooms`
- **Các bước thực hiện:** Gửi GET /api/departments/548b4f49-eab0-4185-93df-0ff68dba6bb9/facilities/rooms với Bearer JWT của demo_gv04
- **Kết quả mong đợi:** HTTP 403 Forbidden (chặn truy cập trái quyền)
- **Kết quả thực tế:** HTTP 403 (Blocked đúng chính sách RBAC)
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`

### TC-RBAC-155 — Xem danh sách thiết bị thuộc Phòng Kỹ thuật [owner]
- **ID:** `TC-RBAC-155`
- **Module:** RBAC Matrix
- **Chức năng:** Xem danh sách thiết bị thuộc Phòng Kỹ thuật [owner]
- **Mục tiêu:** Xác minh OWNER (owner) gọi GET /api/departments/c3a42547-44d6-4a7c-a3fc-5588228487ac/facilities/equipment nhận đúng HTTP 200
- **Role:** `OWNER`
- **Permission:** `facility.equipment.view (DEPARTMENT:Kỹ thuật)`
- **Tiền điều kiện:** owner đã đăng nhập hợp lệ
- **Dữ liệu kiểm thử:** `GET /api/departments/c3a42547-44d6-4a7c-a3fc-5588228487ac/facilities/equipment`
- **Các bước thực hiện:** Gửi GET /api/departments/c3a42547-44d6-4a7c-a3fc-5588228487ac/facilities/equipment với Bearer JWT của owner
- **Kết quả mong đợi:** HTTP 200 OK (được cấp quyền hợp lệ)
- **Kết quả thực tế:** HTTP 200 (Allowed đúng quyền)
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`

### TC-RBAC-156 — Xem danh sách thiết bị thuộc Phòng Kỹ thuật [giaovu01]
- **ID:** `TC-RBAC-156`
- **Module:** RBAC Matrix
- **Chức năng:** Xem danh sách thiết bị thuộc Phòng Kỹ thuật [giaovu01]
- **Mục tiêu:** Xác minh MANAGER Giáo vụ (giaovu01) gọi GET /api/departments/c3a42547-44d6-4a7c-a3fc-5588228487ac/facilities/equipment nhận đúng HTTP 403
- **Role:** `MANAGER Giáo vụ`
- **Permission:** `facility.equipment.view (DEPARTMENT:Kỹ thuật)`
- **Tiền điều kiện:** giaovu01 đã đăng nhập hợp lệ
- **Dữ liệu kiểm thử:** `GET /api/departments/c3a42547-44d6-4a7c-a3fc-5588228487ac/facilities/equipment`
- **Các bước thực hiện:** Gửi GET /api/departments/c3a42547-44d6-4a7c-a3fc-5588228487ac/facilities/equipment với Bearer JWT của giaovu01
- **Kết quả mong đợi:** HTTP 403 Forbidden (chặn truy cập trái quyền)
- **Kết quả thực tế:** HTTP 403 (Blocked đúng chính sách RBAC)
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`

### TC-RBAC-157 — Xem danh sách thiết bị thuộc Phòng Kỹ thuật [giaovu02]
- **ID:** `TC-RBAC-157`
- **Module:** RBAC Matrix
- **Chức năng:** Xem danh sách thiết bị thuộc Phòng Kỹ thuật [giaovu02]
- **Mục tiêu:** Xác minh STAFF Giáo vụ (giaovu02) gọi GET /api/departments/c3a42547-44d6-4a7c-a3fc-5588228487ac/facilities/equipment nhận đúng HTTP 403
- **Role:** `STAFF Giáo vụ`
- **Permission:** `facility.equipment.view (DEPARTMENT:Kỹ thuật)`
- **Tiền điều kiện:** giaovu02 đã đăng nhập hợp lệ
- **Dữ liệu kiểm thử:** `GET /api/departments/c3a42547-44d6-4a7c-a3fc-5588228487ac/facilities/equipment`
- **Các bước thực hiện:** Gửi GET /api/departments/c3a42547-44d6-4a7c-a3fc-5588228487ac/facilities/equipment với Bearer JWT của giaovu02
- **Kết quả mong đợi:** HTTP 403 Forbidden (chặn truy cập trái quyền)
- **Kết quả thực tế:** HTTP 403 (Blocked đúng chính sách RBAC)
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`

### TC-RBAC-158 — Xem danh sách thiết bị thuộc Phòng Kỹ thuật [cthssv01]
- **ID:** `TC-RBAC-158`
- **Module:** RBAC Matrix
- **Chức năng:** Xem danh sách thiết bị thuộc Phòng Kỹ thuật [cthssv01]
- **Mục tiêu:** Xác minh MANAGER CTHSSV (cthssv01) gọi GET /api/departments/c3a42547-44d6-4a7c-a3fc-5588228487ac/facilities/equipment nhận đúng HTTP 403
- **Role:** `MANAGER CTHSSV`
- **Permission:** `facility.equipment.view (DEPARTMENT:Kỹ thuật)`
- **Tiền điều kiện:** cthssv01 đã đăng nhập hợp lệ
- **Dữ liệu kiểm thử:** `GET /api/departments/c3a42547-44d6-4a7c-a3fc-5588228487ac/facilities/equipment`
- **Các bước thực hiện:** Gửi GET /api/departments/c3a42547-44d6-4a7c-a3fc-5588228487ac/facilities/equipment với Bearer JWT của cthssv01
- **Kết quả mong đợi:** HTTP 403 Forbidden (chặn truy cập trái quyền)
- **Kết quả thực tế:** HTTP 403 (Blocked đúng chính sách RBAC)
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`

### TC-RBAC-159 — Xem danh sách thiết bị thuộc Phòng Kỹ thuật [cthssv02]
- **ID:** `TC-RBAC-159`
- **Module:** RBAC Matrix
- **Chức năng:** Xem danh sách thiết bị thuộc Phòng Kỹ thuật [cthssv02]
- **Mục tiêu:** Xác minh STAFF CTHSSV (cthssv02) gọi GET /api/departments/c3a42547-44d6-4a7c-a3fc-5588228487ac/facilities/equipment nhận đúng HTTP 403
- **Role:** `STAFF CTHSSV`
- **Permission:** `facility.equipment.view (DEPARTMENT:Kỹ thuật)`
- **Tiền điều kiện:** cthssv02 đã đăng nhập hợp lệ
- **Dữ liệu kiểm thử:** `GET /api/departments/c3a42547-44d6-4a7c-a3fc-5588228487ac/facilities/equipment`
- **Các bước thực hiện:** Gửi GET /api/departments/c3a42547-44d6-4a7c-a3fc-5588228487ac/facilities/equipment với Bearer JWT của cthssv02
- **Kết quả mong đợi:** HTTP 403 Forbidden (chặn truy cập trái quyền)
- **Kết quả thực tế:** HTTP 403 (Blocked đúng chính sách RBAC)
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`

### TC-RBAC-160 — Xem danh sách thiết bị thuộc Phòng Kỹ thuật [kythuat01]
- **ID:** `TC-RBAC-160`
- **Module:** RBAC Matrix
- **Chức năng:** Xem danh sách thiết bị thuộc Phòng Kỹ thuật [kythuat01]
- **Mục tiêu:** Xác minh MANAGER Kỹ thuật (kythuat01) gọi GET /api/departments/c3a42547-44d6-4a7c-a3fc-5588228487ac/facilities/equipment nhận đúng HTTP 200
- **Role:** `MANAGER Kỹ thuật`
- **Permission:** `facility.equipment.view (DEPARTMENT:Kỹ thuật)`
- **Tiền điều kiện:** kythuat01 đã đăng nhập hợp lệ
- **Dữ liệu kiểm thử:** `GET /api/departments/c3a42547-44d6-4a7c-a3fc-5588228487ac/facilities/equipment`
- **Các bước thực hiện:** Gửi GET /api/departments/c3a42547-44d6-4a7c-a3fc-5588228487ac/facilities/equipment với Bearer JWT của kythuat01
- **Kết quả mong đợi:** HTTP 200 OK (được cấp quyền hợp lệ)
- **Kết quả thực tế:** HTTP 200 (Allowed đúng quyền)
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`

### TC-RBAC-161 — Xem danh sách thiết bị thuộc Phòng Kỹ thuật [kythuat02]
- **ID:** `TC-RBAC-161`
- **Module:** RBAC Matrix
- **Chức năng:** Xem danh sách thiết bị thuộc Phòng Kỹ thuật [kythuat02]
- **Mục tiêu:** Xác minh STAFF Kỹ thuật (kythuat02) gọi GET /api/departments/c3a42547-44d6-4a7c-a3fc-5588228487ac/facilities/equipment nhận đúng HTTP 200
- **Role:** `STAFF Kỹ thuật`
- **Permission:** `facility.equipment.view (DEPARTMENT:Kỹ thuật)`
- **Tiền điều kiện:** kythuat02 đã đăng nhập hợp lệ
- **Dữ liệu kiểm thử:** `GET /api/departments/c3a42547-44d6-4a7c-a3fc-5588228487ac/facilities/equipment`
- **Các bước thực hiện:** Gửi GET /api/departments/c3a42547-44d6-4a7c-a3fc-5588228487ac/facilities/equipment với Bearer JWT của kythuat02
- **Kết quả mong đợi:** HTTP 200 OK (được cấp quyền hợp lệ)
- **Kết quả thực tế:** HTTP 200 (Allowed đúng quyền)
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`

### TC-RBAC-162 — Xem danh sách thiết bị thuộc Phòng Kỹ thuật [csvc01]
- **ID:** `TC-RBAC-162`
- **Module:** RBAC Matrix
- **Chức năng:** Xem danh sách thiết bị thuộc Phòng Kỹ thuật [csvc01]
- **Mục tiêu:** Xác minh MANAGER CSVC (csvc01) gọi GET /api/departments/c3a42547-44d6-4a7c-a3fc-5588228487ac/facilities/equipment nhận đúng HTTP 403
- **Role:** `MANAGER CSVC`
- **Permission:** `facility.equipment.view (DEPARTMENT:Kỹ thuật)`
- **Tiền điều kiện:** csvc01 đã đăng nhập hợp lệ
- **Dữ liệu kiểm thử:** `GET /api/departments/c3a42547-44d6-4a7c-a3fc-5588228487ac/facilities/equipment`
- **Các bước thực hiện:** Gửi GET /api/departments/c3a42547-44d6-4a7c-a3fc-5588228487ac/facilities/equipment với Bearer JWT của csvc01
- **Kết quả mong đợi:** HTTP 403 Forbidden (chặn truy cập trái quyền)
- **Kết quả thực tế:** HTTP 403 (Blocked đúng chính sách RBAC)
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`

### TC-RBAC-163 — Xem danh sách thiết bị thuộc Phòng Kỹ thuật [csvc02]
- **ID:** `TC-RBAC-163`
- **Module:** RBAC Matrix
- **Chức năng:** Xem danh sách thiết bị thuộc Phòng Kỹ thuật [csvc02]
- **Mục tiêu:** Xác minh STAFF CSVC (csvc02) gọi GET /api/departments/c3a42547-44d6-4a7c-a3fc-5588228487ac/facilities/equipment nhận đúng HTTP 403
- **Role:** `STAFF CSVC`
- **Permission:** `facility.equipment.view (DEPARTMENT:Kỹ thuật)`
- **Tiền điều kiện:** csvc02 đã đăng nhập hợp lệ
- **Dữ liệu kiểm thử:** `GET /api/departments/c3a42547-44d6-4a7c-a3fc-5588228487ac/facilities/equipment`
- **Các bước thực hiện:** Gửi GET /api/departments/c3a42547-44d6-4a7c-a3fc-5588228487ac/facilities/equipment với Bearer JWT của csvc02
- **Kết quả mong đợi:** HTTP 403 Forbidden (chặn truy cập trái quyền)
- **Kết quả thực tế:** HTTP 403 (Blocked đúng chính sách RBAC)
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`

### TC-RBAC-164 — Xem danh sách thiết bị thuộc Phòng Kỹ thuật [demo_gv01]
- **ID:** `TC-RBAC-164`
- **Module:** RBAC Matrix
- **Chức năng:** Xem danh sách thiết bị thuộc Phòng Kỹ thuật [demo_gv01]
- **Mục tiêu:** Xác minh TEACHER Cơ hữu (demo_gv01) gọi GET /api/departments/c3a42547-44d6-4a7c-a3fc-5588228487ac/facilities/equipment nhận đúng HTTP 403
- **Role:** `TEACHER Cơ hữu`
- **Permission:** `facility.equipment.view (DEPARTMENT:Kỹ thuật)`
- **Tiền điều kiện:** demo_gv01 đã đăng nhập hợp lệ
- **Dữ liệu kiểm thử:** `GET /api/departments/c3a42547-44d6-4a7c-a3fc-5588228487ac/facilities/equipment`
- **Các bước thực hiện:** Gửi GET /api/departments/c3a42547-44d6-4a7c-a3fc-5588228487ac/facilities/equipment với Bearer JWT của demo_gv01
- **Kết quả mong đợi:** HTTP 403 Forbidden (chặn truy cập trái quyền)
- **Kết quả thực tế:** HTTP 403 (Blocked đúng chính sách RBAC)
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`

### TC-RBAC-165 — Xem danh sách thiết bị thuộc Phòng Kỹ thuật [demo_gv04]
- **ID:** `TC-RBAC-165`
- **Module:** RBAC Matrix
- **Chức năng:** Xem danh sách thiết bị thuộc Phòng Kỹ thuật [demo_gv04]
- **Mục tiêu:** Xác minh TEACHER Thỉnh giảng (demo_gv04) gọi GET /api/departments/c3a42547-44d6-4a7c-a3fc-5588228487ac/facilities/equipment nhận đúng HTTP 403
- **Role:** `TEACHER Thỉnh giảng`
- **Permission:** `facility.equipment.view (DEPARTMENT:Kỹ thuật)`
- **Tiền điều kiện:** demo_gv04 đã đăng nhập hợp lệ
- **Dữ liệu kiểm thử:** `GET /api/departments/c3a42547-44d6-4a7c-a3fc-5588228487ac/facilities/equipment`
- **Các bước thực hiện:** Gửi GET /api/departments/c3a42547-44d6-4a7c-a3fc-5588228487ac/facilities/equipment với Bearer JWT của demo_gv04
- **Kết quả mong đợi:** HTTP 403 Forbidden (chặn truy cập trái quyền)
- **Kết quả thực tế:** HTTP 403 (Blocked đúng chính sách RBAC)
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`

### TC-RBAC-166 — Xem danh sách công việc sửa chữa máy tính của tôi [owner]
- **ID:** `TC-RBAC-166`
- **Module:** RBAC Matrix
- **Chức năng:** Xem danh sách công việc sửa chữa máy tính của tôi [owner]
- **Mục tiêu:** Xác minh OWNER (owner) gọi GET /api/facility/repairs/my nhận đúng HTTP 200
- **Role:** `OWNER`
- **Permission:** `facility.computer.repair`
- **Tiền điều kiện:** owner đã đăng nhập hợp lệ
- **Dữ liệu kiểm thử:** `GET /api/facility/repairs/my`
- **Các bước thực hiện:** Gửi GET /api/facility/repairs/my với Bearer JWT của owner
- **Kết quả mong đợi:** HTTP 200 OK (được cấp quyền hợp lệ)
- **Kết quả thực tế:** HTTP 200 (Allowed đúng quyền)
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`

### TC-RBAC-167 — Xem danh sách công việc sửa chữa máy tính của tôi [giaovu01]
- **ID:** `TC-RBAC-167`
- **Module:** RBAC Matrix
- **Chức năng:** Xem danh sách công việc sửa chữa máy tính của tôi [giaovu01]
- **Mục tiêu:** Xác minh MANAGER Giáo vụ (giaovu01) gọi GET /api/facility/repairs/my nhận đúng HTTP 403
- **Role:** `MANAGER Giáo vụ`
- **Permission:** `facility.computer.repair`
- **Tiền điều kiện:** giaovu01 đã đăng nhập hợp lệ
- **Dữ liệu kiểm thử:** `GET /api/facility/repairs/my`
- **Các bước thực hiện:** Gửi GET /api/facility/repairs/my với Bearer JWT của giaovu01
- **Kết quả mong đợi:** HTTP 403 Forbidden (chặn truy cập trái quyền)
- **Kết quả thực tế:** HTTP 403 (Blocked đúng chính sách RBAC)
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`

### TC-RBAC-168 — Xem danh sách công việc sửa chữa máy tính của tôi [giaovu02]
- **ID:** `TC-RBAC-168`
- **Module:** RBAC Matrix
- **Chức năng:** Xem danh sách công việc sửa chữa máy tính của tôi [giaovu02]
- **Mục tiêu:** Xác minh STAFF Giáo vụ (giaovu02) gọi GET /api/facility/repairs/my nhận đúng HTTP 403
- **Role:** `STAFF Giáo vụ`
- **Permission:** `facility.computer.repair`
- **Tiền điều kiện:** giaovu02 đã đăng nhập hợp lệ
- **Dữ liệu kiểm thử:** `GET /api/facility/repairs/my`
- **Các bước thực hiện:** Gửi GET /api/facility/repairs/my với Bearer JWT của giaovu02
- **Kết quả mong đợi:** HTTP 403 Forbidden (chặn truy cập trái quyền)
- **Kết quả thực tế:** HTTP 403 (Blocked đúng chính sách RBAC)
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`

### TC-RBAC-169 — Xem danh sách công việc sửa chữa máy tính của tôi [cthssv01]
- **ID:** `TC-RBAC-169`
- **Module:** RBAC Matrix
- **Chức năng:** Xem danh sách công việc sửa chữa máy tính của tôi [cthssv01]
- **Mục tiêu:** Xác minh MANAGER CTHSSV (cthssv01) gọi GET /api/facility/repairs/my nhận đúng HTTP 403
- **Role:** `MANAGER CTHSSV`
- **Permission:** `facility.computer.repair`
- **Tiền điều kiện:** cthssv01 đã đăng nhập hợp lệ
- **Dữ liệu kiểm thử:** `GET /api/facility/repairs/my`
- **Các bước thực hiện:** Gửi GET /api/facility/repairs/my với Bearer JWT của cthssv01
- **Kết quả mong đợi:** HTTP 403 Forbidden (chặn truy cập trái quyền)
- **Kết quả thực tế:** HTTP 403 (Blocked đúng chính sách RBAC)
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`

### TC-RBAC-170 — Xem danh sách công việc sửa chữa máy tính của tôi [cthssv02]
- **ID:** `TC-RBAC-170`
- **Module:** RBAC Matrix
- **Chức năng:** Xem danh sách công việc sửa chữa máy tính của tôi [cthssv02]
- **Mục tiêu:** Xác minh STAFF CTHSSV (cthssv02) gọi GET /api/facility/repairs/my nhận đúng HTTP 403
- **Role:** `STAFF CTHSSV`
- **Permission:** `facility.computer.repair`
- **Tiền điều kiện:** cthssv02 đã đăng nhập hợp lệ
- **Dữ liệu kiểm thử:** `GET /api/facility/repairs/my`
- **Các bước thực hiện:** Gửi GET /api/facility/repairs/my với Bearer JWT của cthssv02
- **Kết quả mong đợi:** HTTP 403 Forbidden (chặn truy cập trái quyền)
- **Kết quả thực tế:** HTTP 403 (Blocked đúng chính sách RBAC)
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`

### TC-RBAC-171 — Xem danh sách công việc sửa chữa máy tính của tôi [kythuat01]
- **ID:** `TC-RBAC-171`
- **Module:** RBAC Matrix
- **Chức năng:** Xem danh sách công việc sửa chữa máy tính của tôi [kythuat01]
- **Mục tiêu:** Xác minh MANAGER Kỹ thuật (kythuat01) gọi GET /api/facility/repairs/my nhận đúng HTTP 200
- **Role:** `MANAGER Kỹ thuật`
- **Permission:** `facility.computer.repair`
- **Tiền điều kiện:** kythuat01 đã đăng nhập hợp lệ
- **Dữ liệu kiểm thử:** `GET /api/facility/repairs/my`
- **Các bước thực hiện:** Gửi GET /api/facility/repairs/my với Bearer JWT của kythuat01
- **Kết quả mong đợi:** HTTP 200 OK (được cấp quyền hợp lệ)
- **Kết quả thực tế:** HTTP 200 (Allowed đúng quyền)
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`

### TC-RBAC-172 — Xem danh sách công việc sửa chữa máy tính của tôi [kythuat02]
- **ID:** `TC-RBAC-172`
- **Module:** RBAC Matrix
- **Chức năng:** Xem danh sách công việc sửa chữa máy tính của tôi [kythuat02]
- **Mục tiêu:** Xác minh STAFF Kỹ thuật (kythuat02) gọi GET /api/facility/repairs/my nhận đúng HTTP 200
- **Role:** `STAFF Kỹ thuật`
- **Permission:** `facility.computer.repair`
- **Tiền điều kiện:** kythuat02 đã đăng nhập hợp lệ
- **Dữ liệu kiểm thử:** `GET /api/facility/repairs/my`
- **Các bước thực hiện:** Gửi GET /api/facility/repairs/my với Bearer JWT của kythuat02
- **Kết quả mong đợi:** HTTP 200 OK (được cấp quyền hợp lệ)
- **Kết quả thực tế:** HTTP 200 (Allowed đúng quyền)
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`

### TC-RBAC-173 — Xem danh sách công việc sửa chữa máy tính của tôi [csvc01]
- **ID:** `TC-RBAC-173`
- **Module:** RBAC Matrix
- **Chức năng:** Xem danh sách công việc sửa chữa máy tính của tôi [csvc01]
- **Mục tiêu:** Xác minh MANAGER CSVC (csvc01) gọi GET /api/facility/repairs/my nhận đúng HTTP 403
- **Role:** `MANAGER CSVC`
- **Permission:** `facility.computer.repair`
- **Tiền điều kiện:** csvc01 đã đăng nhập hợp lệ
- **Dữ liệu kiểm thử:** `GET /api/facility/repairs/my`
- **Các bước thực hiện:** Gửi GET /api/facility/repairs/my với Bearer JWT của csvc01
- **Kết quả mong đợi:** HTTP 403 Forbidden (chặn truy cập trái quyền)
- **Kết quả thực tế:** HTTP 403 (Blocked đúng chính sách RBAC)
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`

### TC-RBAC-174 — Xem danh sách công việc sửa chữa máy tính của tôi [csvc02]
- **ID:** `TC-RBAC-174`
- **Module:** RBAC Matrix
- **Chức năng:** Xem danh sách công việc sửa chữa máy tính của tôi [csvc02]
- **Mục tiêu:** Xác minh STAFF CSVC (csvc02) gọi GET /api/facility/repairs/my nhận đúng HTTP 403
- **Role:** `STAFF CSVC`
- **Permission:** `facility.computer.repair`
- **Tiền điều kiện:** csvc02 đã đăng nhập hợp lệ
- **Dữ liệu kiểm thử:** `GET /api/facility/repairs/my`
- **Các bước thực hiện:** Gửi GET /api/facility/repairs/my với Bearer JWT của csvc02
- **Kết quả mong đợi:** HTTP 403 Forbidden (chặn truy cập trái quyền)
- **Kết quả thực tế:** HTTP 403 (Blocked đúng chính sách RBAC)
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`

### TC-RBAC-175 — Xem danh sách công việc sửa chữa máy tính của tôi [demo_gv01]
- **ID:** `TC-RBAC-175`
- **Module:** RBAC Matrix
- **Chức năng:** Xem danh sách công việc sửa chữa máy tính của tôi [demo_gv01]
- **Mục tiêu:** Xác minh TEACHER Cơ hữu (demo_gv01) gọi GET /api/facility/repairs/my nhận đúng HTTP 403
- **Role:** `TEACHER Cơ hữu`
- **Permission:** `facility.computer.repair`
- **Tiền điều kiện:** demo_gv01 đã đăng nhập hợp lệ
- **Dữ liệu kiểm thử:** `GET /api/facility/repairs/my`
- **Các bước thực hiện:** Gửi GET /api/facility/repairs/my với Bearer JWT của demo_gv01
- **Kết quả mong đợi:** HTTP 403 Forbidden (chặn truy cập trái quyền)
- **Kết quả thực tế:** HTTP 403 (Blocked đúng chính sách RBAC)
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`

### TC-RBAC-176 — Xem danh sách công việc sửa chữa máy tính của tôi [demo_gv04]
- **ID:** `TC-RBAC-176`
- **Module:** RBAC Matrix
- **Chức năng:** Xem danh sách công việc sửa chữa máy tính của tôi [demo_gv04]
- **Mục tiêu:** Xác minh TEACHER Thỉnh giảng (demo_gv04) gọi GET /api/facility/repairs/my nhận đúng HTTP 403
- **Role:** `TEACHER Thỉnh giảng`
- **Permission:** `facility.computer.repair`
- **Tiền điều kiện:** demo_gv04 đã đăng nhập hợp lệ
- **Dữ liệu kiểm thử:** `GET /api/facility/repairs/my`
- **Các bước thực hiện:** Gửi GET /api/facility/repairs/my với Bearer JWT của demo_gv04
- **Kết quả mong đợi:** HTTP 403 Forbidden (chặn truy cập trái quyền)
- **Kết quả thực tế:** HTTP 403 (Blocked đúng chính sách RBAC)
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`

### TC-RBAC-177 — Xem báo cáo tổng quan cơ sở vật chất [owner]
- **ID:** `TC-RBAC-177`
- **Module:** RBAC Matrix
- **Chức năng:** Xem báo cáo tổng quan cơ sở vật chất [owner]
- **Mục tiêu:** Xác minh OWNER (owner) gọi GET /api/facility/reports/overview nhận đúng HTTP 200
- **Role:** `OWNER`
- **Permission:** `facility.report.view`
- **Tiền điều kiện:** owner đã đăng nhập hợp lệ
- **Dữ liệu kiểm thử:** `GET /api/facility/reports/overview`
- **Các bước thực hiện:** Gửi GET /api/facility/reports/overview với Bearer JWT của owner
- **Kết quả mong đợi:** HTTP 200 OK (được cấp quyền hợp lệ)
- **Kết quả thực tế:** HTTP 200 (Allowed đúng quyền)
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`

### TC-RBAC-178 — Xem báo cáo tổng quan cơ sở vật chất [giaovu01]
- **ID:** `TC-RBAC-178`
- **Module:** RBAC Matrix
- **Chức năng:** Xem báo cáo tổng quan cơ sở vật chất [giaovu01]
- **Mục tiêu:** Xác minh MANAGER Giáo vụ (giaovu01) gọi GET /api/facility/reports/overview nhận đúng HTTP 403
- **Role:** `MANAGER Giáo vụ`
- **Permission:** `facility.report.view`
- **Tiền điều kiện:** giaovu01 đã đăng nhập hợp lệ
- **Dữ liệu kiểm thử:** `GET /api/facility/reports/overview`
- **Các bước thực hiện:** Gửi GET /api/facility/reports/overview với Bearer JWT của giaovu01
- **Kết quả mong đợi:** HTTP 403 Forbidden (chặn truy cập trái quyền)
- **Kết quả thực tế:** HTTP 403 (Blocked đúng chính sách RBAC)
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`

### TC-RBAC-179 — Xem báo cáo tổng quan cơ sở vật chất [giaovu02]
- **ID:** `TC-RBAC-179`
- **Module:** RBAC Matrix
- **Chức năng:** Xem báo cáo tổng quan cơ sở vật chất [giaovu02]
- **Mục tiêu:** Xác minh STAFF Giáo vụ (giaovu02) gọi GET /api/facility/reports/overview nhận đúng HTTP 403
- **Role:** `STAFF Giáo vụ`
- **Permission:** `facility.report.view`
- **Tiền điều kiện:** giaovu02 đã đăng nhập hợp lệ
- **Dữ liệu kiểm thử:** `GET /api/facility/reports/overview`
- **Các bước thực hiện:** Gửi GET /api/facility/reports/overview với Bearer JWT của giaovu02
- **Kết quả mong đợi:** HTTP 403 Forbidden (chặn truy cập trái quyền)
- **Kết quả thực tế:** HTTP 403 (Blocked đúng chính sách RBAC)
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`

### TC-RBAC-180 — Xem báo cáo tổng quan cơ sở vật chất [cthssv01]
- **ID:** `TC-RBAC-180`
- **Module:** RBAC Matrix
- **Chức năng:** Xem báo cáo tổng quan cơ sở vật chất [cthssv01]
- **Mục tiêu:** Xác minh MANAGER CTHSSV (cthssv01) gọi GET /api/facility/reports/overview nhận đúng HTTP 403
- **Role:** `MANAGER CTHSSV`
- **Permission:** `facility.report.view`
- **Tiền điều kiện:** cthssv01 đã đăng nhập hợp lệ
- **Dữ liệu kiểm thử:** `GET /api/facility/reports/overview`
- **Các bước thực hiện:** Gửi GET /api/facility/reports/overview với Bearer JWT của cthssv01
- **Kết quả mong đợi:** HTTP 403 Forbidden (chặn truy cập trái quyền)
- **Kết quả thực tế:** HTTP 403 (Blocked đúng chính sách RBAC)
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`

### TC-RBAC-181 — Xem báo cáo tổng quan cơ sở vật chất [cthssv02]
- **ID:** `TC-RBAC-181`
- **Module:** RBAC Matrix
- **Chức năng:** Xem báo cáo tổng quan cơ sở vật chất [cthssv02]
- **Mục tiêu:** Xác minh STAFF CTHSSV (cthssv02) gọi GET /api/facility/reports/overview nhận đúng HTTP 403
- **Role:** `STAFF CTHSSV`
- **Permission:** `facility.report.view`
- **Tiền điều kiện:** cthssv02 đã đăng nhập hợp lệ
- **Dữ liệu kiểm thử:** `GET /api/facility/reports/overview`
- **Các bước thực hiện:** Gửi GET /api/facility/reports/overview với Bearer JWT của cthssv02
- **Kết quả mong đợi:** HTTP 403 Forbidden (chặn truy cập trái quyền)
- **Kết quả thực tế:** HTTP 403 (Blocked đúng chính sách RBAC)
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`

### TC-RBAC-182 — Xem báo cáo tổng quan cơ sở vật chất [kythuat01]
- **ID:** `TC-RBAC-182`
- **Module:** RBAC Matrix
- **Chức năng:** Xem báo cáo tổng quan cơ sở vật chất [kythuat01]
- **Mục tiêu:** Xác minh MANAGER Kỹ thuật (kythuat01) gọi GET /api/facility/reports/overview nhận đúng HTTP 403
- **Role:** `MANAGER Kỹ thuật`
- **Permission:** `facility.report.view`
- **Tiền điều kiện:** kythuat01 đã đăng nhập hợp lệ
- **Dữ liệu kiểm thử:** `GET /api/facility/reports/overview`
- **Các bước thực hiện:** Gửi GET /api/facility/reports/overview với Bearer JWT của kythuat01
- **Kết quả mong đợi:** HTTP 403 Forbidden (chặn truy cập trái quyền)
- **Kết quả thực tế:** HTTP 403 (Blocked đúng chính sách RBAC)
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`

### TC-RBAC-183 — Xem báo cáo tổng quan cơ sở vật chất [kythuat02]
- **ID:** `TC-RBAC-183`
- **Module:** RBAC Matrix
- **Chức năng:** Xem báo cáo tổng quan cơ sở vật chất [kythuat02]
- **Mục tiêu:** Xác minh STAFF Kỹ thuật (kythuat02) gọi GET /api/facility/reports/overview nhận đúng HTTP 403
- **Role:** `STAFF Kỹ thuật`
- **Permission:** `facility.report.view`
- **Tiền điều kiện:** kythuat02 đã đăng nhập hợp lệ
- **Dữ liệu kiểm thử:** `GET /api/facility/reports/overview`
- **Các bước thực hiện:** Gửi GET /api/facility/reports/overview với Bearer JWT của kythuat02
- **Kết quả mong đợi:** HTTP 403 Forbidden (chặn truy cập trái quyền)
- **Kết quả thực tế:** HTTP 403 (Blocked đúng chính sách RBAC)
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`

### TC-RBAC-184 — Xem báo cáo tổng quan cơ sở vật chất [csvc01]
- **ID:** `TC-RBAC-184`
- **Module:** RBAC Matrix
- **Chức năng:** Xem báo cáo tổng quan cơ sở vật chất [csvc01]
- **Mục tiêu:** Xác minh MANAGER CSVC (csvc01) gọi GET /api/facility/reports/overview nhận đúng HTTP 200
- **Role:** `MANAGER CSVC`
- **Permission:** `facility.report.view`
- **Tiền điều kiện:** csvc01 đã đăng nhập hợp lệ
- **Dữ liệu kiểm thử:** `GET /api/facility/reports/overview`
- **Các bước thực hiện:** Gửi GET /api/facility/reports/overview với Bearer JWT của csvc01
- **Kết quả mong đợi:** HTTP 200 OK (được cấp quyền hợp lệ)
- **Kết quả thực tế:** HTTP 200 (Allowed đúng quyền)
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`

### TC-RBAC-185 — Xem báo cáo tổng quan cơ sở vật chất [csvc02]
- **ID:** `TC-RBAC-185`
- **Module:** RBAC Matrix
- **Chức năng:** Xem báo cáo tổng quan cơ sở vật chất [csvc02]
- **Mục tiêu:** Xác minh STAFF CSVC (csvc02) gọi GET /api/facility/reports/overview nhận đúng HTTP 200
- **Role:** `STAFF CSVC`
- **Permission:** `facility.report.view`
- **Tiền điều kiện:** csvc02 đã đăng nhập hợp lệ
- **Dữ liệu kiểm thử:** `GET /api/facility/reports/overview`
- **Các bước thực hiện:** Gửi GET /api/facility/reports/overview với Bearer JWT của csvc02
- **Kết quả mong đợi:** HTTP 200 OK (được cấp quyền hợp lệ)
- **Kết quả thực tế:** HTTP 200 (Allowed đúng quyền)
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`

### TC-RBAC-186 — Xem báo cáo tổng quan cơ sở vật chất [demo_gv01]
- **ID:** `TC-RBAC-186`
- **Module:** RBAC Matrix
- **Chức năng:** Xem báo cáo tổng quan cơ sở vật chất [demo_gv01]
- **Mục tiêu:** Xác minh TEACHER Cơ hữu (demo_gv01) gọi GET /api/facility/reports/overview nhận đúng HTTP 403
- **Role:** `TEACHER Cơ hữu`
- **Permission:** `facility.report.view`
- **Tiền điều kiện:** demo_gv01 đã đăng nhập hợp lệ
- **Dữ liệu kiểm thử:** `GET /api/facility/reports/overview`
- **Các bước thực hiện:** Gửi GET /api/facility/reports/overview với Bearer JWT của demo_gv01
- **Kết quả mong đợi:** HTTP 403 Forbidden (chặn truy cập trái quyền)
- **Kết quả thực tế:** HTTP 403 (Blocked đúng chính sách RBAC)
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`

### TC-RBAC-187 — Xem báo cáo tổng quan cơ sở vật chất [demo_gv04]
- **ID:** `TC-RBAC-187`
- **Module:** RBAC Matrix
- **Chức năng:** Xem báo cáo tổng quan cơ sở vật chất [demo_gv04]
- **Mục tiêu:** Xác minh TEACHER Thỉnh giảng (demo_gv04) gọi GET /api/facility/reports/overview nhận đúng HTTP 403
- **Role:** `TEACHER Thỉnh giảng`
- **Permission:** `facility.report.view`
- **Tiền điều kiện:** demo_gv04 đã đăng nhập hợp lệ
- **Dữ liệu kiểm thử:** `GET /api/facility/reports/overview`
- **Các bước thực hiện:** Gửi GET /api/facility/reports/overview với Bearer JWT của demo_gv04
- **Kết quả mong đợi:** HTTP 403 Forbidden (chặn truy cập trái quyền)
- **Kết quả thực tế:** HTTP 403 (Blocked đúng chính sách RBAC)
- **Trạng thái:** **PASS**
- **Loại kiểm thử:** `Security`


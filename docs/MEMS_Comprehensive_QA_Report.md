# BÁO CÁO KIỂM THỬ TOÀN DIỆN, RBAC & NGHIỆM THU HỆ THỐNG MEMS

> **Ngày kiểm thử & xuất báo cáo:** `2026-12-27`  
> **Môi trường kiểm thử:** Frontend `http://localhost:5173` · API Gateway `http://localhost:8080` · Eureka `8761` · MySQL 8.0  
> **Tài liệu đi kèm:**
> - Bộ 316 Test Case chi tiết (13 trường/TC): [MEMS_Full_Role_Test_Cases.md](./MEMS_Full_Role_Test_Cases.md) · [MEMS_Full_Role_Test_Cases.docx](./MEMS_Full_Role_Test_Cases.docx)
> - Ma trận Role – Permission – Module – API – UI: [MEMS_Role_Permission_Matrix.md](./MEMS_Role_Permission_Matrix.md)

---

## A. Kết quả khảo sát kiến trúc toàn hệ thống

### 1. Tổng quan Microservices & API Backend
Qua rà soát toàn bộ mã nguồn của 5 microservice (`APIGateway`, `IdentityService`, `PeopleService`, `ScheduleService`, `FacilityService`):
- **Tổng số Controller:** **49 Controllers** phục vụ **194 REST Endpoints** (gồm API công khai qua Gateway và API nội bộ `/internal/**` bảo vệ bằng `X-Internal-Api-Key` + `InternalApiFilter`).
- **4 Module thương mại được quản lý bởi Ed25519 License Key (`MEMS-2026-ALL`):**
  1. `STUDENT_MANAGEMENT` — Quản lý học sinh, sinh viên, môn học, chương trình đào tạo, lớp học.
  2. `SCHEDULE_MANAGEMENT` — Cấu hình khung tiết, thời khóa biểu theo lớp/giáo viên/phòng, lịch bận, tự động xếp lịch (`AutoScheduleSolver`).
  3. `FACILITY_MANAGEMENT` — Quản lý phòng học, phòng máy, thiết bị, linh kiện có serial, kho vật tư, sự cố, sửa chữa, chi phí, cảnh báo leo thang và 5 báo cáo thống kê.
  4. `TEACHER_ASSIGNMENT` — Quản lý hồ sơ giáo viên, chuyên môn, định mức tiết dạy (`CO_HUU` / `THINH_GIANG`) và phân công giảng dạy.
- **Cơ chế bảo vệ đa tầng ở Backend:**
  1. `JwtAuthenticationFilter` + `SecurityConfig` (kiểm tra chữ ký HMAC-SHA256, thời hạn token, trạng thái tài khoản).
  2. `OrganizationModuleGuard` (kiểm tra trạng thái module trong License trước khi cho phép đọc/ghi).
  3. `@PreAuthorize` + `Actor.requirePermissionIn(code, departmentId)` + `FacilityHeadGuard` (kiểm tra quyền hiệu lực theo phạm vi `ORGANIZATION` hoặc `DEPARTMENT`, chống vượt quyền ngang/dọc và IDOR).

### 2. Tổng quan Routes & Guard trên Frontend
- **Tổng số Route trong `frontend/src/app/app.tsx`:** **36 Routes** chia thành 3 Workspace (`Tổ chức`, `Đào tạo`, `Cá nhân`) và nhóm xác thực (`/dang-nhap`, `/doi-mat-khau-tam`, `/khong-co-quyen`).
- **4 lớp kiểm soát hiển thị giao diện:**
  1. `ProtectedRoute`: Chặn hoàn toàn `GUEST` chưa đăng nhập và bắt buộc đổi mật khẩu nếu `mustChangePassword = true`.
  2. `ModuleGuard`: Chặn truy cập trực tiếp bằng URL nếu module tương ứng không ở trạng thái `ENABLED`.
  3. `PermissionGuard` (kèm cờ `ownerOnly`, `studentOnly`, `excludePureStudent`): Chặn nhập URL trực tiếp trái vai trò/quyền.
  4. `usePermission().can(...)` & `useDepartmentScope()`: Ẩn hoàn toàn menu, tab và từng nút thao tác (`Thêm`, `Sửa`, `Xoá`, `Huỷ`, `Duyệt`, `Từ chối`, `Cấp tài khoản`, `Giao việc`) khi người dùng không nắm giữ đúng mã quyền.

### 3. Hệ thống Role, Position & Permission thực tế trong Database
- **9 Role trong `mems_identity_db.role`:**
  - 5 Role chính đang vận hành Single-Organization: `OWNER`, `MANAGER`, `STAFF`, `TEACHER`, `STUDENT`.
  - 4 Role danh mục hệ thống/legacy không cấp cho người dùng tổ chức mới: `SUPER_ADMIN`, `ADMIN` (legacy đã thay bằng `OWNER`), `ORG_ADMIN`, `GENERAL_MANAGER`.
- **65 Quyền chuẩn (`PermissionCatalog`)** được Việt hóa 100% tên hiển thị trên giao diện và gom thành **4 Gói quyền (`PermissionBundle`)** cùng **11 Chức vụ (`Position`)** gắn theo 4 phòng ban (`Phòng CTHSSV`, `Phòng Giáo vụ`, `Phòng Kỹ thuật`, `Phòng Quản lý Cơ sở vật chất`).
- **Cơ chế tổng hợp Access Profile (`AccessProfileService`):**
  - `OWNER`: Toàn quyền quản trị nghiệp vụ trong các module được License cấp phép, **ngoại trừ** các API Setup/Installer (`/api/v1/installer/**`) và chỉnh sửa License/Module.
  - `MANAGER` / `STAFF` / `TEACHER`: Quyền hiệu lực = hợp nhất `(role_permission)` + `(position_permission của các chức vụ đang giữ trong phòng ban)` + `(delegation_permission còn hiệu lực)`, có lọc theo module đang bật của tổ chức và phòng ban.
  - `STUDENT`: Chỉ nhận đúng 3 quyền tự phục vụ (`student.self.view`, `class.self.view`, `schedule.self.view`).

---

## B. Kết quả kiểm thử chuyên sâu `STUDENT` & Phân tích trần License `100/100`

### 1. Hiện trạng tài khoản `STUDENT` và giới hạn License
- Trong `mems_people_db.student`: Đã có đầy đủ **300 hồ sơ sinh viên** (`DEMO-SV-001` đến `DEMO-SV-300`) gắn hợp lệ vào **18 lớp học** thuộc **9 chương trình đào tạo**.
- Trong `mems_identity_db.account`: Đang có đúng **100 / 100 tài khoản active** (`1 OWNER` + `4 MANAGER` + `36 STAFF` + `59 STAFF+TEACHER`), chạm đúng trần `maxUsers = 100` của License `MEMS-2026-ALL`. Do đó hiện có **`0` tài khoản đăng nhập `STUDENT`** trong bảng `account`.
- Trong `.env` và source code khách hàng **chỉ lưu `LICENSE_PUBLIC_KEY` (Ed25519)**, hoàn toàn không lưu Private Key (đúng chuẩn bảo mật thương mại On-Premise).
- Tuân thủ nghiêm ngặt nguyên tắc kiểm thử an toàn: **Không bypass License, không giả mạo chữ ký, không xóa tài khoản demo hiện có để lấy slot**.

### 2. Phạm vi đã kiểm thử và xác minh cho `STUDENT`
1. **Kiểm thử chạm trần License trên Live API & Live Browser (`TC-STU-001`, `TC-UI-009`):**
   - Gọi `POST /students/{id}/account` và bấm nút `Cấp tài khoản` trên `/dao-tao/sinh-vien` → Backend chặn chính xác với **HTTP 409 `USER_LIMIT_EXCEEDED`**, giao diện hiển thị đúng Toast tiếng Việt: *"Đã đạt giới hạn số lượng tài khoản tối đa theo License."* (đã sửa lỗi ánh xạ nhầm `BUG-010`).
2. **Kiểm thử Bảo mật & Chống IDOR ở tầng Controller/Security (`StudentControllerSecurityTest` — 7/7 PASS, `TC-STU-003..009`):**
   - `STUDENT` đọc `GET /students/me` → **HTTP 200** (đúng hồ sơ cá nhân).
   - `STUDENT` đọc `GET /students/me/classes` → **HTTP 200** (đúng lớp đang theo học).
   - `STUDENT` gọi `GET /students` (xem danh sách toàn trường) → **HTTP 403 Forbidden**.
   - **Chống IDOR đọc:** `STUDENT A` (`stu-001`) gọi `GET /students/stu-002` → **HTTP 403 Forbidden**.
   - **Chống IDOR ghi:** `STUDENT A` gọi `PUT /students/stu-002` → **HTTP 403 Forbidden**.
   - `STUDENT` gọi `POST /students`, `DELETE /students/{id}`, `POST /students/{id}/account` → **HTTP 403 Forbidden**.
   - Tài khoản nhân sự không có hồ sơ sinh viên gọi `GET /students/me` → **HTTP 404 `STUDENT_NOT_FOUND`**.
3. **Kiểm thử Giao diện, Workspace & Route Guard (`student-portal-and-rbac.test.tsx` — 5/5 PASS & `facility-workflows.test.tsx`, `TC-STU-010..014`):**
   - `STUDENT` có 3 quyền `*.self.view` đăng nhập được đưa thẳng tới `/sinh-vien`, chỉ thấy duy nhất khu **Cá nhân** (`Cổng sinh viên`, `Lịch của tôi`, `Báo sự cố phòng máy`, `Thông báo`, `Hồ sơ`), không còn bị đẩy nhầm sang `/dao-tao/lop-cua-toi` của giáo viên (`BUG-006`).
   - `TEACHER` và `OWNER` hoàn toàn không nhìn thấy menu `Cổng sinh viên` và bị chặn nếu gõ thẳng URL `/sinh-vien`.
   - Giao diện `/sinh-vien` hiển thị đầy đủ thông tin sinh viên, lớp học, trạng thái `Đang học` hoặc `EmptyState` *"Chưa vào lớp"*, không có bất kỳ nút sửa/xóa trái phép nào.
   - Luồng sinh viên báo sự cố phòng máy (`/bao-su-co`) hoạt động và nhận phản hồi tự động giao kỹ thuật viên.
4. **Trạng thái trung thực đối với 2 kịch bản cần tài khoản `STUDENT` live trong DB (`TC-STU-001`, `TC-STU-002`):**
   - Đánh dấu **`BLOCKED`** do trần License `maxUsers = 100/100`.
   - **Phương án mở rộng an toàn khi cần demo đăng nhập trực tiếp bằng tài khoản Sinh viên:** Kỹ sư triển khai dùng Private Key nội bộ của công ty chạy `scripts/license-tool.mjs` phát hành License mới với `maxUsers = 450`, kích hoạt qua `POST /api/v1/installer/license/activate`, sau đó bấm `Cấp tài khoản` ngay trên trang `/dao-tao/sinh-vien`.

---

## C. Bảng đối chiếu UI vs Backend theo từng Role × Module × Button

| Role (Tài khoản test) | Workspace & Menu hiển thị | Trang truy cập được | Button thao tác hiển thị | Button bị ẩn (Đúng RBAC) | API được phép (`200/201`) | API bị chặn (`401/403/409`) | Kết quả |
|---|---|---|---|---|---|---|---|
| **GUEST** *(chưa login)* | Không có sidebar/workspace | Chỉ `/dang-nhap` | `Đăng nhập` | Không có nút `Đăng ký tài khoản` hay `Tạo tổ chức` | `GET /api/v1/setup/status`, `GET /api/v1/modules`, `POST /api/v1/auth/login` | Mọi API nghiệp vụ → `401`; `/auth/register` → `401` | **PASS** |
| **OWNER** (`owner`) | `Tổ chức`, `Đào tạo`, `Cá nhân` *(ẩn `/sinh-vien`)* | Toàn bộ trang quản trị 4 module + `/to-chuc/nhat-ky` | CRUD phòng ban, chức vụ, nhân sự, GV, SV, môn, CTĐT, lớp, lịch, auto-schedule, phòng, thiết bị, kho, ủy quyền | **Ẩn** nút bật/tắt Module, **ẩn** form Setup/nhập License trên `/to-chuc/module` | Toàn bộ API nghiệp vụ & báo cáo của 4 module (`200/201`) | `POST /api/v1/installer/**` → `401/403`; `PUT /organizations/my/modules` → `405`; tạo user thứ 101 → `409 USER_LIMIT_EXCEEDED` | **PASS** |
| **STAFF Giáo vụ** (`giaovu02`) | `Đào tạo` (Lớp, Môn, CTĐT, Lịch học, Tự động xếp lịch, Cấu hình lịch) + `Cá nhân` | `/dao-tao/lop-hoc`, `/mon-hoc`, `/chuong-trinh-dao-tao`, `/lich-hoc`, `/tu-dong-xep-lich`, `/cau-hinh-lich`, `/ho-so` | Môn/CTĐT/Lớp CRUD; trên `/lich-hoc` hiện **`Xếp buổi học`**, **`Sửa`**, **`Huỷ`**; tạo/xác nhận Draft; Duyệt lịch bận GV | **Ẩn** khu `Tổ chức`; **ẩn** menu `Sinh viên`, `Giáo viên`, `CSVC`; **ẩn** nút **`Xoá`** buổi học & **ẩn** nút lưu Định mức GV | API Môn, CTĐT, Lớp, `/teachers/assignable`, Xếp/Sửa/Huỷ lịch, Auto-Schedule, Duyệt lịch bận (`200/201`) | `DELETE .../schedules/{id}` → `403`; `PUT /teachers/workload-defaults` → `403`; `GET /students` → `403`; `GET /api/facility/stock/**` → `403` | **PASS** |
| **STAFF CTHSSV** (`cthssv02`) | `Đào tạo` (Sinh viên, Lớp học) + `Cá nhân` | `/dao-tao/sinh-vien`, `/dao-tao/lop-hoc`, `/bao-su-co`, `/yeu-cau-cua-toi`, `/thong-bao`, `/ho-so` | Trên `/sinh-vien`: **`Thêm sinh viên`**, **`Sửa`**, **`Cấp tài khoản`** | **Ẩn** nút **`Xoá`** sinh viên; trên `/lop-hoc` **ẩn** toàn bộ nút Thêm/Sửa/Xóa lớp; **ẩn** khu Tổ chức, Lịch học, CSVC | `GET/POST/PUT /students`, `GET /classes` (`200/201`) | `DELETE /students/{id}` → `403`; `POST /classes` → `403`; `POST .../schedule-drafts` → `403`; `GET /teachers` → `403` | **PASS** |
| **STAFF Kỹ thuật** (`kythuat02`) | `Đào tạo` (Phòng & thiết bị, Sự cố, Việc sửa chữa, Kho linh kiện) + `Cá nhân` | `/dao-tao/co-so-vat-chat`, `/su-co`, `/sua-chua`, `/kho`, `/may-tinh/:id` | Trên `/co-so-vat-chat`: **`+ Thêm thiết bị`**, **`Sửa`** thiết bị, linh kiện máy tính; xử lý sửa chữa; **`Yêu cầu xuất kho`** | **Ẩn** bảng Phòng học & nút **`+ Thêm phòng`** / Sửa / Xoá phòng; **ẩn** nút **`Nhập kho`** / **`Duyệt xuất kho`** / **`Giao việc thủ công`** | API Thiết bị, Máy tính, Linh kiện phòng Kỹ thuật, `/repairs/my`, hoàn tất sửa chữa, tạo yêu cầu xuất kho (`200/201`) | `GET/POST .../facilities/rooms` → `403`; `POST /stock/components` → `403`; `POST .../assign` (Trưởng CSVC) → `403`; phòng ban khác → `403` | **PASS** |
| **STAFF CSVC** (`csvc02`) | `Đào tạo` (Phòng & thiết bị, Sự cố) + `Cá nhân` | `/dao-tao/co-so-vat-chat`, `/dao-tao/co-so-vat-chat/su-co` | **`+ Thêm phòng`**, **`Sửa`** phòng, **`Báo cáo sự cố`** | **Ẩn** nút **`Xoá`** phòng; **ẩn** nút Thêm/Sửa/Xóa thiết bị; **ẩn** menu Kho, Chi phí, Báo cáo CSVC | `GET/POST/PUT .../facilities/rooms` (Phòng CSVC), báo sự cố (`200/201`) | `DELETE .../rooms/{id}` → `403`; `POST .../equipment` → `403`; phòng ban khác (`Phòng Kỹ thuật`) → `403`; `/stock/**` → `403` | **PASS** |
| **TEACHER** (`demo_gv01`) | `Đào tạo` *(chỉ `Lớp của tôi`)* + `Cá nhân` (`Lịch của tôi`, `Báo sự cố`, `Đơn của tôi`, `Thông báo`, `Hồ sơ`) | `/dao-tao/lop-cua-toi`, `/lich-cua-toi`, `/bao-su-co`, `/yeu-cau-cua-toi`, `/thong-bao`, `/ho-so` | **`Đăng ký lịch bận`**, **`Xoá`** lịch bận chờ duyệt của chính mình, gửi báo sự cố, gửi đơn cá nhân | **Ẩn** khu `Tổ chức`; **ẩn** `Cổng sinh viên`; **ẩn** toàn bộ nút quản trị lớp/môn/lịch/duyệt lịch bận | `GET /teachers/me`, `GET /classes/my`, `GET /api/schedules/me`, `GET/POST/DELETE .../me/unavailable-times` (`200/201`) | Đọc/duyệt lịch bận GV khác → `403`; tự duyệt lịch bận của mình → `403`; sửa định mức/cấu hình lịch → `403`; đọc hồ sơ GV khác → `403` | **PASS** |
| **MANAGER** (`giaovu01`, `cthssv01`, `kythuat01`, `csvc01`) | Theo đúng chức vụ phòng ban đang giữ *(không tự sinh quyền ngầm từ tên role)* | Các trang thuộc quyền của chức vụ trong phòng ban + `/ho-so`, `/thong-bao` | Các nút tương ứng quyền chức vụ thực tế | **Ẩn** các nút của Trưởng phòng (`DEPT_HEAD`) khi tài khoản chưa được gán chức vụ `Trưởng phòng ban` | Các API thuộc phạm vi chức vụ hiện giữ (`200`) | Tự đăng ký lịch bận GV (`selfAvail=False`) → `403`; duyệt đơn Trưởng phòng khi chưa giữ `DEPT_HEAD` → `403` | **PASS** |
| **STUDENT** *(MockMvc + Vitest; Live login BLOCKED bởi License 100/100)* | Chỉ duy nhất khu `Cá nhân` (`Cổng sinh viên`, `Lịch của tôi`, `Báo sự cố`, `Thông báo`, `Hồ sơ`) | `/sinh-vien`, `/lich-cua-toi`, `/bao-su-co`, `/thong-bao`, `/ho-so` | **`Gửi báo cáo sự cố`**, **`Đổi mật khẩu`** | **Ẩn** hoàn toàn khu `Tổ chức` & `Đào tạo` (kể cả `Lớp của tôi` của GV); **ẩn** mọi nút sửa/xóa hồ sơ SV | `GET /students/me`, `GET /students/me/classes`, `GET /api/schedules/me`, `POST /api/facility/incidents` (`200/201`) | `GET /students` → `403`; IDOR `GET/PUT /students/{otherId}` → `403`; `POST/DELETE /students` → `403` | **PASS** *(2 TC Live BLOCKED)* |

---

## D. Thống kê tổng hợp 316 Test Case đã thực thi

- **Tổng số Test Case:** **316** (lưu đầy đủ 13 trường/test case trong [MEMS_Full_Role_Test_Cases.md](./MEMS_Full_Role_Test_Cases.md) và [MEMS_Full_Role_Test_Cases.docx](./MEMS_Full_Role_Test_Cases.docx))
  - **PASS:** **314 / 316** (`99.37%`)
  - **FAIL:** **0 / 316** (`0.00%`)
  - **BLOCKED:** **2 / 316** (`0.63%` — `TC-STU-001`, `TC-STU-002` do giới hạn License `maxUsers = 100/100`)
  - **NOT TESTED:** **0 / 316** (`0.00%`)

---

## E. Chi tiết 12 Lỗi phát hiện, Nguyên nhân gốc & Cách khắc phục (`BUG-001` → `BUG-012`)

1. **`BUG-001` (Critical — FacilityService SQL Crash `500`):**
   - *Triệu chứng:* `GET /api/facility/reports/components` trả `HTTP 500` (`SQLSyntaxErrorException` gần `si.org_idWHERE`).
   - *Nguyên nhân:* Thiếu khoảng trắng trước mệnh đề `WHERE` trong chuỗi SQL ghép nối tại `FacilityReportService.java`.
   - *Khắc phục & Kiểm thử lại:* Thêm khoảng trắng chuẩn trước `WHERE` trong `FacilityReportService.java`; rebuild `facility-service` → API và trang `/dao-tao/co-so-vat-chat/bao-cao` trả `HTTP 200 OK`.
2. **`BUG-002` (Critical — ScheduleService Missing Outbox/Inbox Tables & Collation):**
   - *Triệu chứng:* `GET /api/departments/{id}/schedules/impacts` lỗi do thiếu bảng `session_impact`, `inbox_event`, `consumer_aggregate_state` và xung đột collation `utf8mb4_0900_ai_ci` vs `utf8mb4_unicode_ci`.
   - *Khắc phục & Kiểm thử lại:* Tạo và áp dụng migration `docs/phase-1/migrations/66_schedule_inbox_and_session_impact.sql` đồng bộ `COLLATE=utf8mb4_unicode_ci` → API trả `200 OK`, luồng đồng bộ sự kiện sạch lỗi.
3. **`BUG-003` (High — Cross-Department Repairer Assignment Failure):**
   - *Triệu chứng:* Báo sự cố thiết bị tại phòng học (thuộc `Phòng Quản lý CSVC`) không tự động giao được cho kỹ thuật viên (thuộc `Phòng Kỹ thuật`), giao thủ công bị từ chối `400 INVALID_REPAIRER`.
   - *Nguyên nhân:* `IncidentWorkflowService` chỉ tìm kỹ thuật viên trong nội bộ phòng ban sở hữu phòng học (`CSVC`), nơi không có nhân sự giữ quyền `facility.computer.repair`.
   - *Khắc phục & Kiểm thử lại:* Bổ sung cơ chế `resolveRepairerCandidates` trong `IncidentWorkflowService.java` fallback tìm kỹ thuật viên toàn tổ chức `people.repairers(orgId, null)` khi phòng ban sở hữu thiết bị không có kỹ thuật viên tại chỗ → Luồng báo sự cố → tự động phân công → hoàn tất sửa chữa → khai báo & duyệt chi phí đạt `200 OK` end-to-end.
4. **`BUG-004` (Medium — Unhandled `405` / `400` Falling Into `500`):**
   - *Triệu chứng:* Gửi sai HTTP Method (ví dụ `PUT /api/v1/organizations/my/modules`) hoặc thiếu query parameter bắt buộc bị rơi vào handler `Exception.class` trả `HTTP 500`.
   - *Khắc phục & Kiểm thử lại:* Bổ sung `@ExceptionHandler` cho `HttpRequestMethodNotSupportedException` (`405`) và `MissingServletRequestParameterException` (`400`) trong `GlobalExceptionHandler.java` của cả 4 microservice → Trả đúng `405` và `400`.
5. **`BUG-005` (Medium — `TeacherController` Missing `OWNER` Role Bypass):**
   - *Triệu chứng:* `POST /teachers`, `PUT /teachers/{staffId}`, `PUT /teachers/{staffId}/subjects` chỉ kiểm tra `hasAuthority(...)` mà thiếu `hasRole('OWNER') or`.
   - *Khắc phục & Kiểm thử lại:* Bổ sung `hasRole('OWNER') or` trên cả 3 endpoint trong `TeacherController.java` → `OWNER` thao tác trực tiếp đạt `200/201`.
6. **`BUG-006` (High — `STUDENT` vs `TEACHER` Workspace & `/sinh-vien` Route Collision):**
   - *Triệu chứng:* `STUDENT` có quyền `class.self.view` bị `canEnterAcademicWorkspace` nhận nhầm là giáo viên và đẩy sang `/dao-tao/lop-cua-toi`; ngược lại `OWNER` và `TEACHER` nhìn thấy menu `Cổng sinh viên` (`/sinh-vien`).
   - *Khắc phục & Kiểm thử lại:* Tách `SELF_ONLY_PERMISSIONS`, bổ sung cờ `studentOnly` và `excludePureStudent` trong `nav.ts`, `guards.tsx`, `app.tsx` → Xác nhận qua Vitest (`student-portal-and-rbac.test.tsx`) và trình duyệt live.
7. **`BUG-007` (Medium — `SchedulePage` Edit Button & Room Filter Dropdown):**
   - *Triệu chứng:* Người dùng có quyền `schedule.update` (như `giaovu02`) bị ẩn nút `Sửa` buổi học vì UI chỉ kiểm tra mã cũ `schedule.edit`; ngoài ra khi lọc 1 phòng học, dropdown `Phòng học` bị co lại chỉ còn đúng 1 phòng đang lọc.
   - *Khắc phục & Kiểm thử lại:* Kiểm tra `can(PERM.scheduleUpdate) || can(PERM.scheduleEdit)` và dùng `knownRoomsRef` tích lũy danh mục phòng trong `schedule-page.tsx` → Đã xác nhận `PASS` trên trình duyệt live.
8. **`BUG-008` (Medium — `/to-chuc/nhat-ky` Placeholder Page):**
   - *Triệu chứng:* Trang `/to-chuc/nhat-ky` vẫn trỏ tới `BackendDependencyPage` trong khi Backend đã có cả `GET /api/audit-logs` (`PeopleService`) và `GET /api/v1/organizations/my/audit-logs` (`IdentityService`).
   - *Khắc phục & Kiểm thử lại:* Xây dựng `OrgAuditLogsPage` (`org-audit-logs-page.tsx`) gồm 2 tab (*Nhật ký nghiệp vụ* & *Tài khoản & Bản quyền*), kết nối route và menu → Hiển thị 1.093 bản ghi nhật ký nghiệp vụ + nhật ký kích hoạt License trên trình duyệt live.
9. **`BUG-009` (Low — React `validateDOMNesting` Warning on Curriculum Detail):**
   - *Triệu chứng:* Mở `/dao-tao/chuong-trinh-dao-tao/:id` sinh lỗi Console `<div> cannot appear as a descendant of <p>` ở phần `eyebrow` của `PageHeader`.
   - *Khắc phục & Kiểm thử lại:* Đổi thẻ bọc `eyebrow` sang `<span>` trong `curriculum-detail-page.tsx` → `0` lỗi/cảnh báo trên Console.
10. **`BUG-010` (Medium — `IdentityClient` Masking `409 USER_LIMIT_EXCEEDED` as `ACCOUNT_EXISTS`):**
    - *Triệu chứng:* Khi `OWNER` bấm `Cấp tài khoản` cho sinh viên lúc tổ chức đã đầy `100/100` user, `IdentityService` trả `409 USER_LIMIT_EXCEEDED` nhưng `PeopleService` (`IdentityClient.java`) bắt mọi `409` thành `ACCOUNT_EXISTS`, khiến UI báo sai *"Tên đăng nhập đã tồn tại trong hệ thống."*
    - *Khắc phục & Kiểm thử lại:* Bổ sung `USER_LIMIT_EXCEEDED` và `LICENSE_EXPIRED` vào `PeopleService/ErrorCode.java` và phân tích mã lỗi gốc trong `IdentityClient.mapProvisioningClientError` → Trình duyệt hiển thị chính xác *"Đã đạt giới hạn số lượng tài khoản tối đa theo License."*
11. **`BUG-011` (High — `giaovu02` `403` on `/teachers/assignable` & Empty Class Dropdown in `SessionDialog`):**
    - *Triệu chứng:* `giaovu02` mở dialog `Xếp buổi học` trên `/dao-tao/lich-hoc` gặp lỗi `403` khi tải danh sách giáo viên (`GET /teachers/assignable` chỉ cho `class.assign_teacher`) và dropdown `Lớp học` bị rỗng (`0` lớp) vì `SessionDialog` truyền cứng `departmentId = Phòng Giáo vụ` lọc mất toàn bộ 18 lớp do `owner` khởi tạo.
    - *Khắc phục & Kiểm thử lại:* Cho phép `schedule.create`, `schedule.update`, `schedule.edit` gọi `GET /teachers/assignable` trong `TeacherController.java` và để Backend `SchoolClassService` tự áp dụng phạm vi `class.view` chuẩn thay vì truyền cứng `departmentId` ở `SessionDialog` → `giaovu02` thấy đủ 18 lớp, 20+ giáo viên, tạo & huỷ buổi học thành công với `0` lỗi `403`.
12. **`BUG-012` (High — `kythuat02` `403` Room List Error Blocking Equipment Management on `/dao-tao/co-so-vat-chat`):**
    - *Triệu chứng:* `kythuat02` (`Kỹ thuật viên thiết bị` có quyền thiết bị/máy tính nhưng không có `facility.room.view`) mở `/dao-tao/co-so-vat-chat` bị gọi tự động `GET .../facilities/rooms` → `403 Forbidden`, hiển thị thẻ lỗi chặn không cho xem/thêm thiết bị trong phòng ban.
    - *Khắc phục & Kiểm thử lại:* Bổ sung chế độ `isEquipmentOnlyViewer` trong `facility-page.tsx` (tắt gọi `/rooms`, ẩn bảng phòng học, hiển thị trực tiếp thẻ *"Thiết bị thuộc phòng ban"* và nút *"+ Thêm thiết bị"*) → `0` lỗi `403`, giao diện sạch và đúng phân quyền.

*(Ngoài ra đã cập nhật 2 unit test `OutboxEventRepositoryTest.java` và `DelegationExpiryTest.java` dùng `Instant.now()` thay cho mốc thời gian cứng tháng 11/2026 để bộ test Maven luôn chạy đúng theo thời gian thực).*

---

## F. Ghi chú Nghiệp vụ & Dữ liệu Demo cần Product Owner lưu ý (Chưa tự ý thay đổi)

1. **4 tài khoản `MANAGER` demo (`cthssv01`, `giaovu01`, `kythuat01`, `csvc01`) chưa được gán chức vụ `Trưởng phòng ban` (`DEPT_HEAD`):**
   - Trong `mems_identity_db`, 4 tài khoản này có `account_role = MANAGER`. Tuy nhiên trong `mems_people_db.member_position`, cả 4 đang giữ chức vụ chuyên viên (`Chuyên viên CTHSSV`, `Chuyên viên Giáo vụ`, `Kỹ thuật viên thiết bị`, `Chuyên viên quản lý phòng học`), còn chức vụ `Trưởng phòng ban` (`system_code = DEPT_HEAD`) hiện có `0` người giữ.
   - Hệ thống MEMS phân quyền chặt theo `system_code = DEPT_HEAD` (không dựa trên tên hay role `MANAGER` thuần) cho các tác vụ phê duyệt cấp Trưởng phòng (duyệt nghỉ việc, duyệt điều chuyển 4 bước, duyệt đóng/hủy lớp, Trưởng phòng CSVC giao việc/duyệt chi phí). Nếu muốn 4 tài khoản `*01` đóng vai trò Trưởng phòng thực thụ khi demo, `OWNER` chỉ cần vào `/to-chuc/nhan-su` → bấm `Đổi chức vụ` → tích thêm `Trưởng phòng ban` cho 4 tài khoản này.
2. **Trường hiển thị `organizationConfigured` trong `GET /api/v1/setup/status`:**
   - Khi hệ thống kích hoạt trực tiếp qua `BOOTSTRAP_LICENSE_KEY` trong `.env`, trường thông tin tổ chức phụ (`address`/`phone`) chưa nhập nên `organizationConfigured` trả `false` dù License `MEMS-2026-ALL` đã kích hoạt 100% và mọi chức năng đăng nhập/nghiệp vụ hoạt động bình thường. Không ảnh hưởng tới bất kỳ luồng bảo mật hay nghiệp vụ nào.

---

## G. Kết quả Kiểm thử Hồi quy (Regression), Build & Dọn dữ liệu `TEST-*`

### 1. Automated Unit / Integration Tests & Production Builds
| Thành phần | Lệnh kiểm tra | Kết quả |
|---|---|---|
| **IdentityService** | `.\mvnw.cmd test` | **PASS (`BUILD SUCCESS`, 0 lỗi)** |
| **PeopleService** | `.\mvnw.cmd test` (gồm `StudentControllerSecurityTest` mới) | **PASS (`402/402 tests`, 0 lỗi)** |
| **ScheduleService** | `.\mvnw.cmd test` | **PASS (`126/126 tests`, 0 lỗi)** |
| **FacilityService** | `.\mvnw.cmd test` | **PASS (`46/46 tests`, 0 lỗi)** |
| **APIGateway** | `.\mvnw.cmd test` | **PASS (`3/3 tests`, 0 lỗi)** |
| **Frontend Vitest** | `npx vitest run` (gồm `student-portal-and-rbac.test.tsx` mới) | **PASS (`36/36 test files`, `251/251 tests`)** |
| **Frontend Production Build** | `npm run build` (`tsc -b && vite build`) | **PASS (`✓ built in 1.13s`, 0 lỗi TypeScript)** |
| **Live API & RBAC Suite** | `run-comprehensive-api-tests.mjs` qua `localhost:8080` | **PASS (`272/272 test cases`, `FAIL = 0`)** |
| **Live Browser Multi-Role Audit** | Kiểm thử trực tiếp 7 vai trò trên `localhost:5173` | **PASS (`30/30 luồng UI`, `0` lỗi Console, `0` lỗi 5xx)** |

### 2. Xác nhận Vệ sinh dữ liệu `TEST-*` & Bảo toàn dữ liệu Demo gốc
Toàn bộ bản ghi tạm tạo trong quá trình kiểm thử (`TEST-STU-*`, `TEST-POS-*`, `TEST-CLS-*`, `TEST-ROOM-*`, `TEST-EQ-*`, `TEST-INCIDENT-*`, `TEST-COST-*`, `TEST-RESIGN-*`, `TEST-TRANSFER-*`, buổi học thử `2027-05-*` và lịch nháp kiểm thử) đã được dọn sạch hoàn toàn:
- **`REMAINING_TEST_ROWS`:** **`0`**
- **Đối chiếu số liệu Demo gốc sau kiểm thử:**
  - Tài khoản active: **`100 / 100`**
  - Phòng ban: **`4`** · Chức vụ: **`11`**
  - Danh mục môn: **`4`** · Chuyên môn: **`9`** · Môn học: **`37`** · Chương trình đào tạo: **`9`**
  - Lớp học: **`18`** · Sinh viên active: **`300`** · Giáo viên: **`59`**
  - Phòng học/chức năng: **`28`** · Thiết bị: **`340`** · Máy tính đang hoạt động (`in_use`): **`210 / 210`** · Linh kiện có serial: **`1.155`**

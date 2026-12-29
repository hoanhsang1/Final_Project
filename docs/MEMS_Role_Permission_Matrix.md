# MA TRẬN PHÂN QUYỀN TOÀN HỆ THỐNG MEMS (ROLE – POSITION – PERMISSION – MODULE – API – UI)

> **Ngày khảo sát & cập nhật:** 2026-12-27
> **Kiến trúc:** Single-Organization On-Premise + Ed25519 Signed License (`MEMS-2026-ALL`, `maxUsers = 100/100`)
> **Nguồn đối chiếu trực tiếp:**
> - Backend: `RoleCatalog.java`, `PermissionCatalog.java`, `IdentityDataInitializer.java`, `AccessProfileService.java`, `EffectivePermissionsService.java`, `DelegatedAuthorityFilter.java`, `FacilityHeadPolicy.java`, `ClassApprovalPolicy.java`, `SecurityConfig.java` (4 services)
> - Frontend: `frontend/src/lib/permissions.ts`, `frontend/src/lib/nav.ts`, `frontend/src/routes/guards.tsx`, `frontend/src/app/app.tsx`
> - Database thực tế: `mems_identity_db` (`role`, `permission`, `role_permission`, `permission_bundle`, `account_role`) & `mems_people_db` (`department`, `department_module`, `position`, `position_permission`, `position_bundle`, `assignment`, `delegation`)

---

## 1. Tổng quan Cơ chế Tổng hợp Quyền (Access Profile Resolution)

Trong MEMS, **Role tài khoản (`account_role`) không tự cấp quyền nghiệp vụ phòng ban** (ngoại trừ `OWNER` và các quyền `SELF`), mà quyết định **nguồn tính toán quyền** khi đăng nhập (`AccessProfileService.resolve`) và khi kiểm tra tức thời mỗi request (`DelegatedAuthorityFilter`):

1. **`OWNER` / `ORG_OWNER`:**
   - Nhận toàn bộ **65 quyền chuẩn** trong `PermissionCatalog.ENTRIES` với phạm vi toàn tổ chức (`ORGANIZATION`), bỏ qua kiểm tra `PeopleService` và luôn vượt qua `FacilityHeadGuard` / `ClassApprovalPolicy`.
   - **Giới hạn cứng bởi License:** `OWNER` **không** có quyền Setup, **không** tự bật/tắt module, **không** sửa/gia hạn License, **không** tạo tài khoản vượt `maxUsers` (`HTTP 409 USER_LIMIT_EXCEEDED`).
2. **`MANAGER` / `STAFF` (Nhân sự phòng ban):**
   - Quyền nghiệp vụ được giải quyết qua `PeopleService` (`EffectivePermissionsService.resolve`):
     - Hợp tất cả `assignment` đang `ACTIVE` (`position_permission` + mở rộng `position_bundle`).
     - Lọc theo **Module đang bật**: nếu `assignment.scopeType = DEPARTMENT`, quyền gắn `moduleCode` chỉ có hiệu lực khi `department_module` của phòng ban đó có đăng ký `moduleCode`; nếu `assignment.scopeType = ORGANIZATION`, lọc theo `activeModules` của License tổ chức.
     - Lọc theo `allowedScopes` của từng permission (`ORGANIZATION` hoặc `DEPARTMENT:<departmentId>`).
     - Cộng thêm quyền được `OWNER` ủy quyền còn hiệu lực (`delegation` trạng thái `ACTIVE`, trong khoảng `effective_from..effective_to`, phạm vi `ORGANIZATION`).
   - **Lưu ý quan trọng:** `MANAGER` **không** tự động có quyền Trưởng phòng hay quyền duyệt nếu chưa được gán chức danh `Trưởng phòng ban` (`system_code = DEPT_HEAD`) hoặc quyền tương ứng.
3. **Tài khoản Đa Role (`STAFF + TEACHER` — 59 giáo viên hiện có):**
   - `AccessProfileService.resolve()` lấy toàn bộ quyền từ chức vụ bên `PeopleService` (chức vụ `Giáo viên [DEPARTMENT]`: `class.self_view`, `schedule.self_view`), sau đó **hợp (merge)** thêm `role_permission` của `TEACHER` từ `mems_identity_db` (`schedule.availability.self`, `student.self_view`, `class.self_view`, `schedule.self_view`).
4. **`STUDENT` (Sinh viên):**
   - Không đi qua `department_member` / `position`. Nhận quyền từ `role_permission` của `STUDENT` + hằng số `SELF_PERMISSIONS`: `student.self_view`, `class.self_view`, `schedule.self_view` (cùng mã legacy `CLASS_READ`, `SCHEDULE_READ`, `INCIDENT_CREATE`).

---

## 2. Danh sách Toàn bộ Role trong Hệ thống

| Mã Role | Phân loại | Số TK hiện tại | Nguồn quyền hiệu lực | Ghi chú trạng thái |
|---|---|---:|---|---|
| `OWNER` | Quản trị tổ chức | **1** (`owner`) | Toàn bộ 65 quyền `PermissionCatalog` (`ROLE_OWNER`) | Đang sử dụng chính thức |
| `ORG_OWNER` | Alias tương thích | **0** | Ánh xạ tương đương `ROLE_OWNER` trong `SecurityConfig` | Giữ tương thích ngược |
| `MANAGER` | Nhân sự quản lý | **4** (`giaovu01`, `cthssv01`, `kythuat01`, `csvc01`) | Theo `position` + `position_bundle` + `delegation` | Không tự sinh quyền nếu thiếu chức vụ `DEPT_HEAD` |
| `STAFF` | Nhân sự nghiệp vụ | **94** (35 thuần + 59 kiêm `TEACHER`)* | Theo `position` + `position_bundle` + `delegation` | *Tổng 98 bản ghi `account_role` `STAFF` (gồm 59 GV) |
| `TEACHER` | Tự phục vụ giảng dạy | **59** (`demo_gv01`..`demo_gv59`) | Kết hợp `STAFF` (`Giáo viên`) + `role_permission(TEACHER)` | Có `schedule.availability.self` |
| `STUDENT` | Tự phục vụ học tập | **0** (300 hồ sơ `student` chưa cấp TK) | `role_permission(STUDENT)` + `SELF_PERMISSIONS` | Chưa tạo TK live do `maxUsers = 100/100` |
| `SUPER_ADMIN` | Nền tảng SaaS cũ | **0** | Đã khóa ở mô hình Single-Tenant (`canEnter = false`) | Vô hiệu hóa trên giao diện Single-Org |
| `ORG_ADMIN` | Legacy | **0** | `RoleCatalog.LEGACY_ROLES` — chặn cấp mới | Không sử dụng |
| `ACADEMIC_STAFF` | Legacy | **0** | `RoleCatalog.LEGACY_ROLES` — chặn cấp mới | Không sử dụng |
| `FACILITY_STAFF` | Legacy | **0** | `RoleCatalog.LEGACY_ROLES` — chặn cấp mới | Không sử dụng |

> **Kiểm toán 100 tài khoản hiện có trong `mems_identity_db.account`:**
> `1 OWNER` + `4 MANAGER` + `36 STAFF thuần` + `59 STAFF+TEACHER` = **100 / 100 tài khoản** (`status = active`).

---

## 3. Phân bổ Module & Chức vụ (Position) Thực tế theo Phòng ban

### 3.1. Module được kích hoạt theo License & Phòng ban
- **License Tổ chức (`MEMS-2026-ALL`):** `STUDENT_MANAGEMENT` (`ENABLED`), `SCHEDULE_MANAGEMENT` (`ENABLED`), `FACILITY_MANAGEMENT` (`ENABLED`), `TEACHER_ASSIGNMENT` (`ENABLED`).
- **Phân bổ `department_module`:**
  - **Phòng Công tác Học sinh Sinh viên (CTHSSV):** `STUDENT_MANAGEMENT`
  - **Phòng Giáo vụ:** `STUDENT_MANAGEMENT`, `SCHEDULE_MANAGEMENT`
  - **Phòng Kỹ thuật:** `FACILITY_MANAGEMENT`
  - **Phòng Quản lý Cơ sở vật chất (CSVC):** `FACILITY_MANAGEMENT`

### 3.2. Các Chức vụ (`position`) đang gán cho nhân sự Demo

| Chức vụ (`position.name`) | Phòng ban | Scope | Profile | Số thành viên | Danh sách Permission hiệu lực |
|---|---|---|---|---:|---|
| **Chuyên viên CTHSSV** | Toàn tổ chức (`cthssv01..10`) | `ORGANIZATION` | `GENERAL` | 10 | `student.view`, `student.create`, `student.edit`, `class.view` |
| **Chuyên viên Giáo vụ** | Toàn tổ chức (`giaovu01..10`) | `ORGANIZATION` | `GENERAL` | 10 | `class.view`, `curriculum.view`, `subject.view`, `subject.manage`, `schedule.view`, `schedule.create`, `schedule.update`, `schedule.cancel_session` |
| **Giáo viên** (+ role `TEACHER`) | Phòng Giáo vụ (`demo_gv01..59`) | `DEPARTMENT` | `TEACHER` | 59 | `class.self_view`, `schedule.self_view`, `schedule.availability.self` *(+ `student.self_view` từ `role_permission`)* |
| **Kỹ thuật viên thiết bị** | Phòng Kỹ thuật (`kythuat01..10`) | `DEPARTMENT` | `GENERAL` | 10 | `facility.equipment.view`, `facility.equipment.create`, `facility.equipment.update`, `facility.computer.manage`, `facility.computer.repair`, `facility.issue.report`, `facility.issue.resolve`, `facility.stock.view` |
| **Chuyên viên quản lý phòng học** | Phòng Quản lý CSVC (`csvc01..10`) | `DEPARTMENT` | `GENERAL` | 10 | `facility.view`, `facility.room.view`, `facility.room.create`, `facility.room.update`, `facility.issue.report`, `facility.report.view` |
| **Trưởng phòng ban** (`DEPT_HEAD`) | Mẫu hệ thống | `DEPARTMENT` | `GENERAL` | 0* | `department.view`, `employee.view`, `class.view`, `class.approve_close`, `class.reopen`, `schedule.view`, `facility.stock.manage`, `facility.repair.assign`, `facility.repair.approve_cost`, `facility.repair.settings`, `class.self_view`, `schedule.self_view` |

> *Ghi chú kiểm toán RBAC:* Hiện 4 tài khoản `MANAGER` (`cthssv01`, `giaovu01`, `kythuat01`, `csvc01`) chỉ giữ chức vụ chuyên viên của phòng mình, chưa được gán kiêm nhiệm chức vụ `Trưởng phòng ban` (`DEPT_HEAD`). Do đó `FacilityHeadPolicy.responsibleHeadIds` hiện chỉ cho phép `OWNER` thực hiện các thao tác độc quyền Trưởng phòng CSVC (nhập/xuất kho, duyệt chi phí sửa chữa, giao việc thủ công, cấu hình leo thang) cho đến khi `OWNER` gán chức vụ `Trưởng phòng ban` cho `csvc01` / `kythuat01`.

---

## 4. Ma trận Chi tiết 65 Permission Chuẩn × Role / Persona × Module

Ký hiệu:
- `ORG`: Có quyền phạm vi Toàn tổ chức (`ORGANIZATION`)
- `DEPT`: Có quyền phạm vi Phòng ban của mình (`DEPARTMENT:<deptId>`)
- `SELF`: Chỉ áp dụng trên dữ liệu của chính tài khoản đăng nhập (`JWT sub`)
- `—`: Không có quyền (UI ẩn/khóa, Backend trả `HTTP 403`)

| # | Permission Code | Tên hiển thị Tiếng Việt | Module Gate | Scope cho phép | `OWNER` | `giaovu` (Giáo vụ) | `cthssv` (CTHSSV) | `kythuat` (Kỹ thuật) | `csvc` (QL CSVC) | `DEPT_HEAD` (Mẫu TP) | `TEACHER` (`demo_gv`) | `STUDENT` |
|---:|---|---|---|---|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|
| 1 | `department.view` | Xem phòng ban | *(Core HR)* | ORG, DEPT | ORG | — | — | — | — | DEPT | — | — |
| 2 | `department.manage` | Quản lý phòng ban | *(Core HR)* | ORG | ORG | — | — | — | — | — | — | — |
| 3 | `position.view` | Xem chức vụ | *(Core HR)* | ORG, DEPT | ORG | — | — | — | — | — | — | — |
| 4 | `position.manage` | Quản lý chức vụ | *(Core HR)* | ORG, DEPT | ORG | — | — | — | — | — | — | — |
| 5 | `employee.view` | Xem danh sách nhân sự | *(Core HR)* | ORG, DEPT | ORG | — | — | — | — | DEPT | — | — |
| 6 | `employee.view_detail` | Xem chi tiết nhạy cảm | *(Core HR)* | ORG, DEPT | ORG | — | — | — | — | — | — | — |
| 7 | `employee.create` | Tạo nhân sự | *(Core HR)* | ORG, DEPT | ORG | — | — | — | — | — | — | — |
| 8 | `employee.edit` | Sửa hồ sơ nhân sự | *(Core HR)* | ORG, DEPT | ORG | — | — | — | — | — | — | — |
| 9 | `employee.delete` | Xoá / vô hiệu hoá nhân sự | *(Core HR)* | ORG, DEPT | ORG | — | — | — | — | — | — | — |
| 10 | `employee.reset_password` | Reset mật khẩu nhân sự | *(Core HR)* | ORG, DEPT | ORG | — | — | — | — | — | — | — |
| 11 | `employee.assign_position` | Gán / thay đổi chức vụ | *(Core HR)* | ORG, DEPT | ORG | — | — | — | — | — | — | — |
| 12 | `employee.resign` | Tạo yêu cầu nghỉ việc (cho NV) | *(Core HR)* | ORG, DEPT | ORG | — | — | — | — | — | — | — |
| 13 | `employee.approve_resignation` | Duyệt nghỉ việc | *(Core HR)* | ORG, DEPT | ORG | — | — | — | — | *(Policy)* | — | — |
| 14 | `employee.transfer` | Tạo yêu cầu chuyển phòng | *(Core HR)* | ORG, DEPT | ORG | — | — | — | — | — | — | — |
| 15 | `employee.approve_transfer` | Duyệt chuyển phòng (bước HR) | *(Core HR)* | ORG, DEPT | ORG | — | — | — | — | *(Step 1-2)* | — | — |
| 16 | `teacher.change_status` | Đổi trạng thái giáo viên | *(Core HR)* | ORG, DEPT | ORG | — | — | — | — | — | — | — |
| 17 | `teacher.constraint.manage` | Cấu hình định mức tiết dạy GV | *(Core HR)* | ORG | ORG | — | — | — | — | — | — | — |
| 18 | `org.audit.view` | Xem nhật ký tổ chức | *(Core Org)* | ORG | ORG | — | — | — | — | — | — | — |
| 19 | `student.view` | Xem sinh viên | `STUDENT_MANAGEMENT` | ORG | ORG | — | ORG | — | — | — | — | — |
| 20 | `student.create` | Tạo sinh viên | `STUDENT_MANAGEMENT` | ORG | ORG | — | ORG | — | — | — | — | — |
| 21 | `student.edit` | Sửa sinh viên | `STUDENT_MANAGEMENT` | ORG | ORG | — | ORG | — | — | — | — | — |
| 22 | `student.delete` | Xoá sinh viên | `STUDENT_MANAGEMENT` | ORG | ORG | — | — | — | — | — | — | — |
| 23 | `student.create_account` | Cấp tài khoản sinh viên | `STUDENT_MANAGEMENT` | ORG | ORG | — | — | — | — | — | — | — |
| 24 | `class.view` | Xem lớp học | `STUDENT_MANAGEMENT` | ORG, DEPT | ORG | ORG | ORG | — | — | DEPT | — | — |
| 25 | `class.create` | Tạo lớp | `STUDENT_MANAGEMENT` | ORG | ORG | — | — | — | — | — | — | — |
| 26 | `class.edit` | Sửa lớp | `STUDENT_MANAGEMENT` | ORG | ORG | — | — | — | — | — | — | — |
| 27 | `class.delete` | Xoá lớp | `STUDENT_MANAGEMENT` | ORG | ORG | — | — | — | — | — | — | — |
| 28 | `class.assign_teacher` | Gán giáo viên | `STUDENT_MANAGEMENT` | ORG | ORG | — | — | — | — | — | — | — |
| 29 | `class.teacher.reassign` | Phân công lại giáo viên | `STUDENT_MANAGEMENT` | ORG | ORG | — | — | — | — | — | — | — |
| 30 | `class.cancel` | Huỷ lớp / yêu cầu huỷ | `STUDENT_MANAGEMENT` | ORG | ORG | — | — | — | — | — | — | — |
| 31 | `class.request_close` | Yêu cầu đóng lớp | `STUDENT_MANAGEMENT` | ORG | ORG | — | — | — | — | — | — | — |
| 32 | `class.approve_close` | Duyệt huỷ / đóng lớp | `STUDENT_MANAGEMENT` | ORG | ORG | — | — | — | — | *(Policy)* | — | — |
| 33 | `class.reopen` | Mở lại lớp đã đóng | `STUDENT_MANAGEMENT` | ORG, DEPT | ORG | — | — | — | — | DEPT | — | — |
| 34 | `subject.view` | Xem môn học | `STUDENT_MANAGEMENT` | ORG | ORG | ORG | — | — | — | — | — | — |
| 35 | `subject.manage` | Quản lý môn học | `STUDENT_MANAGEMENT` | ORG | ORG | ORG | — | — | — | — | — | — |
| 36 | `curriculum.view` | Xem chương trình đào tạo | `STUDENT_MANAGEMENT` | ORG | ORG | ORG | — | — | — | — | — | — |
| 37 | `curriculum.manage` | Quản lý chương trình đào tạo | `STUDENT_MANAGEMENT` | ORG | ORG | — | — | — | — | — | — | — |
| 38 | `schedule.view` | Xem lịch phòng ban | `SCHEDULE_MANAGEMENT` | ORG, DEPT | ORG | ORG | — | — | — | DEPT | — | — |
| 39 | `schedule.create` | Tạo buổi học / Auto-Schedule | `SCHEDULE_MANAGEMENT` | ORG, DEPT | ORG | ORG | — | — | — | — | — | — |
| 40 | `schedule.edit` | Sửa buổi học (cũ) | `SCHEDULE_MANAGEMENT` | ORG, DEPT | ORG | — | — | — | — | — | — | — |
| 41 | `schedule.update` | Cập nhật buổi học | `SCHEDULE_MANAGEMENT` | ORG, DEPT | ORG | ORG | — | — | — | — | — | — |
| 42 | `schedule.cancel_session` | Huỷ buổi học | `SCHEDULE_MANAGEMENT` | ORG, DEPT | ORG | ORG | — | — | — | — | — | — |
| 43 | `schedule.delete` | Xoá buổi học | `SCHEDULE_MANAGEMENT` | ORG, DEPT | ORG | — | — | — | — | — | — | — |
| 44 | `schedule.config` | Cấu hình lịch của tổ chức | `SCHEDULE_MANAGEMENT` | ORG | ORG | — | — | — | — | — | — | — |
| 45 | `schedule.availability.approve` | Duyệt lịch bận giáo viên | `SCHEDULE_MANAGEMENT` | ORG | ORG | — | — | — | — | — | — | — |
| 46 | `facility.view` | Xem CSVC phòng ban | `FACILITY_MANAGEMENT` | ORG, DEPT | ORG | — | — | — | DEPT | — | — | — |
| 47 | `facility.manage` | Quản lý toàn bộ CSVC phòng ban | `FACILITY_MANAGEMENT` | ORG, DEPT | ORG | — | — | — | — | — | — | — |
| 48 | `facility.room.view` | Xem phòng học | `FACILITY_MANAGEMENT` | ORG, DEPT | ORG | — | — | — | DEPT | — | — | — |
| 49 | `facility.room.create` | Tạo phòng học | `FACILITY_MANAGEMENT` | ORG, DEPT | ORG | — | — | — | DEPT | — | — | — |
| 50 | `facility.room.update` | Sửa phòng học | `FACILITY_MANAGEMENT` | ORG, DEPT | ORG | — | — | — | DEPT | — | — | — |
| 51 | `facility.room.delete` | Xoá phòng học | `FACILITY_MANAGEMENT` | ORG, DEPT | ORG | — | — | — | — | — | — | — |
| 52 | `facility.equipment.view` | Xem thiết bị | `FACILITY_MANAGEMENT` | ORG, DEPT | ORG | — | — | DEPT | — | — | — | — |
| 53 | `facility.equipment.create` | Tạo thiết bị | `FACILITY_MANAGEMENT` | ORG, DEPT | ORG | — | — | DEPT | — | — | — | — |
| 54 | `facility.equipment.update` | Sửa thiết bị | `FACILITY_MANAGEMENT` | ORG, DEPT | ORG | — | — | DEPT | — | — | — | — |
| 55 | `facility.equipment.delete` | Xoá thiết bị | `FACILITY_MANAGEMENT` | ORG, DEPT | ORG | — | — | — | — | — | — | — |
| 56 | `facility.issue.report` | Báo sự cố CSVC phòng ban | `FACILITY_MANAGEMENT` | ORG, DEPT | ORG | — | — | DEPT | DEPT | — | — | — |
| 57 | `facility.issue.resolve` | Xử lý sự cố CSVC | `FACILITY_MANAGEMENT` | ORG, DEPT | ORG | — | — | DEPT | — | — | — | — |
| 58 | `facility.computer.manage` | Quản lý máy tính & linh kiện | `FACILITY_MANAGEMENT` | ORG, DEPT | ORG | — | — | DEPT | — | — | — | — |
| 59 | `facility.computer.repair` | Nhận và sửa chữa máy tính | `FACILITY_MANAGEMENT` | ORG, DEPT | ORG | — | — | DEPT | — | — | — | — |
| 60 | `facility.stock.view` | Xem kho linh kiện & phụ kiện | `FACILITY_MANAGEMENT` | ORG, DEPT | ORG | — | — | DEPT | — | — | — | — |
| 61 | `facility.stock.manage` | Nhập/xuất kho (+ `FacilityHead`) | `FACILITY_MANAGEMENT` | ORG, DEPT | ORG | — | — | — | — | DEPT | — | — |
| 62 | `facility.repair.assign` | Giao việc sửa chữa (+ `FacilityHead`) | `FACILITY_MANAGEMENT` | ORG, DEPT | ORG | — | — | — | — | DEPT | — | — |
| 63 | `facility.repair.approve_cost` | Duyệt chi phí sửa (+ `FacilityHead`) | `FACILITY_MANAGEMENT` | ORG, DEPT | ORG | — | — | — | — | DEPT | — | — |
| 64 | `facility.repair.settings` | Cấu hình leo thang (+ `FacilityHead`) | `FACILITY_MANAGEMENT` | ORG, DEPT | ORG | — | — | — | — | DEPT | — | — |
| 65 | `facility.report.view` | Xem báo cáo thống kê CSVC | `FACILITY_MANAGEMENT` | ORG, DEPT | ORG | — | — | — | DEPT | — | — | — |
| 66* | `student.self_view` | Xem hồ sơ SV của tôi | *(Self)* | SELF | ORG | — | — | — | — | — | *(Role)* | SELF |
| 67* | `class.self_view` | Xem lớp của tôi | *(Self)* | SELF | ORG | — | — | — | — | SELF | SELF | SELF |
| 68* | `schedule.self_view` | Xem lịch của tôi | *(Self)* | SELF | ORG | — | — | — | — | SELF | SELF | SELF |
| 69* | `schedule.availability.self` | Tự đăng ký lịch bận của tôi | *(Self)* | SELF | ORG | — | — | — | — | — | SELF | — |

*(Lưu ý: mục 66–69 nằm trong tổng số 65 entries của `PermissionCatalog.ENTRIES` — đánh số tách nhóm ở cuối bảng để dễ tra cứu nhóm quyền `SELF`.)*

---

## 5. Danh mục Endpoint Backend & Kiểm soát Quyền theo Microservice

### 5.1. `IdentityService` (`/api/v1/**` — Port 8081)
| Method | Endpoint qua Gateway | Chức năng | Quyền / Điều kiện yêu cầu | Mã lỗi chính |
|---|---|---|---|---|
| `GET` | `/api/v1/setup/status` | Kiểm tra trạng thái cài đặt | `permitAll` | `200` |
| `GET` | `/api/v1/modules` | Danh mục module sản phẩm | `permitAll` | `200` |
| `POST` | `/api/v1/auth/login` | Đăng nhập cấp JWT + Refresh Token | `permitAll` (`setup_completed=true` cho non-OWNER) | `400`, `401`, `423` |
| `POST` | `/api/v1/auth/refresh` | Xoay vòng Refresh Token | `permitAll` (yêu cầu `refreshToken` chưa revoke/expire) | `401` |
| `POST` | `/api/v1/auth/logout` | Thu hồi Refresh Token | `permitAll` | `200`/`204` |
| `POST` | `/api/v1/auth/change-password` | Đổi mật khẩu tài khoản hiện tại | `authenticated` | `400`, `401` |
| `GET` | `/api/v1/organizations/my` | Thông tin tổ chức hiện tại | `authenticated` | `401`, `404` |
| `GET` | `/api/v1/license/status` | Trạng thái chữ ký số License & quota | `authenticated` | `401` |
| `GET` | `/api/v1/modules/status` | Trạng thái 4 module theo License | `authenticated` | `401` |
| `GET` | `/api/v1/organizations/my/modules` | Chi tiết module của tổ chức | `ROLE_OWNER` | `401`, `403` |
| `GET` | `/api/v1/organizations/audit-logs` | Nhật ký hệ thống cấp tổ chức (Identity) | `ROLE_OWNER` hoặc `org.audit.view` (`orgId` khóa theo JWT) | `401`, `403` |
| `GET/POST/PATCH` | `/api/v1/accounts/**` | Quản lý tài khoản trực tiếp | `ROLE_OWNER` + kiểm tra `maxUsers` | `401`, `403`, `409` |
| `GET/POST/PUT` | `/api/v1/installer/**` | Công cụ kỹ sư triển khai kích hoạt License | Header `X-Installer-Key` | `401`, `403`, `422` |

### 5.2. `PeopleService` (`/departments/**`, `/positions/**`, `/students/**`, `/api/**` — Port 8082)
| Method | Endpoint qua Gateway | Chức năng | Module | Quyền & Scope yêu cầu |
|---|---|---|---|---|
| `GET` | `/departments`, `/departments/{id}` | Danh sách / chi tiết phòng ban | Core | `department.view` (ORG hoặc `DEPARTMENT:id`) |
| `POST/PUT/DELETE` | `/departments`, `/departments/{id}` | Tạo / sửa / xóa phòng ban | Core | `department.manage` (ORG) |
| `GET` | `/departments/{deptId}/members/**` | Danh sách / chi tiết nhân sự phòng ban | Core | `employee.view` (`DEPARTMENT:deptId`); che SĐT/email nếu thiếu `employee.view_detail` |
| `POST` | `/departments/{deptId}/members` | Thêm nhân sự + tạo tài khoản | Core | `employee.create` (`DEPARTMENT:deptId`) + License `maxUsers` |
| `PUT` | `/departments/{deptId}/members/{uid}/positions` | Gán chức vụ nhân sự | Core | `employee.assign_position` (`DEPARTMENT:deptId`) |
| `POST` | `/departments/{deptId}/members/{uid}/reset-password` | Đặt lại mật khẩu tạm | Core | `employee.reset_password` (`DEPARTMENT:deptId`) |
| `DELETE` | `/departments/{deptId}/members/{uid}` | Cho thôi việc / thu hồi chức vụ | Core | `employee.delete` (`DEPARTMENT:deptId`) |
| `GET` | `/positions`, `/permissions`, `/permission-bundles` | Danh sách chức vụ & quyền | Core | `OWNER` hoặc `position.view` / `position.manage` |
| `POST/PUT/DELETE` | `/positions/**` | Tạo / sửa / xóa / nhân bản chức vụ | Core | `OWNER` hoặc `position.manage` |
| `GET` | `/api/audit-logs` | Nhật ký thao tác nghiệp vụ tổ chức | Core | `OWNER` hoặc `org.audit.view` (tự che trường nhạy cảm) |
| `GET/POST/PUT` | `/api/delegations/**` | Quản lý ủy quyền có thời hạn | Core | `OWNER` (`GET /api/delegations/me` mở cho mọi `authenticated`) |
| `GET/POST` | `/users/me/resignation-requests`, `/users/me/transfer-requests` | Nhân sự tự gửi nghỉ việc / chuyển phòng | Core | `authenticated` (nhân sự thuộc phòng ban) |
| `GET/POST` | `/api/transfer-requests/**` | Quy trình điều chuyển 4 bước | Core | `employee.transfer` / policy 4 bước (`FROM_HEAD` → `TO_HEAD` → `HR` → `EMPLOYEE`) |
| `GET/POST` | `/departments/{deptId}/resignation-requests/**` | Quy trình duyệt nghỉ việc | Core | `employee.view` / `employee.resign` / `ResignationApprovalPolicy` (chặn tự duyệt) |
| `GET` | `/users/me/approval-capabilities`, `/users/me/approval-inbox` | Hộp việc chờ duyệt hợp nhất | Core | `authenticated` |
| `GET/POST` | `/api/notifications/**` | Thông báo cá nhân & đánh dấu đã đọc | Core | `authenticated` (chỉ đọc/sửa thông báo của chính `actor.userId()`) |
| `GET` | `/api/specialties`, `/api/teachers`, `/api/teachers/{id}` | Danh sách chuyên môn & giáo viên | Core | `OWNER` hoặc `employee.view` / `employee.edit` (lọc theo scope phòng ban) |
| `POST/PUT` | `/api/teachers`, `/api/teachers/{id}`, `/api/teachers/{id}/subjects` | Tạo / sửa hồ sơ & môn dạy GV | Core | `OWNER` hoặc `employee.create` / `employee.edit` (scope phòng ban của GV) |
| `PUT` | `/api/teachers/{id}/teaching-status` | Đổi trạng thái giảng dạy | Core | `OWNER` hoặc `teacher.change_status` (scope phòng ban) |
| `GET/PUT` | `/api/teachers/workload-defaults`, `/api/teachers/{id}/constraints` | Định mức tiết dạy mặc định & riêng | Core | Xem: `OWNER`/`teacher.constraint.manage`/`employee.view`/`schedule.config`; Sửa: `OWNER`/`teacher.constraint.manage` |
| `GET` | `/api/teachers/me`, `/api/teachers/me/classes` | Hồ sơ & lớp của chính GV | Core | `authenticated` (phải có `teacher_profile`, ngược lại `404`) |
| `GET/POST/PUT/PATCH` | `/api/subject-categories/**`, `/api/subjects/**` | Danh mục ngành & môn học | `STUDENT_MANAGEMENT` | Xem: `subject.view`/`subject.manage`; Sửa: `subject.manage` |
| `GET/POST/PUT/PATCH/DELETE` | `/api/curricula/**` | Chương trình đào tạo & môn thuộc CTĐT | `STUDENT_MANAGEMENT` | Xem: `curriculum.view`/`curriculum.manage`; Sửa: `curriculum.manage` |
| `GET/POST/PUT/DELETE` | `/api/classes/**` | Lớp học, gắn CTĐT, môn lớp, học viên lớp, đóng/hủy lớp | `STUDENT_MANAGEMENT` | `class.view`, `class.create`, `class.edit`, `class.delete`, `class.assign_teacher`, `class.cancel`, `class.request_close`, `ClassApprovalPolicy` |
| `GET` | `/api/classes/me`, `/api/classes/me/{id}/students` | Lớp GV phụ trách & SV trong lớp đó | `STUDENT_MANAGEMENT` | `class.self_view`/`class.view` + kiểm tra `class.teacher_id == actor.userId()` (chặn IDOR `403`) |
| `GET/POST/PUT/DELETE` | `/students`, `/students/{id}`, `/students/{id}/account` | Quản lý hồ sơ & cấp tài khoản SV | `STUDENT_MANAGEMENT` | `student.view`, `student.create`, `student.edit`, `student.delete`, `student.create_account` (+ License `maxUsers`) |
| `GET` | `/students/me`, `/students/me/classes` | Cổng thông tin cá nhân của chính SV | *(Self)* | `OWNER` hoặc `student.self_view` (khóa cứng theo `actor.userId()`, chống IDOR) |

### 5.3. `ScheduleService` (`/api/departments/*/schedules/**`, `/api/schedules/**`, `/api/schedule-config/**` — Port 8083)
| Method | Endpoint qua Gateway | Chức năng | Quyền & Scope yêu cầu |
|---|---|---|---|
| `GET` | `/api/departments/{deptId}/schedules` | Lịch học theo phòng ban (lọc `classId`, `roomId`, `from`, `to`) | `SCHEDULE_MANAGEMENT` + `schedule.view` (`DEPARTMENT:deptId` hoặc `ORG`) |
| `POST` | `/api/departments/{deptId}/schedules` | Tạo buổi học thủ công (chặn trùng GV/phòng/lớp `409`) | `SCHEDULE_MANAGEMENT` + `schedule.create` (`DEPARTMENT:deptId` hoặc `ORG`) |
| `PUT` | `/api/departments/{deptId}/schedules/{id}` | Cập nhật buổi học | `SCHEDULE_MANAGEMENT` + `schedule.update` hoặc `schedule.edit` |
| `POST` | `/api/departments/{deptId}/schedules/{id}/cancel` | Hủy buổi học | `SCHEDULE_MANAGEMENT` + `schedule.cancel_session` / `schedule.update` / `schedule.edit` |
| `DELETE` | `/api/departments/{deptId}/schedules/{id}` | Xóa mềm buổi học | `SCHEDULE_MANAGEMENT` + `schedule.delete` |
| `GET` | `/api/departments/{deptId}/schedules/room-suggestions` | Gợi ý phòng học trống đủ sức chứa | `SCHEDULE_MANAGEMENT` + `schedule.create` |
| `POST/GET/PATCH/DELETE` | `/api/departments/{deptId}/schedules/drafts/**` | Tạo bản nháp Auto-Schedule, chỉnh sửa ô nháp, `confirm`, `discard` | Xem: `schedule.view`/`schedule.create`; Tạo/Sửa/Confirm/Xóa: `schedule.create` |
| `GET` | `/api/schedules/me` | Lịch dạy của chính GV hoặc lịch học lớp của chính SV | `SCHEDULE_MANAGEMENT` + (`schedule.self_view` hoặc `schedule.view`) |
| `GET` | `/api/schedules/rooms/{roomId}` | Lịch phòng học toàn tổ chức (không lộ draft) | `SCHEDULE_MANAGEMENT` + `schedule.view` |
| `GET/PUT` | `/api/schedule-config/**` | Khung tiết, thời gian học tổ chức, quy tắc lớp, lịch rảnh GV | `SCHEDULE_MANAGEMENT` + `schedule.config` (`ORG`) |
| `GET/POST/DELETE` | `/api/schedules/teachers/me/**` | GV tự xem / gửi / hủy yêu cầu lịch bận `PENDING` | `SCHEDULE_MANAGEMENT` + (`schedule.availability.self` hoặc `schedule.availability.approve`) |
| `GET/POST/PATCH` | `/api/schedules/availability-requests`, `/api/schedules/teachers/{tid}/**` | Phòng Giáo vụ xem queue, duyệt (`approve`) / từ chối (`reject`) lịch bận GV | `SCHEDULE_MANAGEMENT` + `schedule.availability.approve` (`ORG`) |

### 5.4. `FacilityService` (`/api/departments/*/facilities/**`, `/api/facility/**` — Port 8084)
| Method | Endpoint qua Gateway | Chức năng | Quyền & Scope yêu cầu |
|---|---|---|---|
| `GET/POST/PUT/DELETE` | `/api/departments/{deptId}/facilities/rooms/**` | Quản lý phòng học theo phòng ban | `FACILITY_MANAGEMENT` + `facility.room.view`/`create`/`update`/`delete` (hoặc `facility.manage`) trong `deptId` |
| `GET/POST/PUT/DELETE` | `/api/departments/{deptId}/facilities/equipment/**` | Quản lý thiết bị theo phòng ban | `FACILITY_MANAGEMENT` + `facility.equipment.view`/`create`/`update`/`delete` (hoặc `facility.manage`) trong `deptId` |
| `GET/POST/PUT` | `/api/departments/{deptId}/facilities/computers/**` | Máy tính phòng máy & linh kiện có serial | Xem: `facility.computer.manage`/`equipment.view`/`view`/`manage`; Sửa: `computer.manage`/`equipment.update`/`manage` |
| `GET` | `/api/facility/me/facility-head` | Kiểm tra cờ Trưởng phòng CSVC | `authenticated` |
| `GET/POST` | `/api/facility/rooms/reportable`, `/api/facility/incidents`, `/api/facility/incidents/my-reports` | Báo sự cố máy tính cấp tổ chức (mọi tài khoản) & xem sự cố đã báo | `FACILITY_MANAGEMENT` + `authenticated` |
| `GET` | `/api/facility/incidents`, `/api/facility/incidents/{id}` | Danh sách & chi tiết điều phối sự cố | `FacilityHead` hoặc `INCIDENT_VIEW` (hoặc người báo / người được giao ở trang chi tiết) |
| `GET/POST` | `/api/facility/repairers`, `/api/facility/incidents/{id}/assign` | Danh sách thợ & giao việc sửa chữa thủ công | `facility.repair.assign` + **`FacilityHeadGuard`** (`OWNER` hoặc `DEPT_HEAD` phòng CSVC) |
| `GET/POST` | `/api/facility/repairs/my`, `/api/facility/repairs/{id}/start|complete|unrepairable|costs` | Kỹ thuật viên nhận & xử lý sửa chữa, kê khai chi phí | `facility.computer.repair` hoặc `facility.manage` (chỉ người được giao hoặc `FacilityHead`) |
| `GET/POST` | `/api/facility/repair-costs`, `/api/facility/repair-costs/{id}/approve|reject` | Xem & duyệt/từ chối chi phí sửa chữa | Xem: `REPAIR_VIEW`/`FacilityHead`; Duyệt: `facility.repair.approve_cost` + **`FacilityHeadGuard`** |
| `GET/PUT` | `/api/facility/repair-settings` | Cấu hình ngưỡng cảnh báo leo thang | `facility.repair.settings` + **`FacilityHeadGuard`** |
| `GET` | `/api/facility/reports/overview|computers|components|costs|repairers` | 5 báo cáo thống kê CSVC | `facility.report.view` hoặc `facility.manage` hoặc `FacilityHead` |
| `GET/POST/PUT` | `/api/facility/stock/**` | Kho linh kiện serial & vật tư không serial, phiếu xin lĩnh, xuất/trả kho | Xem: `facility.stock.view`/`computer.repair`; Tạo phiếu lĩnh: `computer.repair`; Nhập/Xuất/Duyệt kho: `facility.stock.manage` + **`FacilityHeadGuard`** |

---

## 6. Ma trận Giao diện Frontend (Route Guard, Sidebar Menu & Action Buttons)

| Workspace | Route | Trang | Guard Route (`app.tsx`) | Action Buttons chính & Điều kiện hiển thị |
|---|---|---|---|---|
| **Tổ chức** | `/to-chuc` | `OwnerDashboard` | `WorkspaceGuard(organization)` | `Thêm phòng ban` (`department.manage`), `Thêm nhân sự` (`employee.create`) |
| **Tổ chức** | `/to-chuc/phong-ban` | `DepartmentsPage` | `department.view \| department.manage \| employee.view` | `Tạo phòng ban`, `Sửa`, `Xoá` (`department.manage`) |
| **Tổ chức** | `/to-chuc/phong-ban/:id` | `DepartmentDetailPage` | `department.view \| department.manage \| employee.view` | `Thêm nhân sự` (`employee.create` đúng scope), `Chỉnh sửa phòng` (`department.manage`) |
| **Tổ chức** | `/to-chuc/chuc-vu` | `PositionsPage` | `position.view \| position.manage` | `Tạo chức vụ`, `Nhân bản`, `Sửa`, `Xoá` (`isOwner \|\| position.manage`) |
| **Tổ chức** | `/to-chuc/nhan-su` | `EmployeesPage` | `employee.view` | `Thêm nhân sự` (`employee.create`), `Đổi chức vụ` (`employee.assign_position`), `Reset MK` (`employee.reset_password`), `Cho thôi việc` (`employee.delete`), SĐT/Email (`employee.view_detail`) |
| **Tổ chức** | `/to-chuc/chuyen-phong` | `TransfersPage` | `employee.transfer \| employee.approve_transfer \| employee.view` | `Tạo yêu cầu điều chuyển` (`employee.transfer`), `Duyệt/Từ chối bước` (`actionableSteps`) |
| **Tổ chức** | `/to-chuc/uy-quyen` | `DelegationsPage` | `ownerOnly` (`OWNER`) | `Tạo ủy quyền`, `Cập nhật`, `Thu hồi` (`OWNER`) |
| **Tổ chức** | `/to-chuc/module` | `OrgModulesPage` | `org.module.toggle` (`OWNER`) | **Chỉ đọc** trạng thái License & Module (không có switch bật/tắt) |
| **Tổ chức** | `/to-chuc/nhat-ky` | `OrgAuditLogsPage` | `org.audit.view` (`OWNER` hoặc được ủy quyền) | Chỉ đọc, tìm kiếm & lọc hành động nhật ký tổ chức |
| **Đào tạo** | `/dao-tao/giao-vien` | `TeachersPage` | `employee.view \| teacher.change_status \| class.assign_teacher` | `Thêm giáo viên` (`employee.create`), `Sửa hồ sơ / môn ngoại lệ` (`employee.edit`), `Đổi trạng thái dạy` (`teacher.change_status`), `Định mức riêng` (`teacher.constraint.manage`) |
| **Đào tạo** | `/dao-tao/sinh-vien` | `StudentsPage` | `Module(STUDENT)` + `student.view` | `Thêm sinh viên` (`student.create`), `Cấp tài khoản` (`student.create_account` & chưa có TK), `Sửa` (`student.edit`), `Xoá` (`student.delete`) |
| **Đào tạo** | `/dao-tao/mon-hoc` | `SubjectsPage` | `Module(STUDENT)` + `subject.view \| subject.manage` | `Thêm danh mục`, `Thêm môn học`, `Sửa`, `Bật/Tắt` (`subject.manage`) |
| **Đào tạo** | `/dao-tao/chuong-trinh-dao-tao` (`/:id`) | `CurriculaPage` / `CurriculumDetailPage` | `Module(STUDENT)` + `curriculum.view \| curriculum.manage` | `Tạo chương trình`, `Thêm môn`, `Sửa`, `Xoá môn`, `Ngừng hoạt động` (`curriculum.manage`) |
| **Đào tạo** | `/dao-tao/lop-hoc` | `ClassesPage` | `Module(STUDENT)` + `class.view \| class.create` | `Tạo lớp` (`class.create`), `Sửa / Ghi danh SV / Gắn CTĐT` (`class.edit`), `Xoá` (`class.delete`), `Gán GV` (`class.assign_teacher`), `Huỷ lớp` (`class.cancel`), `Yêu cầu đóng` (`class.request_close`), `Duyệt đóng/huỷ` (`isOwner \|\| class.approve_close \|\| approvals.classLifecycle`), `Mở lại` (`class.reopen`) |
| **Đào tạo** | `/dao-tao/lop-cua-toi` | `MyClassesPage` | `Module(STUDENT)` + `class.self_view` *(dành cho GV/NV, không dành cho SV thuần)* | Chỉ đọc lớp mình phụ trách & danh sách SV trong lớp |
| **Đào tạo** | `/dao-tao/lich-hoc` | `SchedulePage` | `Module(SCHEDULE)` + `schedule.view` | `Xếp buổi học` (`schedule.create`), `Sửa` (`schedule.update \|\| schedule.edit`), `Huỷ` (`schedule.cancel_session`), `Xoá` (`schedule.delete`), lọc `Lớp` & `Phòng học` |
| **Đào tạo** | `/dao-tao/tu-dong-xep-lich` | `AutoSchedulePage` | `Module(SCHEDULE)` + `schedule.create` | `Tạo bản nháp`, `Sửa buổi nháp`, `Xác nhận lịch`, `Huỷ bản nháp` (`schedule.create`) |
| **Đào tạo** | `/dao-tao/cau-hinh-lich` | `ScheduleConfigPage` | `Module(SCHEDULE)` + `schedule.config \| teacher.constraint.manage \| schedule.availability.approve` | Tabs `Khung tiết` / `Thời gian học` / `Quy tắc lớp` / `Lịch rảnh GV` (`schedule.config`), Tab `Định mức giảng dạy` (`teacher.constraint.manage`), Tab `Duyệt lịch bận GV` (`schedule.availability.approve`) |
| **Đào tạo** | `/dao-tao/co-so-vat-chat` | `FacilityPage` | `Module(FACILITY)` + `facility.view \| room.view \| computer.manage \| equipment.view \| manage` | `Thêm/Sửa/Xoá phòng` (`room.create/update/delete \| manage`), `Thêm/Sửa/Xoá thiết bị` (`equipment.create/update/delete \| manage`) |
| **Đào tạo** | `/dao-tao/co-so-vat-chat/may-tinh/:id` | `ComputerDetailPage` | `Module(FACILITY)` + `computer.manage \| equipment.view \| view \| manage` | `Đăng ký linh kiện`, `Cập nhật linh kiện` (`computer.manage \| equipment.update \| manage`) |
| **Đào tạo** | `/dao-tao/co-so-vat-chat/tong-quan` | `FacilityOverviewDispatchPage` | `Module(FACILITY)` + `view \| room.view \| computer.manage \| computer.repair \| repair.assign \| manage` | `Giao việc sửa chữa` (`isFacilityHead && facility.repair.assign`) |
| **Đào tạo** | `/dao-tao/co-so-vat-chat/su-co` | `FacilityIssuesPage` | `Module(FACILITY)` + `issue.report \| issue.resolve \| computer.repair \| repair.assign \| manage` | `Báo sự cố` (`issue.report \| manage`), `Xử lý xong` (`issue.resolve \| manage`) |
| **Đào tạo** | `/dao-tao/co-so-vat-chat/sua-chua` (`/:id`) | `MyRepairsPage` / `RepairDetailPage` | `Module(FACILITY)` + `computer.repair \| manage` | `Bắt đầu sửa`, `Hoàn tất`, `Không sửa được`, `Kê khai chi phí`, `Yêu cầu xuất kho` (`computer.repair \| manage`) |
| **Đào tạo** | `/dao-tao/co-so-vat-chat/kho` | `FacilityStockPage` | `Module(FACILITY)` + `stock.view \| stock.manage \| computer.repair \| manage` | `Nhập linh kiện serial`, `Thêm/Nhập vật tư`, `Xuất trực tiếp`, `Duyệt/Từ chối phiếu lĩnh` (`isFacilityHead && facility.stock.manage`) |
| **Đào tạo** | `/dao-tao/co-so-vat-chat/chi-phi` | `RepairCostsSettingsPage` | `Module(FACILITY)` + `repair.approve_cost \| repair.settings \| computer.repair \| manage` | `Duyệt/Từ chối chi phí` (`isFacilityHead && repair.approve_cost`), `Lưu quy tắc leo thang` (`isFacilityHead && repair.settings`) |
| **Đào tạo** | `/dao-tao/co-so-vat-chat/bao-cao` | `FacilityReportsPage` | `Module(FACILITY)` + `report.view \| manage` | Xem 5 tab thống kê CSVC |
| **Cá nhân** | `/ho-so` | `ProfilePage` | `RequireAuth` | `Đổi mật khẩu` (`/doi-mat-khau`), `Đăng xuất` |
| **Cá nhân** | `/sinh-vien` | `StudentPortalPage` | `student.self_view` + role `STUDENT` | Chỉ đọc hồ sơ SV (`/students/me`) & lớp đang học (`/students/me/classes`) |
| **Cá nhân** | `/lich-cua-toi` | `MySchedulePage` | `Module(SCHEDULE)` + `schedule.self_view \| schedule.view` | Xem lịch cá nhân; Card `Đăng ký lịch bận đột xuất` + `Huỷ yêu cầu PENDING` (`schedule.availability.self`) |
| **Cá nhân** | `/bao-su-co` | `FacilityReportIssuePage` | `Module(FACILITY)` + `RequireAuth` | `Gửi báo cáo sự cố` (mọi tài khoản khi `FACILITY_MANAGEMENT` bật) |
| **Cá nhân** | `/viec-cho-duyet` | `ApprovalsPage` | `RequireAuth` (hiện menu khi `approvals.any` hoặc quyền duyệt) | `Duyệt / Từ chối` theo từng hồ sơ có quyền duyệt |
| **Cá nhân** | `/ho-so/yeu-cau` | `MyRequestsPage` | `RequireAuth` | `Gửi yêu cầu nghỉ việc`, `Gửi yêu cầu điều chuyển`, `Huỷ yêu cầu` (khi thuộc phòng ban) |
| **Cá nhân** | `/thong-bao`, `/uy-quyen` | `NotificationsPage`, `MyDelegationsPage` | `RequireAuth` | `Đánh dấu đã đọc` thông báo; chỉ đọc quyền được ủy quyền |

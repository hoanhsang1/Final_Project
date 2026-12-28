# TÀI LIỆU MÃ NGUỒN SƠ ĐỒ PLANTUML — HỆ THỐNG MEMS

Tài liệu này chứa toàn bộ mã nguồn **PlantUML** tương ứng với các vị trí chèn hình trong **Chương 3** của file [PROJECT_DOCUMENTATION.docx](./PROJECT_DOCUMENTATION.docx).  
Toàn bộ tác nhân, dịch vụ, lớp, bảng dữ liệu và luồng xử lý đều được đối chiếu trực tiếp từ mã nguồn và lược đồ MySQL thực tế của dự án MEMS.

---

## Bảng ánh xạ Sơ đồ PlantUML với Chương 3

| Mã hình trong Word | Mục trong Chương 3 | Tên sơ đồ | ID PlantUML |
|---|---|---|---|
| **Hình 3.1** | `3.1.3. Tác nhân và ca sử dụng` | Biểu đồ Use Case tổng quát hệ thống MEMS | `PUML-UC-01` |
| **Hình 3.2** | `3.1.3. Tác nhân và ca sử dụng` | Biểu đồ Use Case phân rã: Tổ chức, RBAC & Bản quyền License | `PUML-UC-02` |
| **Hình 3.3** | `3.1.3. Tác nhân và ca sử dụng` | Biểu đồ Use Case phân rã: Đào tạo & Tự động xếp thời khóa biểu | `PUML-UC-03` |
| **Hình 3.4** | `3.1.3. Tác nhân và ca sử dụng` | Biểu đồ Use Case phân rã: Cơ sở vật chất, Kho & Sửa chữa | `PUML-UC-04` |
| **Hình 3.5** | `3.2.1. Sơ đồ kiến trúc tổng thể` | Sơ đồ Kiến trúc tổng thể Microservices & Triển khai MEMS | `PUML-ARCH-01` |
| **Hình 3.6** | `3.2.2. Sơ đồ chức năng` | Sơ đồ phân rã chức năng hệ thống MEMS | `PUML-FUNC-01` |
| **Hình 3.7** | `3.2.3. Biểu đồ lớp (Class Diagram)` | Biểu đồ lớp miền Xác thực, Bản quyền & Tổ chức (`IdentityService` & `PeopleService`) | `PUML-CLS-01` |
| **Hình 3.8** | `3.2.3. Biểu đồ lớp (Class Diagram)` | Biểu đồ lớp bộ giải Tự động xếp lịch (`AutoScheduleSolver`) | `PUML-CLS-02` |
| **Hình 3.9** | `3.2.4. Biểu đồ tuần tự (Sequence Diagram)` | Biểu đồ tuần tự: Đăng nhập JWT, Kiểm tra License & Tổng hợp quyền | `PUML-SEQ-01` |
| **Hình 3.10** | `3.2.4. Biểu đồ tuần tự (Sequence Diagram)` | Biểu đồ tuần tự: Báo sự cố, Tự động giao Kỹ thuật viên, Xuất kho & Duyệt chi phí | `PUML-SEQ-02` |
| **Hình 3.11** | `3.2.5. Biểu đồ hoạt động (Activity Diagram)` | Biểu đồ hoạt động: Thuật toán Tự động xếp lịch & Xác nhận bản nháp | `PUML-ACT-01` |
| **Hình 3.12** | `3.3.1. Sơ đồ thực thể liên kết (ERD)` | Sơ đồ ERD 4 Schema MySQL 8.0 (`mems_identity_db`, `mems_people_db`, `mems_schedule_db`, `mems_facility_db`) | `PUML-ERD-01` |

---

## 1. `PUML-UC-01` — Biểu đồ Use Case tổng quát (Mục 3.1.3 — Hình 3.1)

```plantuml
@startuml PUML-UC-01
left to right direction
skinparam packageStyle rectangle

actor "Kỹ sư triển khai\n(Installer)" as Installer
actor "Chủ tổ chức\n(OWNER)" as Owner
actor "Trưởng phòng ban\n(DEPT_HEAD / MANAGER)" as Manager
actor "Nhân viên nghiệp vụ\n(STAFF)" as Staff
actor "Giáo viên\n(TEACHER)" as Teacher
actor "Sinh viên\n(STUDENT)" as Student

rectangle "Hệ thống MEMS (Single-Organization On-Premise)" {
  usecase "Kích hoạt & kiểm tra\nLicense Ed25519" as UC_LIC
  usecase "Đăng nhập JWT, đổi mật khẩu\n& quản lý hồ sơ cá nhân" as UC_AUTH
  usecase "Quản lý phòng ban, chức vụ\n(65 quyền) & tài khoản nhân sự" as UC_ORG
  usecase "Xem Bản quyền & Module (chỉ đọc),\nỦy quyền & Nhật ký tổ chức" as UC_GOV
  usecase "Phê duyệt nghỉ việc, điều chuyển\n4 bước & đóng/hủy lớp" as UC_APP
  usecase "Quản lý môn học, CTĐT,\nlớp học & sinh viên" as UC_EDU
  usecase "Cấu hình khung tiết, xếp lịch học,\nRoom Schedule & Auto-Schedule" as UC_SCH
  usecase "Đăng ký & duyệt\nlịch bận giáo viên" as UC_AVAIL
  usecase "Quản lý phòng, thiết bị &\nlinh kiện máy tính Serial" as UC_FAC
  usecase "Xử lý sửa chữa, kho linh kiện,\nduyệt chi phí & 5 báo cáo CSVC" as UC_REP
  usecase "Báo cáo sự cố thiết bị\n/ phòng máy" as UC_INC
  usecase "Tra cứu lớp học, hồ sơ &\nthời khóa biểu cá nhân" as UC_SELF
}

Installer --> UC_LIC
Owner --> UC_AUTH
Owner --> UC_ORG
Owner --> UC_GOV
Owner --> UC_APP
Owner --> UC_EDU
Owner --> UC_SCH
Owner --> UC_AVAIL
Owner --> UC_FAC
Owner --> UC_REP

Manager --> UC_AUTH
Manager --> UC_APP
Manager --> UC_REP
Manager --> UC_INC

Staff --> UC_AUTH
Staff --> UC_EDU
Staff --> UC_SCH
Staff --> UC_AVAIL
Staff --> UC_FAC
Staff --> UC_REP
Staff --> UC_INC

Teacher --> UC_AUTH
Teacher --> UC_AVAIL
Teacher --> UC_INC
Teacher --> UC_SELF

Student --> UC_AUTH
Student --> UC_INC
Student --> UC_SELF
@enduml
```

---

## 2. `PUML-UC-02` — Use Case phân rã: Tổ chức, RBAC & Bản quyền License (Mục 3.1.3 — Hình 3.2)

```plantuml
@startuml PUML-UC-02
left to right direction
skinparam packageStyle rectangle

actor "Kỹ sư triển khai\n(Installer)" as Installer
actor "Chủ tổ chức\n(OWNER)" as Owner
actor "Trưởng phòng\n(DEPT_HEAD)" as Head

rectangle "Phân hệ Tổ chức, Nhân sự & Bản quyền License" {
  usecase "Kích hoạt License Key Ed25519\n(/api/v1/installer/license/activate)" as UC1
  usecase "Xem Bản quyền & 4 Module\n(Chế độ chỉ đọc)" as UC2
  usecase "Quản lý Phòng ban &\nModule phòng ban" as UC3
  usecase "Quản lý Chức vụ &\n65 Quyền tiếng Việt / 4 gói quyền" as UC4
  usecase "Tạo nhân sự & cấp mật khẩu tạm\n(Kiểm tra maxUsers)" as UC5
  usecase "Ủy quyền quản trị có thời hạn\n(Chống tái ủy quyền)" as UC6
  usecase "Phê duyệt Nghỉ việc &\nĐiều chuyển 4 bước" as UC7
  usecase "Tra cứu Nhật ký nghiệp vụ\n& Nhật ký Bản quyền" as UC8
}

Installer --> UC1
Owner --> UC2
Owner --> UC3
Owner --> UC4
Owner --> UC5
Owner --> UC6
Owner --> UC7
Owner --> UC8
Head --> UC7
@enduml
```

---

## 3. `PUML-UC-03` — Use Case phân rã: Đào tạo & Tự động xếp lịch (Mục 3.1.3 — Hình 3.3)

```plantuml
@startuml PUML-UC-03
left to right direction
skinparam packageStyle rectangle

actor "Chuyên viên Giáo vụ\n/ OWNER" as Edu
actor "Chuyên viên CTHSSV" as Cthssv
actor "Giáo viên (TEACHER)" as Teacher
actor "Sinh viên (STUDENT)" as Student

rectangle "Phân hệ Đào tạo & Tự động xếp Thời khóa biểu" {
  usecase "Quản lý Danh mục, Môn học\n& Chương trình đào tạo" as UC1
  usecase "Quản lý Chuyên môn, Định mức\n& Hồ sơ Giáo viên" as UC2
  usecase "Quản lý Lớp học & Áp dụng\nMôn học từ CTĐT" as UC3
  usecase "Cấu hình Khung tiết, Ngày học\n& Duyệt Lịch bận Giáo viên" as UC4
  usecase "Chạy Auto-Schedule (Draft),\nChỉnh sửa & Xác nhận lịch" as UC5
  usecase "Xếp/Sửa/Huỷ buổi thủ công &\nXem Lịch theo Lớp/GV/Phòng" as UC6
  usecase "Đăng ký lịch bận cố định /\nđột xuất cá nhân" as UC7
  usecase "Quản lý Hồ sơ Sinh viên,\nGhi danh Lớp & Cấp tài khoản" as UC8
  usecase "Xem Cổng Sinh viên / Lớp dạy &\nThời khóa biểu Cá nhân" as UC9
}

Edu --> UC1
Edu --> UC2
Edu --> UC3
Edu --> UC4
Edu --> UC5
Edu --> UC6

Cthssv --> UC3
Cthssv --> UC8

Teacher --> UC7
Teacher --> UC9

Student --> UC9
@enduml
```

---

## 4. `PUML-UC-04` — Use Case phân rã: Cơ sở vật chất, Kho & Sửa chữa (Mục 3.1.3 — Hình 3.4)

```plantuml
@startuml PUML-UC-04
left to right direction
skinparam packageStyle rectangle

actor "Chuyên viên CSVC" as Csv
actor "Trưởng phòng CSVC\n/ Thủ kho / OWNER" as Head
actor "Kỹ thuật viên" as Tech
actor "GV / SV / Nhân sự" as User

rectangle "Phân hệ Cơ sở vật chất, Kho linh kiện & Sửa chữa" {
  usecase "Quản lý Phòng học, Phòng máy,\nSức chứa & Trạng thái phòng" as UC1
  usecase "Quản lý Thiết bị & 5 loại\nLinh kiện Máy tính có Serial" as UC2
  usecase "Báo sự cố thiết bị / phòng máy\n(Tự động giao KTV)" as UC3
  usecase "Tiếp nhận, Sửa chữa &\nThay thế linh kiện Serial" as UC4
  usecase "Nhập kho & Phê duyệt\nPhiếu xuất kho linh kiện" as UC5
  usecase "Tạo Yêu cầu xuất kho &\nKhai báo Chi phí sửa chữa" as UC6
  usecase "Điều phối giao việc thủ công,\nDuyệt Chi phí & Cấu hình Leo thang" as UC7
  usecase "Xem 5 Báo cáo Thống kê CSVC" as UC8
}

Csv --> UC1
Csv --> UC3
Head --> UC1
Head --> UC2
Head --> UC5
Head --> UC7
Head --> UC8
Tech --> UC2
Tech --> UC4
Tech --> UC6
User --> UC3
@enduml
```

---

## 5. `PUML-ARCH-01` — Kiến trúc tổng thể Microservices & Triển khai (Mục 3.2.1 — Hình 3.5)

```plantuml
@startuml PUML-ARCH-01
skinparam componentStyle rectangle

node "Client Browser (Port 5173)" {
  [React 19 + TypeScript 6\nVite 8 + Tailwind CSS v4\nTanStack Query + Zustand] as FE
}

node "Công cụ Triển khai Offline" {
  [scripts/license-tool.mjs\n(Ký Ed25519)] as Tool
}

node "Docker Network: mems-network" {
  [APIGateway :8080\n(Spring Cloud Gateway)] as GW
  [EurekaServer :8761\n(Service Discovery)] as Eureka
  [IdentityService :8081\n(Auth, RBAC, License Ed25519)] as ID
  [PeopleService :8082\n(Org, HR, Academic, Outbox)] as PPL
  [ScheduleService :8083\n(Schedule, AutoScheduleSolver, Inbox)] as SCH
  [FacilityService :8084\n(Rooms, Assets, Repairs, Stock)] as FAC
}

database "MySQL 8.0 (:3306)" {
  database "mems_identity_db\n(13 bảng lõi)" as DB_ID
  database "mems_people_db\n(30 bảng lõi)" as DB_PPL
  database "mems_schedule_db\n(11 bảng lõi)" as DB_SCH
  database "mems_facility_db\n(13 bảng lõi)" as DB_FAC
}

node "Dịch vụ Phụ trợ Độc lập (Chưa tích hợp)" {
  [ocr-service :8000\n(Python FastAPI + PaddleOCR)] as OCR
}

FE --> GW : HTTPS / REST (/api/**)
Tool --> GW : /api/v1/installer/**\n(X-Installer-Key)
GW ..> Eureka : Service Discovery
GW --> ID
GW --> PPL
GW --> SCH
GW --> FAC

ID --> DB_ID : JDBC
PPL --> DB_PPL : JDBC
SCH --> DB_SCH : JDBC
FAC --> DB_FAC : JDBC

PPL ..> SCH : Outbox Event / Internal REST\n(X-Internal-Api-Key)
SCH ..> FAC : Internal REST (roomsOfOrg)
FAC ..> PPL : Internal REST (repairers)
@enduml
```

---

## 6. `PUML-FUNC-01` — Sơ đồ phân rã chức năng hệ thống (Mục 3.2.2 — Hình 3.6)

```plantuml
@startuml PUML-FUNC-01
top to bottom direction
skinparam rectangle {
  BackgroundColor #F8FAFC
  BorderColor #0F766E
}

rectangle "HỆ THỐNG MEMS (SINGLE-ORG ON-PREMISE)" as ROOT {
  rectangle "1. Xác thực & Bản quyền" as F1 {
    rectangle "1.1 Kích hoạt License Ed25519"
    rectangle "1.2 Đăng nhập JWT & Refresh Token"
    rectangle "1.3 Đổi mật khẩu & Hồ sơ"
    rectangle "1.4 Xem Bản quyền & Module (Chỉ đọc)"
  }
  rectangle "2. Tổ chức & Nhân sự" as F2 {
    rectangle "2.1 Quản lý Phòng ban & Module"
    rectangle "2.2 Chức vụ & 65 Quyền tiếng Việt"
    rectangle "2.3 Nhân sự & Cấp tài khoản"
    rectangle "2.4 Nghỉ việc, Điều chuyển, Ủy quyền, Nhật ký"
  }
  rectangle "3. Đào tạo, GV & Sinh viên" as F3 {
    rectangle "3.1 Danh mục, Chuyên môn & Môn học"
    rectangle "3.2 CTĐT & Môn tiên quyết"
    rectangle "3.3 Hồ sơ GV & Định mức tiết dạy"
    rectangle "3.4 Lớp học, Hồ sơ SV & Cổng cá nhân"
  }
  rectangle "4. Lịch học & Auto-Schedule" as F4 {
    rectangle "4.1 Khung tiết & Ngày học tổ chức"
    rectangle "4.2 Đăng ký & Duyệt Lịch bận GV"
    rectangle "4.3 Xếp lịch thủ công & Room Schedule"
    rectangle "4.4 AutoScheduleSolver (Draft/Confirm)"
  }
  rectangle "5. Cơ sở vật chất & Kho" as F5 {
    rectangle "5.1 Phòng học, Phòng máy & Thiết bị"
    rectangle "5.2 Máy tính & 5 Linh kiện Serial"
    rectangle "5.3 Sự cố, Tự động giao KTV & Sửa chữa"
    rectangle "5.4 Kho, Chi phí, Leo thang & 5 Báo cáo"
  }
}
@enduml
```

---

## 7. `PUML-CLS-01` — Biểu đồ lớp miền Xác thực, Bản quyền & Tổ chức (Mục 3.2.3 — Hình 3.7)

```plantuml
@startuml PUML-CLS-01
class Organization {
  +id: String
  +name: String
  +orgType: OrgType
  +status: OrganizationStatus
  +setupCompleted: boolean
}

class Account {
  +id: String
  +orgId: String
  +username: String
  +email: String
  +passwordHash: String
  +status: String
  +mustChangePassword: boolean
  +lastLoginAt: Instant
}

class Role {
  +id: String
  +code: String
  +name: String
}

class Permission {
  +id: String
  +code: String
  +name: String
  +moduleCode: String
}

class Module {
  +code: String
  +name: String
  +isCore: boolean
}

class RefreshToken {
  +id: String
  +accountId: String
  +tokenHash: String
  +expiresAt: Instant
  +revokedAt: Instant
}

class LicenseService {
  +activateLicense(orgId, licenseKey): LicenseStatusResponse
  +verifySignature(payload, sig): boolean
  +requireUserQuotaAvailable(orgId): void
  +getCurrentStatus(orgId): LicenseStatusResponse
}

class AccessProfileService {
  +buildProfile(accountId, orgId): AccessProfile
  +resolveEffectivePermissions(accountId, orgId): List<String>
}

Organization "1" -- "0..*" Account : contains >
Account "1" -- "0..*" RefreshToken : owns >
Account "0..*" -- "1..*" Role : assigned >
Role "0..*" -- "0..*" Permission : grants >
Module "1" -- "0..*" Permission : groups >
LicenseService ..> Organization : validates >
AccessProfileService ..> Account : computes >
@enduml
```

---

## 8. `PUML-CLS-02` — Biểu đồ lớp bộ giải Tự động xếp lịch `AutoScheduleSolver` (Mục 3.2.3 — Hình 3.8)

```plantuml
@startuml PUML-CLS-02
class AutoScheduleSolver {
  +solve(input: SolverInput, options: SolverOptions): SolverResult
  -chooseCell(plans, domains): int
  -backtrack(...): boolean
}

class SolverInput {
  +plans: List<RequirementPlan>
  +rooms: List<SolverRoom>
  +existingSessions: List<ExistingSession>
  +teacherConstraints: Map<String, EffectiveTeacherConstraint>
}

class SolverOptions {
  +maxSessionsPerDayPerClass: int
  +maxMinutesPerDayPerClass: int
}

class RequirementPlan {
  +classId: String
  +subjectId: String
  +fixedTeacherId: String
  +roomRequirement: String
  +sessionsNeeded: int
}

class SolverRoom {
  +roomId: String
  +roomCode: String
  +capacity: int
  +isComputerRoom: boolean
}

class EffectiveTeacherConstraint {
  +teacherId: String
  +maxDailySlots: int
  +maxWeeklySlots: int
  +maxConsecutiveSlots: int
  +minBreakMinutes: int
}

class SolverResult {
  +placements: List<SolverPlacement>
  +unscheduled: List<SolverUnscheduled>
  +stats: SolverStats
}

class SolverPlacement {
  +classId: String
  +subjectId: String
  +teacherId: String
  +roomId: String
  +startTime: Instant
  +endTime: Instant
}

class SolverUnscheduled {
  +classId: String
  +subjectId: String
  +reasonCode: String
}

AutoScheduleSolver --> SolverInput : reads
AutoScheduleSolver --> SolverOptions : configures
AutoScheduleSolver --> SolverResult : produces
SolverInput *-- RequirementPlan
SolverInput *-- SolverRoom
SolverInput *-- EffectiveTeacherConstraint
SolverResult *-- SolverPlacement
SolverResult *-- SolverUnscheduled
@enduml
```

---

## 9. `PUML-SEQ-01` — Biểu đồ tuần tự: Đăng nhập JWT, License & Access Profile (Mục 3.2.4 — Hình 3.9)

```plantuml
@startuml PUML-SEQ-01
actor "Người dùng" as User
participant "React SPA\n(:5173)" as FE
participant "APIGateway\n(:8080)" as GW
participant "IdentityService\n(:8081)" as ID
participant "PeopleService\n(:8082)" as PPL
database "MySQL 8.0" as DB

User -> FE : Nhập username, password & bấm Đăng nhập
FE -> GW : POST /api/v1/auth/login
GW -> ID : Chuyển tiếp request
ID -> DB : Kiểm tra account, BCrypt & organization_license
DB --> ID : Trả thông tin tài khoản + trạng thái License
ID -> PPL : GET /internal/authorizations/{userId}\n(Header: X-Internal-Api-Key)
PPL -> DB : Tổng hợp member_position, position_permission, delegation
DB --> PPL : Quyền theo chức vụ, departmentId, scopes
PPL --> ID : AuthorizationProfile
ID -> DB : Hợp nhất role_permission & lưu refresh_token
ID --> GW : 200 OK (JWT AccessToken + RefreshToken + AccessProfile)
GW --> FE : Trả JSON phiên đăng nhập
FE -> FE : Lưu Zustand store & hydrate moduleStates
@enduml
```

---

## 10. `PUML-SEQ-02` — Biểu đồ tuần tự: Báo sự cố, Tự động giao Kỹ thuật viên, Kho & Chi phí (Mục 3.2.4 — Hình 3.10)

```plantuml
@startuml PUML-SEQ-02
actor "GV / SV / Nhân sự" as Reporter
participant "FacilityService\n(:8084)" as FAC
participant "PeopleService\n(:8082)" as PPL
actor "Kỹ thuật viên" as Tech
actor "Trưởng CSVC / OWNER" as Head

Reporter -> FAC : POST /api/facility/incidents (roomId, equipmentId, description)
FAC -> PPL : GET /internal/facility/repairers\n(Tìm KTV phòng ban hoặc fallback toàn tổ chức)
PPL --> FAC : Danh sách KTV có quyền facility.computer.repair
FAC --> Tech : Tự động gán KTV ít phiếu mở nhất (ASSIGNED)
Tech -> FAC : POST /api/facility/repairs/{incidentId}/start
Tech -> FAC : POST /api/facility/stock/issue-requests (Yêu cầu linh kiện)
Head -> FAC : POST /api/facility/stock/issue-requests/{id}/approve\n(Khóa FOR UPDATE & trừ tồn kho)
Tech -> FAC : POST /api/facility/repairs/{incidentId}/complete\n(Gắn serial mới, đổi máy -> in_use)
Tech -> FAC : POST /api/facility/repairs/{incidentId}/costs (Khai báo chi phí)
Head -> FAC : POST /api/facility/repair-costs/{id}/approve
FAC --> Reporter : Cập nhật trạng thái sự cố RESOLVED & thống kê 5 báo cáo
@enduml
```

---

## 11. `PUML-ACT-01` — Biểu đồ hoạt động: Tự động xếp lịch & Xác nhận bản nháp (Mục 3.2.5 — Hình 3.11)

```plantuml
@startuml PUML-ACT-01
start
:Giáo vụ chọn danh sách Lớp & khoảng ngày xếp lịch;
:Tải Khung tiết, Ngày học tổ chức, Môn lớp, GV đủ điều kiện (D1),\nĐịnh mức tiết, Lịch bận APPROVED & Phòng khả dụng;
:Tiền xử lý lọc miền ứng viên (Domain Filtering);
if (Môn học có 0 ứng viên hợp lệ?) then (Có)
  :Tách riêng sang schedule_draft_unscheduled\nkèm mã lý do (NO_ELIGIBLE_TEACHER / NO_SUITABLE_ROOM);
else (Không)
endif
:Chọn kế hoạch có ít phương án nhất (MRV - chooseCell);
:Sắp xếp ứng viên theo Soft Constraints (CandidateOrder:\nPriority 1, cân bằng tải GV, hạn chế tiết trống & quá tải liên tiếp);
:Kiểm tra Hard Constraints & Quay lui (Backtracking)\n(Không trùng GV/Phòng/Lớp, đủ chỗ, đúng loại phòng, trong định mức);
:Lưu bản nháp trạng thái DRAFT vào schedule_draft;
:Giáo vụ xem lại, sửa buổi nháp (PATCH) nếu cần & bấm Xác nhận;
if (Phát sinh trùng lịch mới khi xác nhận?) then (Có)
  :Rollback toàn bộ Transaction (409 SCHEDULE_DRAFT_CONFIRM_FAILED);
  stop
else (Không)
  :Ghi toàn bộ buổi học vào bảng session chính thức (CONFIRMED);
  stop
endif
@enduml
```

---

## 12. `PUML-ERD-01` — Sơ đồ thực thể liên kết (ERD) 4 Schema MySQL 8.0 (Mục 3.3.1 — Hình 3.12)

```plantuml
@startuml PUML-ERD-01
hide circle
skinparam linetype ortho

package "mems_identity_db" {
  entity "organization" as org {
    * id : char(36) <<PK>>
    --
    name : varchar(255)
    org_type : varchar(32)
    status : varchar(20)
  }
  entity "organization_license" as lic {
    * id : char(36) <<PK>>
    --
    org_id : char(36) <<FK>>
    license_id : varchar(100) <<UK>>
    allowed_modules : text
    max_users : int
    expires_at : datetime
  }
  entity "account" as acc {
    * id : char(36) <<PK>>
    --
    org_id : char(36) <<FK>>
    username : varchar(100) <<UK>>
    status : varchar(20)
  }
  entity "role" as role {
    * id : char(36) <<PK>>
    --
    code : varchar(100) <<UK>>
  }
  entity "permission" as perm {
    * id : char(36) <<PK>>
    --
    code : varchar(100) <<UK>>
    module_code : varchar(64)
  }
  org ||--o{ lic
  org ||--o{ acc
}

package "mems_people_db" {
  entity "department" as dept {
    * id : char(36) <<PK>>
    --
    org_id : char(36)
    name : varchar(255)
  }
  entity "position" as pos {
    * id : char(36) <<PK>>
    --
    department_id : char(36) <<FK>>
    system_code : varchar(64)
    profile_type : varchar(32)
  }
  entity "teacher_profile" as tp {
    * user_id : char(36) <<PK>>
    --
    contract_type : varchar(32)
    teaching_status : varchar(32)
  }
  entity "curriculum" as cur {
    * id : char(36) <<PK>>
    --
    code : varchar(64) <<UK>>
  }
  entity "subject" as subj {
    * id : char(36) <<PK>>
    --
    code : varchar(64) <<UK>>
    room_requirement : varchar(20)
  }
  entity "school_class" as scls {
    * id : char(36) <<PK>>
    --
    class_code : varchar(64) <<UK>>
    curriculum_id : char(36) <<FK>>
  }
  entity "student" as stu {
    * id : char(36) <<PK>>
    --
    student_code : varchar(64) <<UK>>
    class_id : char(36) <<FK>>
  }
  dept ||--o{ pos
  cur ||--o{ scls
  scls ||--o{ stu
}

package "mems_schedule_db" {
  entity "time_slot" as tslot {
    * id : char(36) <<PK>>
    --
    slot_number : int
    start_time : time
    end_time : time
  }
  entity "session" as sess {
    * id : char(36) <<PK>>
    --
    class_id : char(36)
    teacher_id : char(36)
    room_id : char(36)
    start_time : datetime
    end_time : datetime
  }
  entity "schedule_draft" as draft {
    * id : char(36) <<PK>>
    --
    department_id : char(36)
    status : varchar(20)
  }
  entity "teacher_unavailable_time" as unavail {
    * id : char(36) <<PK>>
    --
    teacher_id : char(36)
    status : varchar(20)
  }
}

package "mems_facility_db" {
  entity "classroom" as room {
    * id : char(36) <<PK>>
    --
    department_id : char(36)
    code : varchar(64) <<UK>>
    room_type : varchar(32)
    capacity : int
  }
  entity "equipment" as eq {
    * id : char(36) <<PK>>
    --
    room_id : char(36) <<FK>>
    asset_code : varchar(64) <<UK>>
    serial_number : varchar(128)
    status : varchar(32)
  }
  entity "computer_component" as comp {
    * id : char(36) <<PK>>
    --
    computer_id : char(36) <<FK>>
    component_type : varchar(32)
    serial_number : varchar(128) <<UK>>
  }
  entity "incident_report" as inc {
    * id : char(36) <<PK>>
    --
    equipment_id : char(36) <<FK>>
    assigned_to : char(36)
    status : varchar(32)
  }
  entity "repair_record" as rep {
    * id : char(36) <<PK>>
    --
    incident_id : char(36) <<FK>>
    result : varchar(32)
  }
  room ||--o{ eq
  eq ||--o{ comp
  eq ||--o{ inc
  inc ||--o{ rep
}
@enduml
```

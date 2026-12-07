# Bảng truy vết SRS ↔ FE ↔ test (cập nhật 03/12/2026)

Mục đích: hội đồng hoặc người bảo trì hỏi "yêu cầu này nằm ở màn nào, có test không?"
thì trả lời được bằng một bảng, không phải mở code dò.

- Cột **Route** lấy từ `frontend/src/router.tsx`.
- Cột **Test** chỉ ghi tên file *có thật* trong `frontend/src/pages/*/`. `—` nghĩa là
  **chưa có test** cho màn đó, không phải "đã test tay rồi".
- Trạng thái: **Đủ** (màn + test), **Thiếu test**, **Chưa có UI** (BE có, FE chưa làm),
  **Chờ BE** (cả hai phía chưa xong — xem `docs/yeu-cau-be-con-thieu.md`).

## 1. Xác thực & phiên (mọi actor)

| Yêu cầu | Route | File FE | Test | Trạng thái |
| --- | --- | --- | --- | --- |
| Đăng nhập, chọn tổ chức, đổi mật khẩu bắt buộc | `/dang-nhap` | `pages/LoginPage` | `LoginPage.test.tsx` | Đủ |
| Đăng ký tổ chức mới | `/dang-ky` | `pages/RegisterPage` | `RegisterPage.test.tsx`, `RegisterPage.modules.test.tsx` | Đủ |
| Quên mật khẩu (gửi email) | `/quen-mat-khau` | `pages/ForgotPasswordPage` | `e2e/auth-password-reset.spec.ts` (mock) | BE có 04/12 + unit test `PasswordResetServiceTest` (9); thiếu email thật (B2) |
| Đặt lại mật khẩu bằng token | `/dat-lai-mat-khau` | `pages/ResetPasswordPage` | `e2e/auth-password-reset.spec.ts` (mock) | BE có 04/12 + unit test `PasswordResetServiceTest` (9); thiếu email thật (B2) |
| Xem trước giao diện theo vai trò | `/xem-thu/:vaiTro` | `pages/RolePreviewPage` | `RolePreviewPage.test.tsx` | Đủ |
| Trang cá nhân | `/trang-ca-nhan` | `pages/SelfHomePage` | `SelfHomePage.test.tsx` | Đủ |

## 2. Quản trị hệ thống (Admin hệ thống)

| Yêu cầu | Route | File FE | Test | Trạng thái |
| --- | --- | --- | --- | --- |
| Tổng quan quản trị | `/quan-tri` | `pages/OverviewPage` | — | Thiếu test |
| Tổ chức chờ duyệt | `/quan-tri/to-chuc` | `pages/PendingOrganizationsPage` | — | Thiếu test |
| Tất cả tổ chức (tạm ngừng/kích hoạt) | `/quan-tri/to-chuc/tat-ca` | `pages/AllOrganizationsPage` | — | Thiếu test |
| Chi tiết tổ chức | `/quan-tri/to-chuc/:id` | `pages/OrganizationDetailPage` | — | Thiếu test |
| Bật/tắt module theo tổ chức | `/quan-tri/to-chuc/:id/module` | `pages/OrganizationModulesPage` | `OrganizationModulesPage.test.tsx` | Đủ |
| Danh mục module | `/quan-tri/module` | `pages/ModuleCatalogPage` | — | Thiếu test |
| Lịch sử duyệt tổ chức | `/quan-tri/to-chuc/:id/lich-su` | `pages/OrganizationAuditPage` | — | Thiếu test |
| Tài khoản & phân quyền | `/quan-tri/tai-khoan`, `/quan-tri/tai-khoan/:id` | `pages/AccountsPage`, `pages/AccountDetailPage` | `AccountsPage.test.tsx`, `AccountDetailPage.test.tsx` | Đủ |
| Đổi mật khẩu tạm bắt buộc (chặn mọi màn) | mọi route (modal) | `components/ForcePasswordChangeModal` + `router.tsx` | `LoginPage.test.tsx`, `router.test.tsx` | Đủ (03/12/2026) |

## 3. Tổ chức & nhân sự (Cán bộ quản lý)

| Yêu cầu | Route | File FE | Test | Trạng thái |
| --- | --- | --- | --- | --- |
| Phòng ban (cây, thành viên, quyền theo phòng) | `/phong-ban/:id` | `pages/DepartmentsPage` | `DepartmentsPage.test.tsx` | Đủ |
| Chức vụ | `/chuc-vu` | `pages/PositionsPage` | — | Thiếu test |
| Giáo viên (CRUD, gán lớp) | `/giao-vien` | `pages/TeachersPage` | `TeachersPage.test.tsx` | Đủ |
| Học sinh (CRUD, chi tiết) | `/hoc-sinh`, `/hoc-sinh/:id` | `pages/StudentsPage`, `pages/StudentDetailPage` | `StudentsPage.test.tsx`, `StudentDetailPage.test.tsx` | Đủ |
| Giới tính / version học sinh | — | — | — | Chờ BE (B4 trong `yeu-cau-be-con-thieu.md`) |

## 4. Đào tạo (Cán bộ quản lý)

| Yêu cầu | Route | File FE | Test | Trạng thái |
| --- | --- | --- | --- | --- |
| Môn học | `/mon-hoc` | `pages/SubjectsPage` | `SubjectsPage.test.tsx` | Đủ |
| Chương trình đào tạo (khung + môn) | `/chuong-trinh-dao-tao` | `pages/CurriculaPage` | `CurriculaPage.test.tsx` | Đủ |
| Lớp học (CRUD, trạng thái, đóng lớp) | `/lop-hoc`, `/lop-hoc/:id` | `pages/ClassesPage`, `pages/ClassDetailPage` | `ClassesPage.test.tsx`, `ClassDetailPage.test.tsx` | Đủ |
| **Môn của lớp** (`sessions_per_week`, `stage_no`, áp chương trình) | `/lop-hoc/:id/mon-hoc` | `pages/ClassSubjectsPage` | `ClassSubjectsPage.test.tsx` | Đủ (01/12/2026) |
| Đăng ký môn/tín chỉ | `/dang-ky` | `pages/RegisterPage`… | xem mục 1 | Đủ |

## 5. Lịch đào tạo (Cán bộ quản lý + Giáo viên + Sinh viên)

| Yêu cầu | Route | File FE | Test | Trạng thái |
| --- | --- | --- | --- | --- |
| Lịch tuần của tổ chức | `/lich` | `pages/SchedulePage` | `SchedulePage.test.tsx` | Đủ |
| Xếp lịch tự động (nhiều lớp, nhiều bộ môn) | `/tu-dong-xep-lich` | `pages/AutoSchedulePage` | `AutoSchedulePage.test.tsx` | Đủ |
| **Cấu hình tiết học / giờ nghỉ** | `/cau-hinh-lich` | `pages/ScheduleConfigPage` | `ScheduleConfigPage.test.tsx` | Đủ (01/12/2026) |
| Buổi bị ảnh hưởng khi đổi lịch | `/lich/buoi-bi-anh-huong` | `pages/AffectedSessionsPage` | — | Thiếu test |
| Lịch của tôi (giáo viên) | `/lich-cua-toi` | `pages/MySchedulePage` | `MySchedulePage.test.tsx` | Đủ |
| **Nhập lịch** (bảng nháp bền theo tuần — `/schedules/drafts`: tạo, xem tuần, sửa tay, xác nhận, bỏ) | `/lich-nhap` | `pages/DraftSchedulePage` | `DraftSchedulePage.test.tsx` | Đủ (01/12/2026) |
| **Hộp duyệt yêu cầu** (điều chuyển phòng ban, nghỉ việc, vòng đời lớp) | `/duyet-yeu-cau` | `pages/ApprovalInboxPage` | `ApprovalInboxPage.test.tsx` | Đủ (01/12/2026) |
| Yêu cầu **đổi lịch** (dời buổi, dạy thay) | — | — | — | Chờ BE (B10 trong `yeu-cau-be-con-thieu.md`) |
| Quy tắc tiết theo lớp, lịch rảnh giáo viên | — | — | — | Chưa có UI (BE đã có) |

## 6. Cơ sở vật chất

| Yêu cầu | Route | File FE | Test | Trạng thái |
| --- | --- | --- | --- | --- |
| Phòng học, thiết bị | `/co-so-vat-chat` | `pages/RoomsPage` | `RoomsPage.test.tsx` | Đủ |
| Sự cố thiết bị (báo, xử lý) | `/su-co`, `/to-chuc/co-so-vat-chat/su-co` | `pages/FacilityIssuesPage` | `FacilityIssuesPage.test.tsx` | Đủ |
| Lịch sử trạng thái thiết bị | — | — | — | Chờ BE (B? — bảng chỉ ghi, không có API đọc) |
| Actor "Nhân viên quản lý phòng/thiết bị" | — | — | — | Chưa có role/màn riêng (legacy: dùng quyền `facility.*`) |

## 7. Khối tự phục vụ (Giáo viên / Sinh viên / Lãnh đạo)

| Yêu cầu | Route | File FE | Test | Trạng thái |
| --- | --- | --- | --- | --- |
| Giáo viên: hồ sơ của tôi | `/giao-vien/cua-toi` | `pages/TeacherSelfPage` | `TeacherSelfPage.test.tsx` | Đủ |
| Giáo viên: lớp tôi dạy | `/lop-hoc-cua-toi` | `pages/TeacherMyClassesPage` | `TeacherMyClassesPage.test.tsx` | Đủ |
| Học sinh: hồ sơ của tôi | `/hoc-sinh/cua-toi` | `pages/StudentSelfPage` | `StudentSelfPage.test.tsx` | Đủ |
| Học sinh: lớp của tôi | `/hoc-sinh/lop-cua-toi`, `/hoc-sinh/lop-cua-toi/:id` | `pages/StudentMyClassesPage`, `pages/StudentClassDetailPage` | có test | Đủ |
| Học sinh trong lớp tôi dạy | `/lop-hoc-cua-toi/:id` | `pages/MyClassStudentsPage` | `MyClassStudentsPage.test.tsx` | Đủ |
| Ban quản lý/Lãnh đạo: bảng điều khiển | — | — | — | Chưa có UI (actor thứ 6 trong SRS, chưa có dữ liệu tổng hợp) |

## 8. Vận hành & truy vết

| Yêu cầu | Route | File FE | Test | Trạng thái |
| --- | --- | --- | --- | --- |
| Nhật ký hệ thống (audit log) | `/quan-tri/nhat-ky` | `pages/AuditLogPage` | — | Thiếu test |
| Trạng thái module của tổ chức | `/to-chuc/module` | `pages/OrganizationModulesPage` | `OrganizationModulesPage.test.tsx` | Đủ |
| **Quyền hiệu lực** (`GET /users/me/permissions`, phạm vi + uỷ quyền) | `/quyen-cua-toi` | `pages/EffectivePermissionsPage` | `EffectivePermissionsPage.test.tsx` | Đủ (01/12/2026) |

## 9. Tổng hợp số liệu (sau đợt 01/12/2026)

- 46 thư mục màn trong `frontend/src/pages`, **32 file test màn** (thêm
  `ClassSubjectsPage`, `ScheduleConfigPage`, `DraftSchedulePage`, `EffectivePermissionsPage`,
  `ApprovalInboxPage` so với baseline 27).
- Màn **có** test: 32/46. Màn **chưa** có test: 14 (đều là màn danh mục/chi tiết
  phụ, đã liệt kê "Thiếu test" ở trên).
- Nợ FE còn lại: chỉ các luồng **chờ BE** (mục 3, 6 và yêu cầu đổi lịch ở mục 5).

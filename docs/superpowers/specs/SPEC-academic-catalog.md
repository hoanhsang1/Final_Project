# Spec: UI môn học + chương trình đào tạo (D2)

## Objective
Giáo vụ/Owner thao tác được trên giao diện với BE đã có: `/api/subjects`, `/api/curricula`. Trang môn học: danh sách, tìm kiếm, tạo/sửa, bật/tắt active, kiểm tra trùng mã, cảnh báo dùng lại khi đổi phân loại. Trang CTĐT: danh sách, tìm kiếm, tạo/sửa (có `version`), bật/tắt, quản lý danh sách môn trong CTĐT (thêm/sửa/xoá, thứ tự, số tiết). Người dùng là giáo vụ/Owner trên web desktop.

## Approaches
- **Chọn:** dùng React Query + `apiClient` hiện có, noi `facilityApi.ts` (lỗi tiếng Việt, mã lỗi chuỗi) và `AccountsPage`/`ModuleCatalogPage` (filter trên URL). Thêm route con `/dao-tao/mon-hoc`, `/dao-tao/chuong-trinh-dao-tao` **sau** các item cũ để không đổi landing. Menu item mới nằm cuối nhóm `Quản lý`.
- Bỏ: viết BE mới (đã có đủ), dùng component/form library mới (không thêm dependency), sửa schema (đang khớp `db.sql:264-276`).

## Commands
`cd frontend`; Vitest qua node portable đã dùng trong session; build/lint trước commit.

## Structure / Style
- `features/academic/`: `types.ts`, `academicCatalogApi.ts`, `academicCatalogMessages.ts`, test API.
- `pages/SubjectsPage/`, `pages/CurriculaPage/`: TSX + CSS + test; dùng Astryx có sẵn (`Button`, `Dialog`, `TextInput`, `Table`, `Badge`…).
- Sửa bổ sung: `router.tsx`, `academicMenu.ts` + test, `auth/permissions.ts` (alias dotted↔UPPERCASE + `ACADEMIC_AREA_PERMISSIONS`).

## Testing strategy
API contract test (URL/payload/mã lỗi) → menu test (thứ tự key, active key) → page test (danh sách, tạo, lỗi trùng mã, status, danh sách môn CTĐT) → full FE suite 528+ test.

## Boundaries
- Always: gọi đúng `/api/...`; gửi `version` khi sửa CTĐT; encodeURIComponent id.
- Ask first: đổi permission BE, DB, route cũ.
- Never: ghi DB thật, dùng `class_enrollment`, làm mobile, thêm dependency.

## Success criteria
Có 2 trang mới hoạt động với BE thật； menu hiện đúng người có `subject.*`/`curriculum.*`； full suite xanh； lint/build xanh.

## Open questions
Không có (đã uỷ quyền chọn mặc định).

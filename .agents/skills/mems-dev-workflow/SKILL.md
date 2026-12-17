---
name: mems-dev-workflow
description: Kỹ năng Developer Full-stack (DEV-1 đến DEV-6) cho dự án MEMS (Hệ thống Quản lý Tổ chức & Đào tạo - Microservices). Kích hoạt khi thiết kế kiến trúc, Database MySQL, REST API (Spring Boot), Event/Outbox, Frontend (React/Vite/TypeScript), debug, review PR hoặc chuẩn bị deploy Docker/CI/CD.
---

# Developer Full-Stack Workflow – MEMS

## Tech Stack chuẩn của dự án MEMS
- **Backend (Microservices - Java 17/21, Spring Boot 3.1.8, Spring Cloud 2022.0.5):**
  - `EurekaServer` (Port 8761): Service Discovery.
  - `APIGateway` (Port 8080): Routing trung tâm.
  - `IdentityService`: Xác thực (JWT Access/Refresh Token), tài khoản, phân quyền (RBAC), module tổ chức.
  - `PeopleService` (Port 8082): Phòng ban, chức vụ, nhân sự, giáo viên, sinh viên, lớp học, môn học, chương trình đào tạo, quy trình phê duyệt (nghỉ việc, điều chuyển, đóng/hủy lớp), ủy quyền, thông báo.
  - `ScheduleService` (Port 8083): Cấu hình khung giờ, xếp lịch học thủ công & tự động (`AutoScheduleSolver`), quản lý bản nháp lịch (`ScheduleDraft`), kiểm tra giáo viên bận dạy.
  - `FacilityService`: Quản lý phòng học/phòng máy, thiết bị & linh kiện máy tính (serial/non-serial), kho vật tư, báo sự cố & tự động phân công sửa chữa, chi phí sửa chữa, cảnh báo leo thang (`EscalationScheduler`), báo cáo thống kê.
- **Database:** MySQL 8.0 (tách riêng theo service: `mems_people_db`, `mems_facility_db`, `mems_identity_db`, `mems_schedule_db`), sử dụng `JdbcTemplate` / JPA và cơ chế Migration SQL có tiền tố số (ví dụ `60_facility_repair_stock.sql`).
- **Giao tiếp liên service:** REST nội bộ bảo vệ bởi header `X-Internal-Api-Key` (`InternalApiFilter`) + **Transactional Outbox / Inbox Pattern** (`outbox_event`, `EventRelayClient`, `OutboxPublisher`) để đồng bộ sự kiện bất đồng bộ.
- **Frontend:** React + TypeScript + Vite + Tailwind CSS + Vitest (`frontend/`).
- **Hạ tầng & CI/CD:** Docker, Docker Compose, GitHub Actions (`.github/workflows/ci.yml`, `cd.yml`).
- **Service phụ trợ (nếu dùng):** `ocr-service` (Python / PaddleOCR).

## DEV-1: Solution Architecture & Database Design
1. **Kiến trúc & Giao tiếp:** Xác định rõ service chịu trách nhiệm (`Identity`, `People`, `Schedule`, `Facility`), luồng gọi qua `APIGateway`, các API nội bộ (`/internal/**` dùng `X-Internal-Api-Key`) và sự kiện Outbox/Inbox nếu thay đổi ảnh hưởng nhiều service.
2. **Thiết kế Database (MySQL 8.0):**
   - Mọi bảng nghiệp vụ phải có khóa chính UUID (`char(36)`), `org_id` (để cô lập dữ liệu tổ chức), timestamp (`created_at`, `updated_at`), và `CHECK` constraint / index phù hợp cho các trường trạng thái và tìm kiếm.
   - Viết file migration SQL độc lập trong `docs/phase-1/migrations/` kèm kịch bản precheck/rollback.
   - Không join chéo database giữa các microservice; dùng REST client nội bộ hoặc bảng đồng bộ qua sự kiện.
3. **API Contract:** Định nghĩa rõ Method, Path, Permission code yêu cầu (`@RequirePermission` / `Actor.requirePermissionIn`), Request/Response DTO (`record` hoặc class Java) và `ErrorCode` chuẩn hóa.

## DEV-2 & DEV-5: Code Generation & Feature Integration
- **Backend:**
  - Sinh code hoàn chỉnh, tuân thủ phân tầng `controller/` → `service/` → `repository/` (hoặc `JdbcTemplate`), `dto/`, `security/`, `exception/`.
  - Kiểm tra đầy đủ quyền trước khi xử lý: `OrganizationModuleGuard` (kiểm tra module đã bật cho tổ chức), `Actor.requirePermissionIn(...)` / `FacilityHeadGuard`, và validate input bằng Jakarta Validation (`@Valid`, `@NotBlank`, `@Min`, ...).
  - Dùng transaction (`@Transactional` hoặc `TransactionTemplate`) và khóa bi quan (`FOR UPDATE`) cho các thao tác dễ xảy ra race condition (trừ tồn kho, xuất linh kiện, duyệt phiếu, nâng cấp leo thang).
  - Không để lại code rỗng hoặc `// TODO`.
- **Frontend:**
  - Tuân thủ cấu trúc feature-based trong `frontend/src/features/<module>/` (`api.ts`, `hooks.ts`, `types.ts`, `pages/`).
  - **Strict Permission-Based UI:** Ẩn hoàn toàn menu, tab, nút hành động (Thêm/Sửa/Xóa/Duyệt) nếu user không có đúng permission code trong `effective permissions` (không hiển thị rồi để user bấm vào báo 403).
  - Xử lý đủ 4 trạng thái UI (`Loading`, `Success`, `Empty`, `Error`) khi gọi API.

## DEV-3: Systematic Debugging
1. Đọc kỹ stack trace, log service và xác định đúng ranh giới lỗi (Frontend → `APIGateway` → Service đích → MySQL hoặc lỗi gọi `/internal/**` giữa các service / `outbox_event` trạng thái `FAILED`).
2. Kiểm tra nguyên nhân gốc rễ (lỗi quyền `403`, thiếu `X-Internal-Api-Key`, lỗi kết nối Eureka/port, lệch schema migration SQL, hay race condition).
3. Đưa ra bản vá tối thiểu, an toàn nhất; không sửa lan sang các service không liên quan.
4. Bổ sung hoặc chạy lại unit/integration test để xác nhận lỗi đã triệt tiêu.

## DEV-4: Code Review & Security Audit
Kiểm tra mọi Pull Request trên 4 tiêu chí:
1. **Logic & Edge cases:** Xử lý null/rỗng, trạng thái không hợp lệ (`INVALID_*_STATUS`), chặn tự duyệt (`SELF_APPROVAL_NOT_ALLOWED`), tính toán tồn kho/số lượng âm, múi giờ (`SchoolClock` / UTC).
2. **Bảo mật & Phân quyền:** SQL Injection (luôn dùng parameterized query với `?`), lộ `INTERNAL_API_KEY`/secret, thiếu kiểm tra `org_id` gây rò rỉ dữ liệu chéo, thiếu `OrganizationModuleGuard` hoặc `PermissionInterceptor` trên endpoint mới.
3. **Tính toàn vẹn & Concurrency:** Giao dịch nhiều bảng phải nằm trong `@Transactional`, sự kiện liên service phải ghi qua `outbox_event` cùng transaction, tránh nuốt lỗi khi cập nhật dữ liệu chính.
4. **Hiệu năng & Clean Code:** Tránh N+1 query (batch load tên user qua `/internal/facility/user-names` hoặc `IN (...)`), phân trang `PageResponse`, tái sử dụng DTO và UI component chung trong `frontend/src/components/ui/`.

## DEV-6: Deployment Assistant & Verification
- **Kiểm tra trước khi bàn giao / deploy:**
  - Backend: Biên dịch và chạy test theo từng service (`./mvnw test` hoặc `mvn test`).
  - Frontend: Chạy `npm run build`, typecheck (`tsc --noEmit`) và `npm test` (Vitest).
  - Docker & Config: Kiểm tra `docker-compose.yml`, biến môi trường (`INTERNAL_API_KEY`, DB URL, `PEOPLE_SERVICE_URL`, `SCHEDULE_SERVICE_URL`, JWT secret, CORS), thứ tự chạy migration SQL sạch (không lẫn dữ liệu demo khi bàn giao cho tổ chức mới).
- Soạn tóm tắt thay đổi gồm: danh sách file đã tạo/sửa, biến môi trường/migration mới, API bị ảnh hưởng và kết quả chạy test.
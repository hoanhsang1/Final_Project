---
name: mems-dev-workflow
description: Kỹ năng Developer Full-stack (DEV-1 đến DEV-6) cho dự án MEMS (Single-Organization On-Premise Microservices). Kích hoạt khi thiết kế kiến trúc, Database MySQL, REST API (Spring Boot), Event/Outbox, Auto-Schedule, Frontend (React 19/Vite 8/TypeScript 6), debug, review PR hoặc chuẩn bị deploy Docker/CI/CD.
---

# Developer Full-Stack Workflow – MEMS

## Quy tắc phối hợp trước khi code
- **Nếu yêu cầu của người dùng chưa rõ nghiệp vụ, chưa chốt luồng đi (flow) hoặc còn nhiều cách xử lý:** **KHÔNG tự đoán rồi tự code.** Hãy kích hoạt bước BA (`mems-ba-workflow`) để giải thích bằng ngôn ngữ đơn giản và hỏi lại người dùng chốt phương án trước.

## Tech Stack chuẩn của dự án MEMS
- **Mô hình:** Single-Organization On-Premise (1 tổ chức duy nhất/bản cài đặt; không có tự đăng ký tài khoản hay tự tạo tổ chức).
- **Backend (Microservices - Java 17/21, Spring Boot 3.1.8, Spring Cloud 2022.0.5):**
  - `EurekaServer` (`:8761`): Service Discovery.
  - `APIGateway` (`:8080`): Routing trung tâm & `globalcors`.
  - `IdentityService` (`:8081`): Xác thực JWT Access/Refresh Token, **License Ed25519** (vĩnh viễn, không giới hạn `maxUsers` / `expiresAt`, kích hoạt qua `X-Installer-Key`), Role, Permission, Audit Log nghiệp vụ tiếng Việt.
  - `PeopleService` (`:8082`): Phòng ban, Chức vụ cấu hình động (danh mục quyền tiếng Việt), Nhân sự (hỗ trợ chưa gán phòng ban, email tùy chọn), Giáo viên (định mức `CO_HUU` / `THINH_GIANG`), Sinh viên, Khoa (`subject_category`), Môn học, CTĐT & môn lớp theo giai đoạn học song song (`stageNo`), Lớp học, Phê duyệt (nghỉ việc, điều chuyển, đóng/hủy lớp), Outbox.
  - `ScheduleService` (`:8083`): Khung tiết (`time_slot`), Ngày học tổ chức, Lịch bận giáo viên (`APPROVED`), Lịch học chính thức (trả kèm `classCode`, `className`), Room Schedule (`/schedules/rooms/{roomId}`), lọc phòng khả dụng (`/schedules/available-rooms`), `AutoScheduleSolver` (MRV + Backtracking + Soft Constraints `CandidateOrder`), `ScheduleDraft` (Draft/Confirm).
  - `FacilityService` (`:8084`): Phòng học/phòng máy, Thiết bị & Linh kiện máy tính có Serial, Kho vật tư, Sự cố & tự động giao KTV, Chi phí sửa chữa, Cảnh báo leo thang (`EscalationScheduler`), Báo cáo thống kê CSVC.
- **Database:** MySQL 8.0 (4 schema độc lập: `mems_identity_db`, `mems_people_db`, `mems_schedule_db`, `mems_facility_db`), dùng `JdbcTemplate` / JPA và Migration SQL đánh số trong `docs/phase-1/migrations/`.
- **Giao tiếp liên service:** REST nội bộ bảo vệ bởi header `X-Internal-Api-Key` (`InternalApiFilter`) + **Transactional Outbox / Inbox Pattern** (`outbox_event`, `EventRelayClient`, `OutboxPublisher`).
- **Frontend (`frontend/`):** React 19, TypeScript 6, Vite 8, Tailwind CSS v4, TanStack Query, Zustand, Vitest (`:5173`).
- **Service phụ trợ (độc lập, chưa tích hợp luồng chính):** `ocr-service` (Python FastAPI + PaddleOCR, `:8000`).

## DEV-1: Solution Architecture & Database Design
1. **Kiến trúc & Giao tiếp:** Xác định đúng service sở hữu (`Identity`, `People`, `Schedule`, `Facility`), route trên `APIGateway` (`application.yml`), API nội bộ (`/internal/**` với `X-Internal-Api-Key`) và Outbox/Inbox nếu đồng bộ bất đồng bộ.
2. **Thiết kế Database (MySQL 8.0):**
   - Bảng nghiệp vụ chuẩn dùng khóa chính UUID `char(36)`, `org_id`, `created_at`, `updated_at`, index và `CHECK` phù hợp.
   - Viết migration SQL độc lập trong `docs/phase-1/migrations/` (và cập nhật test schema tương ứng như `people-test-schema.sql` nếu có test H2).
   - Tuyệt đối không join chéo giữa 4 schema MySQL; dùng internal REST hoặc Outbox.
3. **RBAC động (quan trọng):**
   - Không hardcode tên phòng ban/chức vụ nghiệp vụ trong code hay phân quyền.
   - Chỉ phân quyền theo **5 Role nền** (`OWNER`, `MANAGER`, `STAFF`, `TEACHER`, `STUDENT`) kết hợp **Permission code** trong danh mục quyền và phạm vi `ORGANIZATION` / `DEPARTMENT`.

## DEV-2 & DEV-5: Code Generation & Feature Integration
- **Backend:**
  - Tuân thủ phân tầng `controller/` → `service/` → `repository/` (`JdbcTemplate` / JPA), `dto/`, `security/`, `exception/`.
  - Kiểm tra đầy đủ: `OrganizationModuleGuard`, `Actor.requirePermissionIn(...)`, `org_id` / `department_id` scope và `@Valid`.
  - Dùng `@Transactional` + `FOR UPDATE` cho các thao tác tranh chấp (xuất kho, duyệt phiếu, confirm lịch).
  - Không để lại code rỗng hoặc `// TODO`.
- **Frontend:**
  - Cấu trúc feature-based trong `frontend/src/features/<module>/` (`api.ts`, `hooks.ts`, `types.ts`, `pages/`, `components/`).
  - **Strict Permission-Based UI:** Ẩn hoàn toàn menu, tab, nút hành động khi thiếu permission trong `effective permissions` (hoặc module chưa được kích hoạt trong `moduleStates`).
  - Lịch học & Đào tạo dùng bộ lọc **Khoa (`subject_category`)** thay vì Phòng ban; nhân sự/tổ chức mới dùng Phòng ban.
  - Xử lý đủ 4 trạng thái UI (`Loading`, `Success`, `Empty`, `Error`).

## DEV-3: Systematic Debugging
1. Truy vết rõ ranh giới lỗi: Frontend (`http.ts`, Zustand, TanStack Query) → `APIGateway` (`application.yml`) → Service đích (`SecurityFilterChain` → `Controller` → `Service` → MySQL) hoặc `/internal/**` / `outbox_event`.
2. Kiểm tra các nguyên nhân hay gặp trong MEMS: thiếu `X-Internal-Api-Key`, `AccessProfileService` tổng hợp thiếu permission, lệch DTO/test schema H2, hoặc race condition.
3. Sửa đúng nguyên nhân gốc, không nới lỏng bảo mật hay bỏ qua Hard Constraints của `AutoScheduleSolver`.

## DEV-4: Code Review & Security Audit
Kiểm tra mọi thay đổi trên 4 tiêu chí:
1. **Logic & Edge cases:** Null/rỗng, trạng thái không hợp lệ, chống tự duyệt (`SELF_APPROVAL_NOT_ALLOWED`), tồn kho âm, múi giờ `SchoolClock`/UTC, `stageNo >= 1`.
2. **Bảo mật & Phân quyền:** Parameterized query (`?`), không lộ `INTERNAL_API_KEY` / Ed25519 Private Key, kiểm tra `org_id` + scope phòng ban chống IDOR, `OrganizationModuleGuard` trên endpoint mới.
3. **Tính toàn vẹn & Concurrency:** `@Transactional` đầy đủ, rollback sạch khi lỗi confirm draft (`409 SCHEDULE_DRAFT_CONFIRM_FAILED`).
4. **Hiệu năng & Clean Code:** Tránh N+1 query (batch load qua `/internal/**` hoặc `IN (...)`), phân trang `PageResponse`, tái sử dụng UI components trong `frontend/src/components/ui/`.

## DEV-6: Verification Gate (Windows PowerShell)
Bắt buộc chạy và xác nhận pass trước khi báo hoàn thành:
- **Backend (tại từng service bị sửa):**
  ```powershell
  cd backend\<ServiceName>
  .\mvnw.cmd test
  ```
- **Frontend:**
  ```powershell
  cd frontend
  npx vitest run <test-files>
  npm run build
  ```
- **Restart & Migration có chọn lọc:**
  - Chỉ `docker compose up -d --build <service>` hoặc `restart` đúng các service có thay đổi bắt buộc phải khởi động lại mới áp dụng được (ví dụ: sửa code Java, `application.yml`, hoặc cần chạy lại startup seeder). Không restart các service không liên quan, không restart backend khi chỉ sửa Frontend (Vite tự HMR) hoặc chỉ cập nhật DML dữ liệu DB.
  - Nếu có migration SQL mới, tự động chạy trực tiếp trên MySQL bằng `DB_USERNAME`/`DB_PASSWORD` trong `.env`.
- Báo cáo rõ: file đã sửa/tạo, migration SQL (nếu có), kết quả từng lệnh kiểm thử (số test pass/fail/not tested).

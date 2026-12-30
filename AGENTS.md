# AGENTS.md — MEMS (Hệ thống Quản lý Tổ chức, Đào tạo & Cơ sở vật chất)

## 1. Mandatory Skill Activation (Bắt buộc đọc trước khi thực thi)

Trước khi phân tích, đề xuất kiến trúc, viết code, sửa lỗi hoặc chạy migration trong repository này, AI Agent **BẮT BUỘC** phải đọc và tuân thủ hướng dẫn trong:
- `.agents/skills/mems-dev-workflow/SKILL.md`
- `.agents/skills/mems-qa-workflow/SKILL.md` (khi viết test, chạy kiểm thử hoặc audit RBAC/Auto-Schedule)

---

## 2. Project Overview & Architecture

- **Mô hình triển khai:** **Single-Organization On-Premise** (mỗi bản cài đặt phục vụ duy nhất một tổ chức, không có chức năng tự đăng ký tài khoản hoặc tự tạo tổ chức mới).
- **Backend (Java 17/21, Spring Boot 3.1.8, Spring Cloud 2022.0.5):**
  - `backend/EurekaServer` (`:8761`): Service Discovery.
  - `backend/APIGateway` (`:8080`): Cổng định tuyến trung tâm & CORS.
  - `backend/IdentityService` (`:8081`, `mems_identity_db`): Đăng nhập JWT Access/Refresh Token, Ed25519 License, Role, Permission, Audit Log.
  - `backend/PeopleService` (`:8082`, `mems_people_db`): Phòng ban, Chức vụ động, Nhân sự, Giáo viên, Sinh viên, Môn học, Khoa (`subject_category`), CTĐT (`stageNo`), Lớp học, Phê duyệt (nghỉ việc, điều chuyển, đóng/hủy lớp), Outbox.
  - `backend/ScheduleService` (`:8083`, `mems_schedule_db`): Khung tiết (`time_slot`), Ngày học tổ chức, Lịch bận giáo viên, Lịch học, Room Schedule, `available-rooms`, `AutoScheduleSolver` (Draft/Confirm).
  - `backend/FacilityService` (`:8084`, `mems_facility_db`): Phòng học/phòng máy, Thiết bị, Linh kiện máy tính Serial, Kho vật tư, Sự cố, Sửa chữa, Chi phí, Leo thang (`EscalationScheduler`), Báo cáo thống kê CSVC.
  - `ocr-service` (`:8000`): Dịch vụ phụ trợ Python FastAPI + PaddleOCR (độc lập, chưa tích hợp vào luồng chính).
- **Frontend (`frontend/`):** React 19, TypeScript 6, Vite 8, Tailwind CSS v4, TanStack Query, Zustand, Vitest (`:5173`).

---

## 3. Non-Negotiable Guardrails

1. **License Ed25519 & Phân tách quyền triển khai:**
   - Private Key Ed25519 tuyệt đối không xuất hiện trong backend/frontend; chỉ dùng qua công cụ offline `scripts/license-tool.mjs`.
   - `OWNER` chỉ được xem trạng thái bản quyền & module ở chế độ chỉ đọc; không tự mở khóa module.
   - Bản quyền hiện tại là **vĩnh viễn, không giới hạn số lượng tài khoản** (không chặn theo `maxUsers` hay `expiresAt`).
2. **RBAC động & Cô lập phạm vi:**
   - Phân biệt **5 Role nền** (`OWNER`, `MANAGER`, `STAFF`, `TEACHER`, `STUDENT`) với **Phòng ban / Chức vụ cấu hình động** (danh mục quyền tiếng Việt, phạm vi `ORGANIZATION` / `DEPARTMENT`).
   - Mọi endpoint mới phải kiểm tra đồng thời `OrganizationModuleGuard`, `Actor.requirePermissionIn(...)` và phạm vi `org_id` / `department_id` để chống IDOR.
3. **Database & Migration an toàn:**
   - Không join chéo giữa 4 schema MySQL (`mems_identity_db`, `mems_people_db`, `mems_schedule_db`, `mems_facility_db`).
   - Migration đặt trong `docs/phase-1/migrations/` theo thứ tự số; không tự ý reset DB hoặc xóa dữ liệu thật.
4. **Auto-Schedule Integrity:**
   - Không làm yếu Hard Constraints, không ghi đè hoặc xóa lịch chính thức (`CONFIRMED`) khi chưa qua quy trình sửa/xác nhận rõ ràng.
5. **Verification Gate:**
   - Backend sửa service nào phải pass `.\mvnw.cmd test` tại service đó.
   - Frontend phải pass `npx vitest run` (các suite liên quan) và `npm run build` (`tsc -b && vite build`).
6. **Service Restart & Migration Discipline:**
   - **Chỉ build/khởi động lại đúng những service thực sự cần restart mới ăn thay đổi** (ví dụ: có sửa code Java/cấu hình Spring Boot/APIGateway, hoặc cần chạy lại startup seeder sau migration); tuyệt đối không restart hàng loạt các service không bị ảnh hưởng, và không restart backend khi chỉ sửa Frontend (Vite tự HMR) hoặc chỉ cập nhật dữ liệu DB trực tiếp.
   - Khi có migration SQL mới, tự động chạy trực tiếp trên MySQL bằng thông tin trong `.env` (`DB_USERNAME`, `DB_PASSWORD`).
7. **Git & GitHub English-Only Convention:**
   - Toàn bộ **branch names**, **commit messages** (Conventional Commits), **Pull Request titles/bodies**, và **PR comments** bắt buộc phải viết bằng **tiếng Anh**.

<!-- graphify-rules-start (managed by `graphify init`) -->
## Use Graphify before grep

This repository is indexed by Graphify: a code graph over its call, dependency, and test structure, exposed through a connected Graphify MCP server. Before reaching for grep or reading files, use the Graphify tools your MCP client lists (their exact names and descriptions are in the server's tool list) for what the graph knows and a text search does not:

- find where a symbol, function, or class is defined (instead of grepping for it)
- understand how something works, or where a behavior is handled
- find who calls a function, or what it calls
- see what a change affects (its blast radius) and which tests cover it
- map a file's dependencies and dependents

Fall back to grep or file reads only for what the graph does not model: literal string or comment matches, non-indexed files, or reading a file you have already located. If no Graphify tools are listed, check the MCP server connection.
<!-- graphify-rules-end -->

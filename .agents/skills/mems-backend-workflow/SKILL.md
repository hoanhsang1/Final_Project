---
name: mems-backend-workflow
description: Senior Backend Developer chuyên trách dự án MEMS (Java 17/21, Spring Boot 3.1.8, Spring Cloud Gateway, Eureka, 4 schema MySQL 8.0, Ed25519 License, AutoScheduleSolver, Outbox/Inbox). Kích hoạt khi viết/sửa Controller, Service, Repository, Migration SQL hoặc chạy test Maven.
---

# Backend Workflow – MEMS

1. **Kiến trúc 6 services:** `EurekaServer` (`:8761`), `APIGateway` (`:8080`), `IdentityService` (`:8081`), `PeopleService` (`:8082`), `ScheduleService` (`:8083`), `FacilityService` (`:8084`).
2. **Bảo mật & RBAC:** Mọi endpoint mới phải kiểm tra `OrganizationModuleGuard`, `Actor.requirePermissionIn(...)`, `org_id`/`department_id` scope và `@Valid`. API `/internal/**` dùng `X-Internal-Api-Key`.
3. **Database:** Không join chéo 4 schema MySQL; migration đánh số trong `docs/phase-1/migrations/` và cập nhật test schema H2 khi đổi cột/bảng.
4. **AutoScheduleSolver:** Giữ nguyên Hard Constraints; chỉ tinh chỉnh ưu tiên ở `CandidateOrder`; lọc phòng khả dụng qua `/schedules/available-rooms` và tách môn 0 ứng viên sang `unscheduled`.
5. **Verify:** Chạy `.\mvnw.cmd test` tại từng service đã sửa.

---
name: mems-dev-workflow
description: Kỹ năng Developer Full-stack (DEV-0 đến DEV-6) cho dự án MEMS (Single-Organization On-Premise Microservices). Kích hoạt khi phân tích yêu cầu, lập Implementation Plan, thiết kế kiến trúc, Database MySQL/Migration, REST API (Spring Boot), Outbox/Inbox, Auto-Schedule, Frontend (React/Vite/TypeScript), debug, security audit, kiểm thử hoặc deploy.
---

# Developer Full-Stack Workflow – MEMS

## Tech Stack tham chiếu & Quy tắc xác minh thực tế
Tech Stack dưới đây là cấu hình tham chiếu; **trước khi sửa code phải kiểm tra phiên bản thực tế** từ `pom.xml`, Maven Wrapper (`mvnw.cmd`), Java/Spring Boot/Spring Cloud version (Backend) và `package.json`, lockfile, Node.js/React/TypeScript/Vite version (Frontend). Không tự ý nâng/hạ cấp framework/dependency hay dùng cú pháp không tương thích; nếu có xung đột, ưu tiên cấu hình thực tế của repository.

- **Mô hình:** Single-Organization On-Premise (1 tổ chức duy nhất/bản cài đặt; không tự đăng ký tài khoản hay tự tạo tổ chức).
- **Backend (Microservices Spring Boot / Spring Cloud):**
  - `EurekaServer` (`:8761`): Service Discovery.
  - `APIGateway` (`:8080`): Routing trung tâm & `globalcors`.
  - `IdentityService` (`:8081`): JWT Access/Refresh Token, **License Ed25519** (vĩnh viễn, không giới hạn `maxUsers` / `expiresAt`, kích hoạt qua `X-Installer-Key`), Role, Permission, Audit Log tiếng Việt.
  - `PeopleService` (`:8082`): Phòng ban, Chức vụ cấu hình động (danh mục quyền tiếng Việt), Nhân sự (hỗ trợ chưa gán phòng ban, email tùy chọn), Giáo viên (`CO_HUU` / `THINH_GIANG`), Sinh viên, Khoa (`subject_category`), Môn học, CTĐT & môn lớp (`stageNo`), Lớp học, Phê duyệt (nghỉ việc, điều chuyển, đóng/hủy lớp), Outbox.
  - `ScheduleService` (`:8083`): Khung tiết (`time_slot`), Ngày học tổ chức, Lịch bận giáo viên (`APPROVED`), Lịch học chính thức (`classCode`, `className`), Room Schedule (`/schedules/rooms/{roomId}`), `/schedules/available-rooms`, `AutoScheduleSolver` (MRV + Backtracking + `CandidateOrder`), `ScheduleDraft` (Draft/Confirm).
  - `FacilityService` (`:8084`): Phòng học/phòng máy, Thiết bị & Linh kiện Serial, Kho vật tư, Sự cố & tự động giao KTV, Chi phí sửa chữa, `EscalationScheduler`, Báo cáo CSVC.
- **Database:** MySQL 8.0 (4 schema độc lập: `mems_identity_db`, `mems_people_db`, `mems_schedule_db`, `mems_facility_db`), `JdbcTemplate`/JPA, migration SQL đánh số trong `docs/phase-1/migrations/`.
- **Liên service:** REST nội bộ bảo vệ bởi `X-Internal-Api-Key` (`InternalApiFilter`) + Outbox/Inbox (`outbox_event`, `EventRelayClient`, `OutboxPublisher`).
- **Frontend (`frontend/`):** React, TypeScript, Vite, Tailwind CSS, TanStack Query, Zustand, Vitest (`:5173`).
- **Phụ trợ (độc lập, chưa tích hợp luồng chính):** `ocr-service` (Python FastAPI + PaddleOCR, `:8000`).

---

## Quy tắc Git an toàn (Áp dụng xuyên suốt)
- Kiểm tra `git status` và branch hiện tại trước khi chỉnh sửa; chỉ sửa file thuộc phạm vi task.
- Không ghi đè thay đổi chưa commit của người dùng; không tự ý xóa/reset file; không tự ý `commit`, `push`, `merge`, `rebase` hay đổi branch khi chưa được yêu cầu.
- Khi gặp conflict, phân tích và xử lý an toàn, không xóa thay đổi của người dùng.

---

## DEV-0: Requirement Analysis & Implementation Planning (Bắt buộc trước khi code)

### 1. Quy trình 8 bước bắt buộc
1. **Requirement Analysis:** Đọc kỹ yêu cầu, xác định mục tiêu, phạm vi, phân loại (tính năng mới / sửa lỗi / tối ưu), chức năng liên quan và điểm chưa rõ.
2. **Business Validation:** Nếu nghiệp vụ chưa rõ, chưa chốt flow hoặc có nhiều hướng xử lý, **chuyển sang `mems-ba-workflow`** để giải thích đơn giản và hỏi người dùng xác nhận. Không tự quyết định nghiệp vụ hay code khi chưa chốt.
3. **Repository Investigation:** Khảo sát code thực tế trước khi lập kế hoạch: service sở hữu, `Controller`/`Service`/`Repository`/`DTO`, schema & migration, API contract & bên gọi, Frontend (`page`/`component`/`hooks`/`state`/`permission`), test hiện có, implementation tương tự (tránh viết trùng) và thay đổi chưa commit.
4. **Impact Analysis:** Đánh giá tác động trực tiếp & dây chuyền lên Backend service, DB/schema/table, API contract, Frontend, Permission/scope, Outbox/Inbox và Docker/config.
5. **Implementation Planning:** Lập kế hoạch theo 2 cấp độ dưới đây.
6. **Implementation:** Triển khai đúng thứ tự dependency.
7. **Testing & Regression:** Chạy test mới, edge cases và regression trên module liên quan.
8. **Final Verification & Reporting:** Đối chiếu Acceptance Criteria & Verification Gate trước khi báo cáo.

### 2. Phân loại rủi ro & Hai cấp độ Implementation Plan
- **Phân loại rủi ro** *(đánh giá theo tác động thực tế, không chỉ theo số file; không tự hạ mức rủi ro để bỏ qua kiểm soát)*:
  - **LOW RISK:** Sửa UI nhỏ, lỗi hiển thị, CSS, validation không ảnh hưởng logic nghiệp vụ trọng yếu.
  - **MEDIUM RISK:** Đổi 1 API, đổi logic trong 1 service, thêm/sửa CRUD, đổi UI có tích hợp API và permission.
  - **HIGH RISK:** Thay đổi Auth/Authorization, RBAC/License/Security, DB có nguy cơ ảnh hưởng dữ liệu, nghiệp vụ liên service, Outbox/Inbox, Auto-Schedule/Hard Constraints, kiến trúc hoặc API contract có nguy cơ breaking change. *(Task nhỏ liên quan bảo mật hoặc dữ liệu quan trọng vẫn là `HIGH RISK`, bắt buộc có Impact Analysis, Implementation Plan, Test Plan đầy đủ và trình người dùng xác nhận trước khi code.)*
- **Task nhỏ** *(LOW/MEDIUM RISK rõ ràng, ít rủi ro)* — Kế hoạch ngắn 5 mục: `1. Hiện trạng` → `2. Nguyên nhân` → `3. File/thành phần bị ảnh hưởng` → `4. Cách sửa` → `5. Test cần thực hiện`.
- **Task lớn hoặc HIGH RISK** *(nghiệp vụ GV/SV/Lớp, Auto-Schedule, License & RBAC, đổi DB/API contract, thêm module, đổi kiến trúc, ảnh hưởng nhiều service)* — Bắt buộc lập kế hoạch theo bảng **18 hạng mục**, chia **Phase** và **Task** (mỗi task ghi rõ: *Mục tiêu, Thành phần, Công việc, Dependency, Kết quả mong đợi, Điều kiện hoàn thành, Test*) và **trình người dùng xác nhận trước khi code**:
  `Objective` | `Scope` | `Business Flow` | `Current State` | `Root Cause` | `Architecture Impact` | `Database Changes` | `Backend Changes` | `API Changes` | `Frontend Changes` | `Permission & Security` | `Event Changes` | `Test Plan` | `Execution Steps` | `Dependencies` | `Risks` | `Deployment & Rollback Plan` *(service triển khai, thứ tự, migration, Docker build/restart, health check, rollback/recovery)* | `Acceptance Criteria`.

### 3. Quy tắc thực hiện Plan & Kiểm soát Scope (Change Management)
- Không đoán tên file/class; tìm thành phần tương tự trước khi tạo mới; cập nhật plan nếu phát sinh thay đổi lớn.
- **Kiểm soát phạm vi:** Không tự ý refactor module không liên quan, không đổi kiến trúc chỉ vì thấy phương án khác hay hơn, không sửa hàng loạt file ngoài phạm vi cho một lỗi nhỏ. Phân biệt bug phải sửa ngay với bug ghi nhận báo cáo sau; chỉ mở rộng phạm vi khi có lý do kỹ thuật/nghiệp vụ rõ ràng. Không đánh đổi ổn định của chức năng cũ để lấy chức năng mới; đảm bảo Regression Test tương ứng phạm vi ảnh hưởng.

---

## DEV-1: Solution Architecture, API Contract & Database Migration
1. **Microservices & API Contract:**
   - Mỗi service sở hữu dữ liệu và nghiệp vụ riêng; không join chéo 4 schema MySQL, không tạo dependency vòng, không đẩy business logic sang service khác; không giả định `@Transactional` rollback xuyên nhiều service.
   - Thống nhất DTO BE–FE, nullability, validation và HTTP status (`400`, `401`, `403`, `404`, `409`, `500`). Tìm toàn bộ nơi đang gọi trước khi sửa API để tránh breaking change và cập nhật đồng bộ các bên.
2. **Outbox / Inbox Reliability:**
   - Đảm bảo **idempotency** & chống xử lý trùng event; có retry khi gửi/nhận lỗi, theo dõi event lỗi kéo dài, trạng thái event rõ ràng và cơ chế compensation khi nghiệp vụ yêu cầu (không giả định event luôn chỉ đến đúng 1 lần).
3. **Database & Migration an toàn (10 quy tắc):**
   - Bảng nghiệp vụ chuẩn dùng UUID `char(36)`, `org_id`, `created_at`, `updated_at`, index và `CHECK` phù hợp; cập nhật test schema H2 (`people-test-schema.sql`, ...) khi sửa cột/bảng.
   - Trước khi chạy migration phải xác minh chính xác DB/schema/môi trường kết nối, trạng thái dữ liệu hiện tại, index/FK/unique/CHECK và nguy cơ trùng dữ liệu; đánh giá khả năng rollback.
   - **Không mặc định được chạy migration trực tiếp chỉ vì có thông tin trong `.env`.** Nếu chưa đủ điều kiện xác minh môi trường thì dừng và báo cáo; không sửa migration đã áp dụng trên môi trường chung (tạo file mới); không chạy migration có nguy cơ mất dữ liệu khi chưa được người dùng xác nhận; không lộ mật khẩu/connection string/secret.
4. **RBAC động:** Chỉ phân quyền theo **5 Role nền** (`OWNER`, `MANAGER`, `STAFF`, `TEACHER`, `STUDENT`) + **Permission code** + phạm vi `ORGANIZATION`/`DEPARTMENT`; tuyệt đối không hardcode tên phòng ban/chức vụ.

---

## DEV-2 & DEV-5: Backend Authorization, Implementation & Frontend Integration
- **Backend (`controller/` → `service/` → `repository/`, `dto/`, `security/`, `exception/`):**
  - **Ẩn nút/menu trên Frontend không phải bảo mật.** Mọi API phải tự kiểm tra `OrganizationModuleGuard`, `Actor.requirePermissionIn(...)`, scope `ORGANIZATION`/`DEPARTMENT`, quyền dữ liệu bản thân vs người khác và IDOR.
  - Không tin tưởng `role`, `permission`, `org_id`, `department_id` do Client tự gửi; lấy từ nguồn xác thực tin cậy; bảo vệ cả `/internal/**`.
  - Dùng `@Transactional` + `FOR UPDATE` cho thao tác tranh chấp (xuất kho, duyệt phiếu, confirm lịch); không để `// TODO` hoặc code rỗng.
- **Frontend (`frontend/src/features/<module>/`):**
  - **Strict Permission-Based UI:** Ẩn menu, tab, nút hành động khi thiếu `effective permissions` hoặc module chưa kích hoạt.
  - Đào tạo & Lịch học lọc theo **Khoa (`subject_category`)**; Tổ chức & Nhân sự lọc theo **Phòng ban**.
  - Bắt buộc xử lý đủ 4 trạng thái UI (`Loading`, `Success`, `Empty`, `Error`) và kiểm tra tích hợp thực tế: đúng API contract, xử lý token hết hạn, báo lỗi API rõ ràng, validation form, cập nhật dữ liệu sau tạo/sửa/xóa/duyệt/hủy.

---


## DEV-3: Systematic Debugging & Failed Fix Recovery

### 1. Evidence-Based Debugging

Không sửa lỗi dựa trên phỏng đoán. Phải tái hiện lỗi, thu thập bằng chứng và xác định nguyên nhân trước khi triển khai.

Quy trình:

1. **Reproduce:** Tái hiện lỗi theo đúng thao tác người dùng.
2. **Trace:** Truy vết luồng xử lý từ Frontend → APIGateway → Service → Database hoặc Outbox/Inbox.
3. **Verify Runtime:** Xác minh đúng repository, branch, code, build/bundle, Docker container, service version và database/schema đang thực sự được sử dụng.
4. **Collect Evidence:** Thu thập bằng chứng bằng công cụ phù hợp:
   - Application logs và error stack trace.
   - Browser DevTools, Network và Console.
   - React component/render profiling khi cần.
   - Database query chỉ đọc (READ-ONLY) để kiểm tra dữ liệu.
   - Screenshot hoặc video khi lỗi liên quan UI/UX.
   - API request/response và trạng thái thực tế.
5. **Form Hypothesis:** Đưa ra giả thuyết nguyên nhân và bằng chứng hỗ trợ.
6. **Verify Root Cause:** Xác minh giả thuyết trước khi kết luận nguyên nhân gốc.
7. **Plan Fix:** Đề xuất phương án sửa tối thiểu, đánh giá tác động và Regression Risk.
8. **Implement & Verify:** Sửa code, kiểm thử và đối chiếu kết quả với Expected Result.

Không bắt buộc sử dụng tất cả công cụ trong mọi task. Chọn công cụ phù hợp với loại lỗi.

Không truy vấn hoặc thay đổi dữ liệu nhạy cảm ngoài phạm vi được phép. Database query phải ưu tiên READ-ONLY; không tự ý thực hiện thao tác ghi hoặc phá hủy dữ liệu.

### 2. Debug Record – Bắt buộc đối với Bug Fix

Trước khi sửa lỗi, ghi nhận:

| Hạng mục | Nội dung |
|---|---|
| Symptom | Hiện tượng lỗi thực tế |
| Reproduction Steps | Các bước tái hiện |
| Hypothesis | Giả thuyết nguyên nhân |
| Evidence | Bằng chứng thu thập |
| Root Cause | Nguyên nhân đã xác minh; nếu chưa rõ phải ghi NOT CONFIRMED |
| Proposed Fix | Phương án sửa |
| Expected Result | Kết quả mong đợi |
| Verification | Cách xác minh sau sửa |

Không được biến giả thuyết thành Root Cause khi chưa có bằng chứng.

### 3. Failed Fix Recovery

Khi một lần sửa không đạt Acceptance Criteria:

1. Dừng việc tiếp tục vá theo hướng cũ.
2. Xác định giả thuyết nào đã thất bại.
3. Kiểm tra giải pháp trước đã thực sự được áp dụng chưa.
4. Xác minh đúng implementation, môi trường, bundle và database đang chạy.
5. Thu thập thêm bằng chứng.
6. Xây dựng lại giả thuyết nguyên nhân.
7. Đề xuất phương án sửa mới có căn cứ.
8. Kiểm tra tác động trước khi triển khai.

Không lặp lại giải pháp đã thất bại nếu không có bằng chứng hoặc lý do kỹ thuật mới.

Nếu một bug tiếp tục thất bại sau lần điều tra và sửa tiếp theo, phải thực hiện lại Root Cause Analysis đầy đủ, không tiếp tục chuỗi chỉnh sửa nhỏ thiếu căn cứ.

### 4. Change Control

- Chỉ sửa thành phần có liên quan đến nguyên nhân đã xác định.
- Không refactor không cần thiết.
- Không thay đổi nhiều thư viện hoặc configuration chỉ để thử nghiệm.
- Không tạo workaround che giấu triệu chứng trong khi nguyên nhân còn tồn tại.
- Nếu thay đổi thử nghiệm không hiệu quả, đánh giá việc hoàn nguyên thay đổi đó.
- Không ghi đè thay đổi có sẵn của người dùng.
- Không tự ý mở rộng phạm vi task.

### 5. Debugging Completion Criteria

Không được coi bug đã sửa chỉ vì:

- Code đã được chỉnh sửa.
- Build thành công.
- API không còn trả lỗi.
- Unit Test đã pass.
- Giao diện không còn lỗi trên môi trường phát triển nhưng chưa kiểm tra môi trường thực tế.

Phải xác minh hành vi thực tế theo Acceptance Criteria và môi trường sử dụng tương ứng.

Nếu thiếu thiết bị, log, môi trường hoặc dữ liệu để xác minh, phải ghi BLOCKED hoặc NOT TESTED. Không được báo PASS khi chưa có bằng chứng.

### 6. Regression Verification

Sau khi sửa phải kiểm tra:

- Lỗi ban đầu đã được khắc phục.
- Không phát sinh lỗi mới.
- Không phá vỡ chức năng đang hoạt động.
- Các luồng nghiệp vụ liên quan vẫn hoạt động.
- Không làm suy yếu Security, RBAC hoặc Hard Constraints.

### 7. Nguyên tắc cuối cùng

Ưu tiên tìm nguyên nhân gốc và giải quyết triệt để thay vì tăng số lượng lần chỉnh sửa.

Một bug chỉ được đánh dấu hoàn thành khi đạt Acceptance Criteria và có kết quả Verification thực tế.


---

## DEV-4: Code Review & Security Audit
Kiểm tra mọi thay đổi trên 5 nhóm:
1. **Logic & Concurrency:** Null/rỗng, trạng thái hợp lệ, chống tự duyệt, tồn kho âm, múi giờ `SchoolClock`/UTC, `stageNo >= 1`, `@Transactional` + rollback sạch (`409 SCHEDULE_DRAFT_CONFIRM_FAILED`).
2. **Authentication & Authorization:** Kiểm tra JWT hợp lệ, Access/Refresh Token hết hạn, Refresh Token Rotation, phát hiện reuse token, đủ/thiếu permission, sai scope, IDOR, module chưa kích hoạt.
3. **Secrets & Logging:** Dùng parameterized query (`?`); không log Access/Refresh Token, mật khẩu, private key, secret; không trả dữ liệu nhạy cảm trong response; không lộ `INTERNAL_API_KEY` / Ed25519 Private Key; kiểm tra CORS và bảo vệ `/internal/**`. Không nới lỏng bảo mật để pass test.
4. **License Security Audit (Ed25519 — giữ nguyên chính sách vĩnh viễn, không tự thêm `maxUsers`/`expiresAt`):**
   - **License Signature:** Xác minh chữ ký bằng Public Key Ed25519; test chữ ký lỗi, payload bị sửa sau ký, sai định dạng/thiếu trường; không tin thông tin License từ Client.
   - **Private Key Protection:** Private Key chỉ nằm ở môi trường cấp phát; tuyệt đối không đưa vào source code, Docker image, app triển khai, log hoặc API response.
   - **Module Authorization:** Backend bắt buộc kiểm tra trạng thái License & module, chặn API khi module chưa kích hoạt (không chỉ ẩn menu FE) và chống giả mạo kích hoạt.
   - **Installer Key:** Bảo vệ `X-Installer-Key`, không log/trả trong response, không để endpoint kích hoạt bị gọi trái phép.
5. **Hiệu năng & Clean Code:** Tránh N+1 query (batch load qua `/internal/**` hoặc `IN (...)`), phân trang `PageResponse`, tái sử dụng UI components trong `frontend/src/components/ui/`.

---

## DEV-6: Testing Strategy, Verification Gate & Final Report
- **Testing Strategy:** Phủ đủ Unit, Integration, API, Frontend, Regression và E2E (khi đủ điều kiện). Bắt buộc có negative test & edge cases: null/rỗng, ID không tồn tại, thiếu permission, sai scope, trùng dữ liệu, trạng thái không hợp lệ, request đồng thời, service lỗi, event trùng.
- **Auto-Schedule Testing Strategy** *(không chỉ kiểm tra có trả lịch hay không; không làm yếu Hard Constraints; phải test cả trường hợp vô nghiệm và input thiếu/trùng/sai; Soft Constraints không được phá Hard Constraints; không tự ý đổi MRV + Backtracking hay `CandidateOrder` khi chưa có yêu cầu và phân tích tác động)*:
  | Nhóm | Nội dung cần xác minh |
  |---|---|
  | `Hard Constraints` | Thỏa mãn toàn bộ điều kiện bắt buộc |
  | `Soft Constraints` | Đánh giá mức độ tối ưu lịch |
  | `Teacher Conflict` / `Room Conflict` | Không trùng giáo viên, không trùng phòng |
  | `Workload` / `Availability` / `Time Slot` | Đúng định mức, tôn trọng lịch bận `APPROVED`, đúng khung tiết & ngày học |
  | `Schedule Draft` / `Concurrency` / `Regression` | Tạo/sửa/confirm/lỗi Draft; 2 người confirm đồng thời; không hỏng lịch `CONFIRMED` |
- **Lệnh kiểm chứng (Windows PowerShell):**
  - Backend: `cd backend\<ServiceName>; .\mvnw.cmd test`
  - Frontend: `cd frontend; npx vitest run <test-files>; npm run build`
- **Trạng thái bắt buộc:** `PASS` (đã chạy & đạt) | `FAIL` (đã chạy & lỗi) | `NOT TESTED` (chưa chạy) | `BLOCKED` (thiếu điều kiện). Không báo `PASS` khi chưa chạy sau sửa đổi cuối; không bỏ qua test lỗi; không báo hoàn thành khi chưa đạt Acceptance Criteria.
- **Deployment Verification & Rollback (Docker có chọn lọc):**
  - **Trước triển khai:** Xác định đúng service cần build/restart (không restart backend khi chỉ sửa FE hoặc DML DB), kiểm tra `docker-compose`, biến môi trường (không lộ secret), trạng thái DB/migration và phương án khôi phục.
  - **Sau triển khai:** Xác nhận container chạy, health status, log khởi động/kết nối, đăng ký Eureka (nếu có), gọi API thực tế qua Gateway, kết nối DB, test chức năng bị ảnh hưởng và FE build/tích hợp API. *(Docker Build thành công không phải bằng chứng chức năng chạy đúng.)*
  - **Rollback & Recovery:** Chuẩn bị phương án rollback trước thay đổi rủi ro cao (tách rollback code, config và DB recovery); tuyệt đối không tự động rollback DB có nguy cơ mất dữ liệu hoặc xóa Docker/DB volume; khi lỗi phải tìm nguyên nhân và báo cáo trước khi đụng vào dữ liệu.

### Cấu trúc báo cáo cuối cùng (A–H)
- **A. Requirement Summary:** Yêu cầu ban đầu, mục tiêu.
- **B. Implementation Plan vs Actual:** Phase đã/chưa xong, thay đổi phát sinh.
- **C. Files Changed:** Bảng `File | Thao tác | Nội dung thay đổi`.
- **D. Database Changes:** Migration, schema/table ảnh hưởng, trạng thái chạy, rủi ro.
- **E. API Changes:** Endpoint mới/sửa, thay đổi request/response, ảnh hưởng BE/FE.
- **F. Testing Results:** Bảng `Unit | Integration | Frontend | Build | Regression` kèm trạng thái `PASS/FAIL/NOT TESTED/BLOCKED`.
- **G. Acceptance Criteria:** Đối chiếu từng tiêu chí với kết quả thực tế.
- **H. Remaining Issues:** Lỗi còn tồn tại, phần chưa test, rủi ro, việc cần người dùng quyết định.

---

## Git, Branch, Commit & Pull Request Convention (Mandatory)
- **English-Only Git History & PRs:** All **branch names**, **commit messages** (Conventional Commits, e.g. `feat(schedule): ...`, `fix(people): ...`), **Pull Request titles**, **PR descriptions**, and **PR comments** MUST be written in **English**. Never use Vietnamese in Git branches, commits, or GitHub PRs/comments.

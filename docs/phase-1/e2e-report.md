# BÁO CÁO P10 — KIỂM THỬ TÍCH HỢP XẾP LỊCH TỰ ĐỘNG (DB LOCAL)

> Ngày chạy: 2026-11-27 · Nhánh: `feature/auto-schedule-integration-test` (tách từ `3732d53`)
> Phạm vi: **chỉ kiểm thử + báo cáo**, không thêm chức năng mới.
> Trạng thái git: **chưa commit, chưa push, chưa merge, chưa deploy**.

---

## 1. Môi trường & cách ly

| Hạng mục | Giá trị |
|---|---|
| DB | MySQL local `127.0.0.1:3306`, 4 schema riêng `mems_e2e_identity_db`, `mems_e2e_people_db`, `mems_e2e_schedule_db`, `mems_e2e_facility_db` |
| Cấu trúc schema | Clone từ DB live, sau đó chạy `docs/phase-1/e2e/e2e-schema-patch.sql` (bù các cột/bảng của migration 43–59) |
| Dữ liệu | `docs/phase-1/e2e/seed-e2e.sql`: 2 org E2E, 8 tài khoản `e2e_*` (+1 `e2e2_staff` của org2 do `e2e-fixtures.sql` thêm, ngoài phép đếm T1), 4 GV, 95 HS, 10 lớp, 12 lớp-môn, 7 phòng, 6 ca, 5 buổi có sẵn |
| Service | Chạy native (không Docker): gateway 9080, identity 9081, people 9082, schedule 9083, facility 9084 |
| Eureka | Tắt 2 chiều (`--eureka.client.register-with-eureka=false --eureka.client.fetch-registry=false`) để **không đụng registry thật** |
| Secret | Đọc từ `.env` lúc chạy, không in ra log |
| Múi giờ | JVM `-Duser.timezone=Asia/Ho_Chi_Minh` + JDBC `connectionTimeZone=%2B07:00&forceConnectionTimeZoneToSession=true` |

> **Đã chốt 2026-12-05: mọi `DB_URL` mang
> `connectionTimeZone=%2B07:00&forceConnectionTimeZoneToSession=true`.** Đo thật với MySQL
> `--default-time-zone='+00:00'` + JVM +07 (IdentityService, mysql-connector-j 8.0.33), ghi
> `Timestamp.from(Instant.now())` rồi so với cột `DEFAULT CURRENT_TIMESTAMP(3)`:
>
> | `DB_URL` | `@@session.time_zone` | Lệch giữa hai cột |
> |---|---|---|
> | không tham số (compose cũ) | `+00:00` | **25 199 giây** (7 giờ) |
> | `serverTimezone=Asia/Ho_Chi_Minh` | `+00:00` | **vẫn 7 giờ** — `serverTimezone` một mình **không đủ** |
> | `serverTimezone=…&forceConnectionTimeZoneToSession=true` | — | **lỗi** `Unknown or incorrect time zone: 'Asia/Ho_Chi_Minh'` (server chưa nạp `mysql.time_zone_name`) |
> | `connectionTimeZone=%2B07:00&forceConnectionTimeZoneToSession=true` | `+07:00` | **0 giây** |
>
> Vì vậy dùng **offset số** (`%2B07:00`), không dùng tên vùng. `NOW()`/`CURRENT_TIMESTAMP` khi đó
> cũng chạy ở +07 nên cột app ghi và cột `DEFAULT CURRENT_TIMESTAMP` cùng khung giờ, kể cả khi MySQL
> chạy UTC. Mã so sánh thời gian vẫn phải lấy mốc từ app (`Instant`/`Timestamp`), không dùng `NOW()`.
>
> Đã chạy thật IdentityService trên MySQL UTC: token hết hạn 5 giây → **400**, token còn hạn → **204**,
> dùng lại token → **400**, dòng `LOGIN_FAILED` **vẫn còn** sau khi đăng nhập trả 401 (audit ghi ở
> `PROPAGATION_REQUIRES_NEW`).
>
> **Đồng bộ phía code (2026-12-05):** `account.last_login_at` và
> `refresh_token.issued_at/expires_at/revoked_at` trước đây ghi
> `LocalDateTime.now(ZoneOffset.UTC)` nên vẫn lệch 7 giờ so với `DEFAULT CURRENT_TIMESTAMP` dù cấu
> hình đã đúng. Nay cả hai dùng `com.mems.util.AppTime` (+07 **cố định**, không phụ thuộc
> `-Duser.timezone` của máy). Đo trên stack đang chạy (MySQL UTC, phiên +07): `last_login_at`,
> `issued_at` và `updated_at` lệch **0 giây**; `expires_at` đúng 7 ngày; `POST /auth/refresh` →
> **200**. Token phát hành **trước** bản sửa vẫn mang mốc UTC nên hết hạn sớm tối đa 7 giờ — chấp
> nhận được vì TTL 7 ngày và chỉ ảnh hưởng phiên cũ, không cần migrate dữ liệu.

Script: `run-services.sh`, `stop-services.sh`, `run_scenarios.py` (đều trong `docs/phase-1/e2e/`).
Bằng chứng thô: `docs/phase-1/e2e/results/t-scenarios/*.json`, tổng hợp `results/scenario-summary.json`.

---

## 2. Kết quả T1–T14 (05/12: 35/35 · 06/12: 33/35 · 07/12: 35/35 · **11/12: 35/35 chạy lại từ DB trắng**)

| Mã | Kịch bản | Kết quả | Bằng chứng |
|---|---|---|---|
| T1 | Nạp dữ liệu mẫu | PASS | 10 bảng đúng số lượng: org 2, account **8** (thêm `e2e_giao_vu` từ `f2a6ef7`), teacher 4, student 95, class 10, class_subject 12, class_student 95, classroom 7, time_slot 6, session 5 |
| T2 | Lớp 3 môn, tạo nháp | PASS | 6 buổi, 0 xung đột, 0 unscheduled; Toan 2 / Van 2 / Ly 2 |
| T3 | Xác nhận nháp | PASS | confirm 200 created=6; DB 6 buổi; list theo lớp 6; `/schedules/me` GV1 2 buổi, HS 6 buổi |
| T4 | GV không đủ điều kiện 1 môn | PASS | Môn Anh unscheduled lý do "Không có giáo viên đủ điều kiện dạy môn Anh"; Toán vẫn xếp 2 buổi GV1 |
| T5 | Toàn bộ phòng máy bảo trì | PASS | Môn Tin unscheduled lý do "Không có phòng máy đủ 30 chỗ cho môn Tin" |
| T6 | Tạo tay buổi trùng nháp rồi xác nhận | PASS | confirm 409, created=0, failed lý do "Giáo viên đã có lịch trong khung giờ này"; lớp 10X **0 buổi** (rollback) |
| T7 | Tắt module `SCHEDULE_MANAGEMENT` | PASS* | Ghi bị chặn 400 `MODULE_NOT_ENABLED`, đọc vẫn 200; bật lại ghi 201 |
| T8 | Người không có quyền gọi API | PASS | 403 `FORBIDDEN` |
| T9 | Org khác dùng id lớp của org này | PASS (07/12) | Login `e2e2_staff` OK; list nháp org1 từ org2 `[]`; tạo nháp bằng id lớp org1 → **400** `VALIDATION_ERROR` "Lớp không tồn tại trong tổ chức"; list lịch org1 `[]` |
| T10 | Nhập 07:30 | PASS | DB `2026-11-30 07:30:00`, API trả `2026-11-30T00:30:00Z` |
| T11 | Buổi lẻ chiếm ô mẫu của 10A ở 1 tuần | PASS | Nháp 10G+10Z: 6 buổi, **đúng 1 ngoại lệ** `ROOM_CHANGED` → R3, lý do "Đổi phòng sang R3 vì phòng đã có buổi của lớp …0007" |
| T12 | Sửa tay 1 buổi nháp rồi xác nhận | PASS | PATCH 200 (R5, 10:55 VN, manual=true); confirm created=1; DB GV4 / R5 / `2026-12-02 10:55:00` |
| T13a | Phòng thường kín → dùng phòng máy | PASS | Nháp môn ANY vào R6 (phòng máy) |
| T13b | Còn phòng thường → không dùng phòng máy | PASS | Nháp cùng điều kiện vào R2 (phòng thường), 0 ngoại lệ |
| T14 | Lớp đã đủ buổi kế hoạch | PASS (07/12) | **400** `VALIDATION_ERROR` "Không còn buổi học nào cần xếp cho lớp đã chọn trong khoảng ngày này" (không sinh lịch nháp rỗng) |
| T4 (bổ sung) | Môn thiếu GV nhưng môn khác vẫn xếp | PASS | 10B: 2 items (Toán) + 1 unscheduled (Anh) |

\* **Sai lệch kỹ thuật của T7:** `SCHEDULE_MANAGEMENT` có `module.is_core=1` trong catalog nên Identity luôn trả về active dù `organization_module.status` khác `active` (SQL: `is_core=TRUE OR status='active'`). Để kiểm chứng cơ chế chặn ghi/cho đọc, test **tạm** đặt `is_core=0` + `status='requested'` (`01_identity_db.sql` định nghĩa ENUM `('requested','active','rejected')`, **không có** `disabled`) trong schema E2E, chạy xong **khôi phục cả hai**. DB live không bị đụng. Xem mục rủi ro R2.

> **Chốt nguyên nhân T9/T14 (07/12) — không phải lỗi app, kỳ vọng test đã cũ.**
> `ScheduleDraftService.create` cố ý trả `400 VALIDATION_ERROR` khi **không có buổi nào cần xếp**
> (logic có từ `1311a15`, 28/11) để không lưu lịch nháp rỗng:
> - **T14** (10D đã đủ 2/2 buổi): trả 400. Câu lỗi cũ *"Không lớp nào có môn học trong chương trình
>   để xếp lịch"* **sai bản chất** (lớp có môn, chỉ là 0 buổi còn lại) → đã sửa fallback thành
>   *"Không còn buổi học nào cần xếp cho lớp đã chọn trong khoảng ngày này"*.
> - **T9** (org2 dùng id lớp của org1): trả 400 kèm *"Lớp không tồn tại trong tổ chức"* — đúng mục
>   tiêu bảo mật (không lộ dữ liệu lớp); chỉ status khác kỳ vọng `201 + 1 unscheduled` cũ.
>
> `docs/phase-1/e2e/run_scenarios.py` đã cập nhật T9/T14 chờ **400 + code + câu lỗi**; thêm unit test
> `ScheduleDraftServiceTest.rejectsClassesAlreadyFullyScheduled` (lớp đủ buổi → `VALIDATION_ERROR`,
> không tạo `schedule_draft`) — **13/13 test** của lớp này PASS (07/12).
>
> **Đã chạy lại toàn bộ T1–T14 ngày 07/12: 35/35 check PASS, EXIT 0** trên stack thật (MySQL 8.0.44
> portable · 5 service native 9080–9084 · schema `mems_e2e_*`). Lệnh:
> `bash docs/phase-1/e2e/bootstrap-e2e.sh` → `bash docs/phase-1/e2e/run-services.sh` →
> `python docs/phase-1/e2e/run_scenarios.py`. Bằng chứng mới ghi đè ở
> `docs/phase-1/e2e/results/scenario-summary.json` + `results/t-scenarios/`.
>
> Hai lỗi của **bộ chạy** (không phải app) phát hiện trong lần chạy này và đã sửa:
> - `e2e-fixtures.sql` chèn `e2e2_staff` **sau** đoạn gán `account_role` nên tài khoản không có
>   role → login 403 `ACCOUNT_NO_ROLES`. Đã thêm gán role `ACADEMIC_STAFF` cho tài khoản này.
> - T7 không thể dùng `status='disabled'`: schema dựng từ `01_identity_db.sql` khai báo
>   `ENUM('requested','active','rejected')`. Script dùng `'requested'` (đúng ENUM) và ghi chú rõ.
>
> Không dùng số 35/35 của 05/12 để thay cho lần chạy này; số 33/35 là lần 06/12 trước khi sửa.
>
> **Chạy lại 11/12 sau khi dựng DB trắng (`bootstrap-e2e.sh`)**: vẫn 35/35, EXIT 0. Lần này lộ thêm
> một lỗi fixture: `e2e-fixtures.sql` xoá toàn bộ `account_role` rồi chỉ gán lại role `STAFF` cho
> `e2e2_staff`, nên `e2e_giao_vu` mất `STAFF` → Identity không đi nhánh quyền-theo-chức-vụ
> (PeopleService) mà đọc `role_permission`, token thiếu `class.view`/`student.view` → `GET /api/classes`
> trả 403 dù login 200. Đã gán `STAFF` cho **cả hai** tài khoản giáo vụ; token sau đó có 24 quyền
> (gồm `class.view`, `student.view`) và `/api/classes` trả 200 / 10 lớp.

---

## 3. DoD tổng (mục 7 kế hoạch) — 8/10 đạt

| # | Điều kiện | Trạng thái | Căn cứ |
|---|---|---|---|
| 1 | D1 chốt (hoặc ghi dùng mặc định); D8–D11 xác nhận | ☐ **Một phần** | D1 đã ghi "dùng mặc định" trong tài liệu + SQL canonical; **D8–D11 vẫn là [ĐỀ XUẤT]/[Cần bạn chọn]**, chưa có văn bản xác nhận của bạn |
| 2 | Môn có category + yêu cầu phòng; chuyên môn có category; một quy tắc D1 | ☑ | T2/T4/T5/T13; `TeacherEligibilityTest` 9, `SubjectCategoryRepositoryTest` 7, `TeacherEligibilityTest` (service) 9 |
| 3 | Bảng tiết / quy tắc lớp / giờ rảnh cấu hình qua API + giao diện | ☑ | `ScheduleConfigController` 6 endpoint; `schedule-config-page.tsx`; `ScheduleConfigServiceTest` 11; FE `schedule-config-page.test.tsx` |
| 4 | Phòng cấp org, đúng loại & sức chứa ở cả tay và tự động | ☑ | T5, T13a/b, T11; `ScheduleServiceRoomTest` 8; room filter `status='active' && brokenEquipmentCount=0` |
| 5 | Solver thuần, S1–S14 xanh; checker độc lập không thấy xung đột | ☑ | `AutoScheduleSolverTest` 16 test (S1–S14) PASS; `ScheduleConflictChecker` (test) đối chiếu; T2 `conflicts=[]` |
| 6 | Nháp → xem trước → xác nhận; kiểm lại từng buổi, không dữ liệu dở dang | ☑ | T2/T3/T6/T12; confirm 409 rollback `created=0`, T6 DB 0 buổi |
| 7 | `session.subject_id` có và dùng để đếm buổi | ☑ | Migration 58; T2 đếm theo môn; T14 `needed = planned − existing ≤ 0` → 0 yêu cầu |
| 8 | Giờ lưu/hiển thị đúng giờ Việt Nam | ☑ | T10 (07:30 VN ↔ 00:30Z), T12 (10:55 VN) |
| 9 | Quyền, module, `org_id` ở mọi endpoint mới | ☑ | T7/T8/T9; mọi truy vấn mới lọc `org_id` (rá soát `ScheduleDraftService`, `SchedulingRequirementBuilder`) |
| 10 | Bạn giải thích được thuật toán cho mentor (phụ lục A) | ☐ **Chưa kiểm** | Việc của bạn; phụ lục A kế hoạch đã có tóm tắt |

---

## 4. Test backend & build frontend

### Backend (`./mvnw -o -B test`, offline từng service) — đo lại 07/12

| Service | Kết quả | Ghi chú |
|---|---|---|
| IdentityService | **98/98 PASS**, BUILD SUCCESS | gồm `PasswordResetServiceTest` 9 |
| ScheduleService | **122/122 PASS**, BUILD SUCCESS | `AutoScheduleSolverTest` 20, `ScheduleServiceTest` 14, `ScheduleDraftServiceTest` 13, `ScheduleConfigServiceTest` 11, `ScheduleRulesTest` 11, `ScheduleServiceRoomTest` 9, `SchedulingRequirementBuilderTest` 8 |
| FacilityService | **11/11 PASS**, BUILD SUCCESS | theo `target/surefire-reports` hiện có |
| APIGateway | **3/3 PASS**, BUILD SUCCESS | `RouteContractTest` |
| PeopleService | **399/399 PASS**, BUILD SUCCESS | 3 lỗi thời gian/đếm quyền có sẵn đã sửa 05/12 (trước đó 389 test, 3 FAIL) |

Log: `docs/phase-1/e2e/results/test-<Service>.log`.

> Bảng này đã thay số cũ của mốc P10 (Identity 78, Schedule 102, People 389 + 3 FAIL). Ngày đo:
> Identity/People 07/12 theo `target/surefire-reports`; Schedule 07/12 sau khi sửa câu fallback +
> thêm test lớp đủ buổi.

### Frontend
- `vitest run --maxWorkers=2`: **82 file / 713 test PASS** (389,7s, EXIT 0 — đo 06/12; không đổi từ đó).
- `vite build`: **PASS** (dùng cho lần chạy Playwright 07/12 trên `dist` mới).
- Bộ **e2e Playwright** (mock API) của console quản trị + `/dao-tao`: **126/126** (07/12) — xem §11.

---

## 5. File thay đổi

### 5.1 Chỉ thuộc P10 (mới trong lần này)

| File | Nội dung |
|---|---|
| `docs/phase-1/e2e/run-services.sh` | Chạy 5 service native; **tắt Eureka 2 chiều**; trim secret; mảng `COMMON` chống word-split |
| `docs/phase-1/e2e/stop-services.sh` | Dừng theo PID |
| `docs/phase-1/e2e/seed-e2e.sql` | Dữ liệu mẫu idempotent, id cố định, tên ASCII |
| `docs/phase-1/e2e/e2e-schema-patch.sql` | Bù cấu trúc thiếu của migration 43–59 trên schema E2E (cột NULL/default, `CREATE TABLE IF NOT EXISTS`) |
| `docs/phase-1/e2e/run_scenarios.py` | Chạy T1–T14, lưu bằng chứng JSON |
| `backend/IdentityService/.../client/PeopleAuthorizationClient.java` | **Sửa lỗi khởi động HEAD**: thêm `@Autowired` cho constructor chính (class có 2 constructor) |
| `backend/ScheduleService/.../scheduling/AutoScheduleSolver.java` | **Sửa lỗi khởi động HEAD**: thêm `@Component` (ScheduleDraftService inject bean này) |

### 5.2 Toàn bộ thay đổi đang mang trên nhánh (P1–P10, chưa commit)

| Khu vực | Số file | Nội dung chính |
|---|---|---|
| `backend/IdentityService` | 2 | `PermissionCatalog`, `PeopleAuthorizationClient` |
| `backend/PeopleService` | 36 | Subject/Specialty/Curriculum/ClassSubject/Teacher (category, eligibility, sessions/stage, apply curriculum, history), internal lookup, H2 schema, tests |
| `backend/ScheduleService` | 47 | ScheduleConfig, Draft flow, `schedule/` rules, `scheduling/` solver, `session.subject_id`, room type/capacity, H2 schema, tests |
| `backend/APIGateway` | 1 | Routes mới |
| `backend/FacilityService` | 0 | — |
| `frontend` | 27 | Màn xếp lịch nháp, cấu hình ca/quy tắc/giờ rảnh, môn-học/chuyên môn, mock adapter, nhãn lỗi |
| `docs` | 7 | `docs/phase-1/migrations/53,55–59`, `auto-schedule-setup-readme.md`, thư mục `e2e/` |

---

## 6. API mới/đã đổi (của cả đợt xếp lịch)

> P10 **không thêm API nào**. Danh sách dưới đây là các endpoint của đợt P8–P9 đã được kiểm chứng end-to-end.

**ScheduleService**
- `POST   /departments/{departmentId}/schedules/drafts` — tạo nháp (201)
- `GET    /departments/{departmentId}/schedules/drafts?status=` — danh sách nháp
- `GET    /departments/{departmentId}/schedules/drafts/{draftId}?week=` — chi tiết theo tuần
- `PATCH  /departments/{departmentId}/schedules/drafts/{draftId}/items/{itemId}` — sửa tay 1 buổi
- `POST   /departments/{departmentId}/schedules/drafts/{draftId}/confirm` — xác nhận (200 / **409 + failed[]**)
- `DELETE /departments/{departmentId}/schedules/drafts/{draftId}` — huỷ nháp
- `GET/PUT /schedule-config/time-slots`
- `GET/PUT /schedule-config/classes/{classId}/slot-rules`
- `GET/PUT /schedule-config/teachers/{teacherId}/availability`
- `POST   /departments/{departmentId}/schedules/auto-generate` — **@Deprecated**, giữ tạm cho client cũ

Quyền: đọc `schedule.view`, ghi `schedule.create`; module `SCHEDULE_MANAGEMENT`; mọi truy vấn lọc `org_id`.

**PeopleService** (phục vụ xếp lịch): category môn, `specialty.category_id`, danh sách GV đủ điều kiện (batch), lớp-môn có `sessions_per_week`/`stage_no`/`room_requirement`, áp curriculum, internal lookup buổi học.

---

## 7. Endpoint cũ / TODO còn lại

**Endpoint cũ vẫn tồn tại:**
- `POST /departments/{departmentId}/schedules/auto-generate`: backend `@Deprecated`, FE `schedulesApi.autoGenerate` + `useAutoSchedule` cũng `@deprecated` và **không màn hình nào gọi**. Có thể xoá ở P11.
- CRUD tay `/schedules` (GET/POST/PUT/cancel/DELETE) + `/schedules/room-suggestions`: **còn dùng thật** trong `schedule-page.tsx`, `classes-page.tsx` — không phải legacy.

**TODO/FIXME** (7, đều ở PeopleService, ngoài phạm vi xếp lịch):
`ClassApprovalPolicy`, `ClassSubjectService` (chặn xoá môn còn buổi), `EffectivePermissionsService` (uỷ quyền phạm vi), `GeneralManagerService`, `ResignationService`, `TeacherOffboardingHook`, `TransferService` (huỷ yêu cầu quá hạn). Không có TODO/FIXME mới ở Schedule/FE.

---

## 8. Rủi ro

| # | Rủi ro | Mức | Ghi chú |
|---|---|---|---|
| R1 | **DB live lệch HEAD**: migration 43–59 chưa chạy; thiếu `position.system_code`, cột scheduling của `class_subject`, `specialty_subject`, `class_subject_history`, bảng outbox/inbox/session_impact… | **Cao** | HEAD không boot được trên DB live; E2E chỉ chạy được nhờ clone + patch. Phải chạy migration trước khi deploy |
| R2 | `SCHEDULE_MANAGEMENT` là module **core** (`is_core=1`) nên không thể tắt theo tổ chức | Trung bình | T7 phải tạm đổi catalog; nếu nghiệp vụ cần tắt được thì phải quyết định đổi cờ core/ngữ nghĩa |
| R3 | Dữ liệu `session` cũ lưu theo UTC trước commit `1330b0e` sẽ hiển thị lệch 7 giờ | Trung bình | Cần script quy đổi nếu live có dữ liệu lịch cũ (chưa kiểm tra được do giới hạn truy cập DB) |
| R4 | Lỗi dấu tiếng Việt (`?`) khi import bằng client mặc định | Trung bình | Seed cố ý dùng ASCII; khi nạp thật phải `--default-character-set=utf8mb4` |
| R5 | Quy tắc D1 (category + ngoại lệ `APPROVED`) và D8–D11 chưa được bạn xác nhận chính thức | Trung bình | Ảnh hưởng DoD #1; code đang chạy theo mặc định đã ghi |
| R6 | Solver là heuristic (không tối ưu tuyệt đối); CP-SAT chưa làm | Thấp | S10 (50 lớp) đạt ngân sách thời gian |
| R7 | FE mới kiểm bằng build + unit test, **chưa thao tác trên trình duyệt** trong P10 | Thấp | Theo lựa chọn của bạn |
| R8 | PeopleService có 3 test đỏ sẵn → CI People đỏ | Thấp | Ngoài phạm vi, cần ticket riêng |
| R9 | Tài liệu DoD `KE_HOACH_XEP_LICH_TU_DONG.md` chỉ có ở commit `1330b0e` (nhánh `feature/auto-schedule-timezone`), **không có trên nhánh hiện tại** | Thấp | Cẩn thận khi merge để không mất tài liệu |

---

## 9. Việc còn lại

1. Bạn xác nhận D8–D11 (và D1) → đóng DoD #1.
2. Quyết định chính sách module `SCHEDULE_MANAGEMENT` (R2).
3. Lập kế hoạch chạy migration 43–59 trên DB live trước khi deploy (R1, R3).
4. P11: xoá endpoint `auto-generate` + code FE chết sau khi chốt không còn client cũ.
5. Ticket riêng cho 3 test đỏ PeopleService.
6. (Tuỳ chọn) kiểm thử trình duyệt màn nháp; nâng solver lên CP-SAT.
7. **Commit** khi bạn cho phép.

---

## 10. Cách chạy lại

Dựng lại toàn bộ DB e2e bằng **một lệnh** (xoá 8 schema live + e2e, nạp DDL `01…05` + `db.sql` +
migration 53/55–59, clone 4 schema `mems_e2e_*`, bù bảng/cột còn thiếu, seed + fixture):

```bash
bash docs/phase-1/e2e/bootstrap-e2e.sh
```

Script tự dò client mysql (`MYSQL_BIN`, `PATH`, `D:/_tools/mysql-*`, `C:/tools/mysql*`) và đọc
`DB_USERNAME`/`DB_PASSWORD` từ `.env`. Kết thúc phải in đúng: 2 org, 9 account (8 `e2e_*` +
`e2e2_staff` của org2), 10 lớp, 95 HS, 12 `class_subject`, 7 phòng, 6 tiết, 5 buổi.

```bash
bash docs/phase-1/e2e/run-services.sh          # 5 service native 9080–9084, Eureka tắt
python docs/phase-1/e2e/run_scenarios.py       # T1–T14, exit code = số check fail
bash docs/phase-1/e2e/stop-services.sh
```

Kết quả **07/12 trên DB vừa dựng lại từ một lệnh: 35/35 check PASS** (`SCEN_EXIT=0`, không còn
ca đỏ). Trước đó ghi 33/35 là do fixture thiếu dữ liệu chứ không phải lỗi BE — xem
`docs/phase-1/e2e/TEST-DATA.md` §9.

### 10.1 E2E Playwright trên API thật (`e2e/real-api.e2e.ts`)

```bash
cd frontend
export NODE=/c/Users/night/AppData/Local/Temp/node-v22.20.0-win-x64/node.exe
VITE_API_TARGET=http://127.0.0.1:9080 $NODE node_modules/vite/bin/vite.js build
VITE_API_TARGET=http://127.0.0.1:9080 $NODE node_modules/vite/bin/vite.js preview \
  --host 127.0.0.1 --port 5173 --strictPort          # PHẢI là 5173, xem dưới
$NODE node_modules/@playwright/test/cli.js test --config playwright.real.config.ts
```

Cổng **5173 là bắt buộc**: gateway nhận `Origin: http://127.0.0.1:<port>` và CORS chỉ cho 5173,
nên preview ở 4173 trả 403 `Invalid CORS request` ngay ở bước đăng nhập (TC-REAL-01..03, 07 đỏ).
Kết quả 07/12: **7/7 PASS** (`7 passed (7.7s)`), trên cùng DB `mems_e2e_*` vừa dựng lại.
Chạy lại **11/12 trên DB trắng: 7/7 PASS** (`7 passed (9.2s)`) — `GET /api/classes` 200 / 10 lớp,
`GET /api/students` 200 / 95 học sinh; sau khi sửa fixture role `STAFF` cho `e2e_giao_vu` (xem §2).

---

## 11. Kiểm thử e2e Playwright (mock API) — 2026-12-06

Bộ **126 ca Playwright** trong `frontend/e2e/` (console quản trị Sprint 2 + khu vực Đào tạo Sprint 4).
Mọi request API bị chặn bằng `page.route` trong `helpers.ts` / `sprint4Helpers.ts`, chạy trên bản build
tĩnh (`vite preview` 127.0.0.1:4173) — đây là **kiểm thử tầng FE với mock**, KHÔNG phải integration
với BE/DB thật (khác hẳn §2: T1–T14 chạy BE + MySQL `mems_e2e_*`).

### 11.1 Kết quả

| Mốc | Pass | Fail |
|---|---|---|
| Đầu đợt 06/12 | 65 | 60 |
| Sau khi sửa helper JWT Sprint 4 | 84 | 41 |
| Sau khi sửa trùng text live-region + nhãn thẻ Tổng quan | 107 | 18 |
| Sau khi sửa locator "Xem"/ô chọn tổ chức/dialog | 116 | 9 |
| **Cuối đợt** | **125** | **0** |
| Sau rà soát lại (§11.5) | **126** | **0** |

Lần chạy cuối: `126 passed (1.0m)`, exit code 0. `tsc -b` và `eslint .` EXIT 0.
Đo lại **07/12** trên working tree đang có (gồm cả 7 spec vừa siết assertion, chưa commit):
**126 passed (58,4s), EXIT 0** — chạy bằng `dist` build mới + `vite preview` tay ở 127.0.0.1:4173
(`webServer` của config gốc không khởi động được trên máy này, xem §11.4).

### 11.2 Bốn nhóm nguyên nhân (60 ca đỏ)

| # | Nhóm | Số ca | Nguyên nhân gốc | Cách xử lý |
|---|---|---|---|---|
| 1 | Quyền vào `/dao-tao` | 19 | `sprint4Helpers.fakeSprint4Jwt` mặc định `roles: ['OWNER']`, mà `canAccessAcademicArea()` **cố ý** trả `false` cho OWNER/ORG_OWNER (chủ tổ chức chỉ làm việc trong `/to-chuc`) → `AcademicGuard` render 403 cho cả spec | Đổi seed mặc định sang `['STAFF']` (giáo vụ); quyền thao tác vẫn đủ qua claim `permissions`. **Không** đổi logic phân quyền |
| 2 | Trùng text trong live-region + nhãn a11y | 23 | Astryx render cùng một câu vào 2 chỗ: live-region (`role="status"`/`role="alert"`, chỉ cho trình đọc màn hình) và chỗ người dùng thấy (toast `region "Notifications"`, ô lỗi trường, heading EmptyState, ô bảng) → `getByText` khớp 2 phần tử (strict mode violation) hoặc `.first()` bắt nhầm bản ẩn | Thêm helper `toast(page, text)` scope vào `region "Notifications"`; EmptyState → `getByRole('heading')`; Tag/nhãn bảng → `getByRole('cell')`; ô lỗi trường → `getByText(câu, { exact: true }).first()`; Alert trong modal → `.filter({ hasText })`. Nhãn thẻ "Tổ chức chờ duyệt" trên Tổng quan bỏ đuôi lặp tên màn đích (`…: 2` thay vì `…: 2. Tổ chức chờ duyệt`) |
| 3 | Locator không còn khớp UI | 9 | Nút "Xem" trong bảng đã thành **link**; ô "Tổ chức" ở modal tạo tài khoản là trigger dạng **nút** (chỉ "Vai trò" là combobox); hộp thoại cảnh báo rời trang là `alertdialog` chứ không phải `dialog`; `StatusScreen` đổi mã HTTP thành nhãn tiếng Việt (`403` → "Truy cập bị hạn chế") và nút thoát là "Về trang chủ" | Sửa locator theo đúng role/nhãn hiện tại; ca 403/404 còn **thêm** assert điều hướng sau khi bấm (không nới assertion) |
| 4 | Spec bám chính sách/format cũ | 9 | Chính sách mật khẩu 8 → **12 ký tự** (`passwordPolicy.ts`, `AccountResetPasswordModal`), mật khẩu mẫu 10 ký tự nên form chặn trước khi gọi API; phân trang không còn dòng "Tổng N tổ chức"; skip-link dùng `position: fixed` + `translateY(-200%)`; `PageLoading` không thể đếm bằng `getByRole('status')` vì mỗi nút Astryx cũng render một `status` con; ca lỗi nhật ký cần BE trả 500 chứ không phải 404 "chờ backend" | Cập nhật số/format theo code hiện tại; ca phân trang kiểm bằng số trang + số dòng + trạng thái disabled của prev/next; ca skip-link kiểm bằng `boundingBox().y` trước/sau focus |

### 11.3 Phạm vi thay đổi

Chỉ `frontend/e2e/*.ts` (7 spec/helper) + **một dòng** `aria-label` trong
`frontend/src/pages/OverviewPage/OverviewPage.tsx`. Không sửa logic nghiệp vụ, phân quyền, API hay backend.
5 commit (chưa push): `a9e0aba`, `6b77b53`, `bb6b0fd`, `75dbec2`, `45dbb40`.

### 11.4 Cách chạy lại

```bash
cd frontend
# build + preview (máy này không có npm trong PATH)
NODE=/c/Users/night/AppData/Local/Temp/node-v22.20.0-win-x64/node.exe
$NODE node_modules/vite/bin/vite.js build
$NODE node_modules/vite/bin/vite.js preview --host 127.0.0.1 --port 4173

# cửa sổ khác: bỏ `webServer` để không build lại
# playwright.noserver.config.ts = { ...base, webServer: undefined }
$NODE node_modules/@playwright/test/cli.js test --config playwright.noserver.config.ts
```

Không cần MySQL/BE: toàn bộ API đều mock.

### 11.5 Rà soát lại các sửa đổi trên (cùng ngày)

Đọc lại toàn bộ diff e2e bằng con mắt mới, ba loại vấn đề và cách xử lý:

| Vấn đề | Chỗ đã sửa |
|---|---|
| **Assertion bị yếu đi** do dùng `.first()` sau khi scope | Lỗi tại ô nhập giờ đòi thêm `aria-invalid="true"` trên chính ô (TC-ALL-04, TC-ACC-09, TC-ACC-12, TC-PWD-02, TC-PWD-06, TC-ORG-27/28, CL-17) — trước đó chỉ cần *có* câu chữ ở đâu đó trong DOM, nên nếu FE chỉ còn bản trong live-region thì test vẫn xanh dù người nhìn màn hình không thấy lỗi |
| **Khớp mềm / đếm thiếu** | Link thẻ Tổng quan dùng `exact: true` (khớp mềm vẫn xanh nếu ai đó nối thêm chữ vào nhãn); tag danh mục + trạng thái tổ chức/tài khoản đổi từ `.first()` sang `toHaveCount` đúng số dòng (4 lõi / 2 mở rộng, 4 trạng thái tổ chức, 3 tổ chức chờ duyệt) — phát hiện luôn lỗi khớp lẫn nút "Vô hiệu hoá tổ chức …" trong ô Hành động nếu không có `exact` |
| **Seed che lỗ hổng phủ** | Helper JWT mặc định `STAFF` khiến không ca nào kiểm luật "OWNER bị chặn khỏi `/dao-tao`" → thêm **CL-06b** (OWNER + đủ quyền vẫn 403, không gọi `/api/classes`, nút về `/to-chuc`), để nếu ai bỏ nhánh `isOwnerRole` trong `canAccessAcademicArea` thì test đỏ |
| **Rườm** | Bỏ assert CSS `position: fixed` của skip link (đã kiểm bằng toạ độ thật), gộp khung chờ về `role="status"` mang chữ "Đang tải…" thay vì chỉ đòi chữ, bỏ `filter({ visible: true })` khó hiểu ở khối module |

Lần chạy sau rà soát: **126 passed (1.0m), EXIT 0**. Ba ca đỏ tạm thời khi siết chặt đều do assert mới đúng chỗ chứ không phải lỗi app: `getByRole('cell')` khớp mềm cần `exact`, nhãn trạng thái tài khoản đã tắt là "Vô hiệu hoá" (không phải "Đã vô hiệu hoá"), và lỗi 409 khi tạo tài khoản là lỗi FORM nên không có `aria-invalid` trên ô Email.

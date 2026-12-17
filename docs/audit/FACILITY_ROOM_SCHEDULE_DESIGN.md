# Thiết kế: Quản lý phòng học cấp org + nối ScheduleService

- Ngày: 2026-12-04
- Nhánh chuẩn: `main` @ `60c8997`
- Nhánh tham chiếu hạ tầng: `test/all-in-one` @ `bb67ab2` (không phải chuẩn)
- Tài liệu khảo sát nền: `docs/audit/FACILITY_ROOM_SCHEDULE_GAP_SURVEY.md`
- Tính chất: **chỉ đề xuất thiết kế**. Không sửa code, không đổi env/CORS, không sửa migration 01–15.

> Nhãn dùng trong tài liệu:
> - **[CÓ]** = đã có trong code `main`, kèm dẫn chứng.
> - **[ĐỀ XUẤT]** = thiết kế mới, chưa tồn tại.
> - **[CẦN QUYẾT ĐỊNH]** = cần người dùng chốt trước khi triển khai.

---

## 0. Mục tiêu và kiến trúc tóm tắt

**Mục tiêu:** Phòng học là tài nguyên cấp `org_id`; trạng thái chỉ ACTIVE/INACTIVE; loại phòng do org tự quản lý; thiết bị demo; ngừng dùng phòng phát event outbox sang Schedule; Schedule đánh dấu buổi cần xếp lại bằng `session_impact` (`source_type = ROOM_DEACTIVATED`).

**Kiến trúc:**

1. Facility sở hữu dữ liệu phòng/loại phòng/thiết bị và outbox event.
2. Schedule đọc trạng thái phòng qua `/internal/rooms` khi xếp buổi; nhận event bất đồng bộ qua `/internal/events`.
3. Hai service xác thực nội bộ bằng `X-Internal-Api-Key`; Schedule chống xử lý trùng bằng inbox; Facility gửi at-least-once bằng outbox + retry.
4. Phân quyền public theo `FACILITY_VIEW` / `FACILITY_MANAGE`, module `ROOM_MANAGEMENT`, luôn lọc `org_id` từ JWT.

**Phát hiện nền tảng ảnh hưởng toàn bộ kế hoạch:**

| Điểm | Bằng chứng trên `main` | Hệ quả |
|---|---|---|
| Chưa có outbox/inbox/impact | `git grep outbox_event\|inbox_event\|session_impact` trên `main` → rỗng | Phải tạo 3 bảng mới |
| People chưa có API nội bộ lớp | People chỉ có `GET /classes/{id}` công khai (`backend/PeopleService/src/main/java/com/mems/controller/SchoolClassController.java:49`) và `/internal/users/**`; không có `/internal/classes` | Schedule muốn validate lớp phải thêm API People hoặc đổi phạm vi |
| Identity chỉ có modules active | `GET /internal/orgs/{orgId}/modules` (`backend/IdentityService/src/main/java/com/mems/controller/InternalOrganizationController.java:21`), **không có** `/modules/status` | Guard phải đơn giản hoá, không port nguyên `OrganizationModuleGuard` |
| Compose chưa cấp key/URL cho Facility/Schedule | `docker-compose.yml` dòng 74–114 chỉ có DB/JWT/Eureka/CORS | Cần ops bổ sung `INTERNAL_API_KEY`, `*_SERVICE_URL`; không tự sửa env |
| Gateway không route 8083/8084 | `backend/APIGateway/src/main/resources/application.yml` chỉ có Identity/People | FE gọi thẳng port như hiện tại |

---

## 1. Migration mới (đánh số từ 16)

Quy ước:

- Số thứ tự toàn cục; mỗi file chỉ chạy trên DB tương ứng.
- Viết idempotent theo mẫu procedure của `08_facility_department_access.sql`.
- `main` đang dừng ở `15_sprint4_sample.sql`.
- Không sửa 01–15.

### M16 — `16_facility_room_types.sql` (mems_facility_db) [ĐỀ XUẤT]

| Bước | Nội dung |
|---|---|
| 1 | Tạo `room_types`: `id CHAR(36) PK`, `org_id`, `code VARCHAR(50)`, `name VARCHAR(100)`, `is_active BOOLEAN DEFAULT TRUE`, `created_at`, `updated_at`; `UNIQUE(org_id, code)`; `UNIQUE(id, org_id)` để làm FK ghép |
| 2 | Seed cho **mọi org đang có phòng**: lấy `SELECT DISTINCT org_id FROM classroom`, chèn `classroom` (Phòng học thường) và `computer_room` (Phòng máy), bỏ qua trùng |
| 3 | `ALTER classroom ADD room_type_id CHAR(36) NULL` + index + FK ghép `(room_type_id, org_id) → room_types(id, org_id)` |
| 4 | Backfill: ghép `room_types.code = classroom.room_type`; giá trị lạ/NULL → `classroom` |
| 5 | **Không** drop cột `room_type` ở bước này (hai pha, xem M18) |

Xử lý dữ liệu cũ: mỗi org có sẵn 2 loại; org tạo thêm loại mới sau này qua API. Phòng cũ giữ nguyên loại tương ứng.

### M17 — `17_facility_status_equipment_outbox.sql` (mems_facility_db) [ĐỀ XUẤT]

| Bước | Nội dung |
|---|---|
| 1 | Mở rộng enum tạm: `status ENUM('active','maintenance','closed','ACTIVE','INACTIVE')` |
| 2 | Map trạng thái: `active → ACTIVE`; `maintenance`, `closed → INACTIVE` |
| 3 | Phòng đã xoá mềm: `deleted_at IS NOT NULL → INACTIVE`; việc có `deleted_at = NULL` hay giữ là **[CẦN QUYẾT ĐỊNH]** (Q3) |
| 4 | Thu hẹp enum: `status ENUM('ACTIVE','INACTIVE') NOT NULL DEFAULT 'ACTIVE'` |
| 5 | Thêm `classroom.version BIGINT NOT NULL DEFAULT 0` để xếp thứ tự event (nếu không dùng, bỏ bước này — Q9) |
| 6 | Tạo `room_equipment`: `id`, `org_id`, `room_id`, `name VARCHAR(200)`, `quantity INT CHECK >= 0`, **`equip_condition VARCHAR(20)`** (không đặt tên `condition` vì là từ khoá MySQL), `created_at`, `updated_at`; FK ghép `(room_id, org_id) → classroom(id, org_id) ON DELETE RESTRICT`; index `(room_id)` |
| 7 | Tạo `outbox_event`: `id BIGINT AUTO_INCREMENT`, `event_id` unique, `aggregate_type/aggregate_id/aggregate_version`, `event_type`, `event_version`, `organization_id`, `correlation_id`, `payload LONGTEXT`, `status`, `attempts`, `next_attempt_at`, `locked_until`, `last_error`, `replayed_at`, `replayed_by`, `created_at`, `published_at` |

Bảng cũ `equipment`, `incident_report`, `equipment_status_log`, `computer_room` **không xoá, không dùng tuần này**.

### M18 — `18_facility_drop_legacy_room_type.sql` [ĐỀ XUẤT, chạy sau khi verify]

- Chỉ drop `classroom.room_type` sau khi code đọc `room_type_id` ổn định ≥ 1 sprint. Tuần này **không chạy**.
- `classroom.department_id`: **không DDL**. Giữ cột như metadata lịch sử; code ngừng lọc/không dùng để phân quyền. Drop/rename để sau, có backup (Q8).

### M19 — `19_schedule_event_infra.sql` (mems_schedule_db) [ĐỀ XUẤT]

| Bước | Nội dung |
|---|---|
| 1 | Tạo `inbox_event`, `consumer_aggregate_state`, `session_impact` (port DDL từ `schedule-test-schema.sql` và `db.sql` của nhánh test) |
| 2 | Bổ sung cột hiển thị cho `session`: `teacher_name`, `room_code`, `subject_name`, `subject_id` (các query port từ nhánh test đang select các cột này; `department_id` đã có từ `09_schedule_department_access.sql`) |
| 3 | Index: `session_impact(org_id, source_type, source_id, status)`, `session_impact(session_id)`; PK ghép cho `inbox_event`, `consumer_aggregate_state` |
| 4 | **Không** đổi `session.status` (vẫn `scheduled/cancelled/completed`) và **không** thêm `NEEDS_RESCHEDULE` — dùng `session_impact` đúng quyết định |

Thứ tự chạy: M16 → M17 → (deploy code) → M18 sau; M19 độc lập, chạy trước hoặc song song M16.

---

## 2. API

### 2.1 Facility public (JWT; `org_id` từ JWT; module `ROOM_MANAGEMENT`)

| Method + path [ĐỀ XUẤT] | Quyền | Ghi chú |
|---|---|---|
| `GET /rooms?status=&q=&page=&size=` | FACILITY_VIEW | Org-wide, không lọc department; mặc định trả cả 2 trạng thái hoặc chỉ ACTIVE? (Q2) |
| `GET /rooms/{roomId}` | FACILITY_VIEW | 404 nếu khác org |
| `POST /rooms` | FACILITY_MANAGE | `code,name,building,floor,capacity,roomTypeId`; `capacity>0`; `roomTypeId` phải ACTIVE và cùng org |
| `PUT /rooms/{roomId}` | FACILITY_MANAGE | Không đổi trạng thái ở đây |
| `PATCH /rooms/{roomId}/status` | FACILITY_MANAGE | Body `{status: ACTIVE\|INACTIVE}`; **thay thế DELETE**; chuyển INACTIVE phát event |
| `GET /room-types?includeInactive=` | FACILITY_VIEW | |
| `POST /room-types` | FACILITY_MANAGE | code unique/org; code lowercase |
| `PUT /room-types/{id}` | FACILITY_MANAGE | Đổi name (và code nếu chưa dùng?) |
| `PATCH /room-types/{id}/status` | FACILITY_MANAGE | Ẩn/hiện, **không xoá** |
| `GET /rooms/{roomId}/equipment` | FACILITY_VIEW | |
| `POST /rooms/{roomId}/equipment` | FACILITY_MANAGE | `name, quantity, condition` |
| `PUT /rooms/{roomId}/equipment/{id}` | FACILITY_MANAGE | |
| `DELETE /rooms/{roomId}/equipment/{id}` | FACILITY_MANAGE | Thiết bị demo được xoá; **phòng thì không** |

Endpoint cũ `GET /departments/{departmentId}/facilities` **[CÓ]** (`backend/FacilityService/src/main/java/com/mems/controller/DepartmentFacilityController.java` dòng 10, 15): xem Q1 (giữ deprecated hay bỏ).

Quy ước lỗi mới thêm vào `ErrorCode` (đang dừng ở `CONFLICT 4007`): `ROOM_NOT_FOUND`, `ROOM_INACTIVE`, `ROOM_TYPE_NOT_FOUND`, `ROOM_TYPE_INACTIVE`, `ROOM_CODE_DUPLICATE` (hoặc map `CONFLICT`), `EQUIPMENT_NOT_FOUND`, `CAPACITY_INVALID`. Dải mã 4101+ như nhánh test.

### 2.2 Facility internal (header `X-Internal-Api-Key`)

| Method + path [ĐỀ XUẤT] | Trả về |
|---|---|
| `GET /internal/rooms?orgId=&status=` | Danh sách `id, code, name, capacity, status, roomTypeId, roomTypeCode, brokenEquipmentCount?`; mặc định `status=ACTIVE` |
| `GET /internal/rooms/{roomId}?orgId=` | Một phòng; 404 nếu khác org |

Giữ đúng mẫu `InternalRoomController` của nhánh test (path `/internal/rooms`), nhưng đổi DTO.

### 2.3 Schedule thay đổi

**[CÓ]** trên `main`: chỉ có `GET /departments/{departmentId}/schedules`; `room_id` chỉ để hiển thị.

| Hạng mục | Thay đổi [ĐỀ XUẤT] |
|---|---|
| Buổi học | `POST /departments/{d}/schedules`, `PUT /{sessionId}`, `POST /{sessionId}/cancel`, `DELETE /{sessionId}` — port từ nhánh test; `SCHEDULE_CREATE` cho ghi, `SCHEDULE_VIEW` cho đọc; module `SCHEDULE_MANAGEMENT` |
| Validate phòng | Gọi `GET /internal/rooms/{id}?orgId=`: phải tồn tại, `status=ACTIVE`, `capacity >= studentCount`. **Không** chặn vì thiết bị hỏng (Q6) |
| Trùng lịch | Giữ `schedule_resource_lock` + overlap đã có trong `03_schedule_db.sql`; port logic `assertNoConflicts` từ nhánh test |
| Gợi ý phòng | `GET /departments/{d}/schedules/room-suggestions?classId=&startTime=&endTime=`: **toàn bộ phòng ACTIVE của org**, lọc sức chứa, loại phòng đang bị chiếm; đây là đường để phòng ban khác xem phòng. Quyền `SCHEDULE_VIEW` |
| Ảnh hưởng | `GET /departments/{d}/schedules/impacts?sourceType=ROOM_DEACTIVATED&status=OPEN`; trả `session_impact` + thông tin buổi |
| Nội bộ | `POST /internal/events` + `InternalApiFilter`, body `EventEnvelope` |
| `/schedules/me` | Có ở nhánh test, không bắt buộc tuần này |

---

## 3. Luồng ngừng dùng phòng

### 3.1 Luồng chuẩn

1. CSVC gọi `PATCH /rooms/{id}/status` `{INACTIVE}` với FACILITY_MANAGE + module active.
2. Facility mở transaction:
   - `SELECT ... FOR UPDATE` phòng theo `(id, org_id)`.
   - Nếu đã INACTIVE → **idempotent**: trả 200, không phát event.
   - Nếu ACTIVE → cập nhật `status='INACTIVE'`, `version=version+1`, `updated_at`.
   - Ghi `outbox_event`: `event_type=RoomDeactivated`, `aggregate_type=CLASSROOM`, `aggregate_id=roomId`, `aggregate_version=version mới`, `event_version=1`, `organization_id`, `occurred_at`, payload `{roomId, roomCode, deactivatedBy}`.
   - Commit (phòng + event cùng transaction).
3. `OutboxPublisher` (port) poll ≤ 5s, claim event, POST `/internal/events` kèm `X-Internal-Api-Key`.
4. Schedule:
   - `InternalApiFilter` kiểm key.
   - `ScheduleEventConsumer`: `inbox.start(eventId, 'SCHEDULE_ROOM_SYNC_V1')`.
     - `ALREADY_PROCESSED` → 200 (chống trùng).
     - `BUSY` → 409 (publisher retry).
     - `FAILED` → cho xử lý lại.
   - `ScheduleEventApplier`: kiểm stale bằng `consumer_aggregate_state` (ưu tiên `aggregate_version`; nếu null thì `occurred_at`).
   - Tính mốc: `occurred_at` đổi sang `Asia/Ho_Chi_Minh`, lấy **00:00 hôm đó** → Instant `from`.
   - Chọn `session` có `room_id`, `status='scheduled'`, `deleted_at IS NULL`, class chưa xoá, `start_time >= from`.
   - Chèn `session_impact` mỗi buổi: `source_type='ROOM_DEACTIVATED'`, `source_id=roomId`, `event_id`, `status='OPEN'`, `details` JSON. Unique `(session_id, source_type, event_id)` chống trùng.
   - Cập nhật consumer state + inbox PROCESSED trong cùng transaction.
5. UI hiển thị danh sách impacts. Người dùng `PUT /sessions/{id}` với `roomId` mới:
   - Validate phòng mới ACTIVE + sức chứa + không trùng.
   - Cập nhật session.
   - **Đóng** các impact OPEN `ROOM_DEACTIVATED` của session đó (`RESOLVED`, `resolved_at`) — [ĐỀ XUẤT] (Q10).
6. Buổi đã qua (`start_time < from`) không bị chạm.

### 3.2 Trường hợp lỗi / biên

| Tình huống | Hành vi |
|---|---|
| Facility commit xong, gửi event lỗi mạng/5xx | Outbox `PENDING`, retry backoff; quá `max-attempts` → `FAILED`, replay qua `/outbox/**` (port `OutboxAdminController`) |
| Schedule trả 4xx (payload sai) | Publisher đánh `FAILED` (không retry vô hạn) |
| Event gửi trùng | Inbox `ALREADY_PROCESSED`; unique key chặn impact lặp |
| Hai instance Schedule xử lý cùng lúc | Inbox trả `BUSY` → 409 → publisher retry |
| Event đến trễ/sai thứ tự | `consumer_aggregate_state` so `aggregate_version`/`occurred_at`, bỏ event cũ |
| INACTIVE hai lần | Facility idempotent, không phát event lần 2 |
| Phòng bật lại ACTIVE | [CẦN QUYẾT ĐỊNH] phát `RoomReactivated` cùng pipeline; Schedule đóng impact OPEN còn trỏ đúng phòng. Nếu không phát, impact sẽ treo dù phòng đã dùng được |
| Bật lại rồi tắt lại | Nếu đã đóng impact khi bật lại → event tắt mới tạo impact mới (đúng). Nếu chưa kịp đóng → cần guard "đã có impact OPEN cho session+source_type thì bỏ qua" (Q5) |
| Xếp buổi mới đúng lúc phòng đang bị tắt | Validate đọc ACTIVE rồi insert; nếu phòng tắt ngay sau đó, event sẽ đánh dấu buổi vừa xếp (eventual consistency). Chấp nhận |
| Identity down (module guard) | Guard fail-closed → 503; cần chốt có muốn fallback không (Q12) |
| Buổi trong hôm nay đã kết thúc trước giờ tắt | Theo mốc 00:00 sẽ bị đánh dấu; cần chốt "đã qua" tính theo giờ hay theo ngày (Q4) |

---

## 4. Kế hoạch nhiệm vụ (thứ tự phụ thuộc)

Mỗi nhiệm vụ đủ nhỏ để review độc lập. Chỉ ghi file **đã có**; file mới ghi rõ [mới].

### Nhóm A — hạ tầng chung

**T1. Port internal key + module guard (Facility & Schedule)**
- Mục tiêu: `/internal/**` được bảo vệ bằng `X-Internal-Api-Key`; guard đọc module active từ Identity.
- File: copy `InternalApiFilter` từ nhánh test vào `backend/FacilityService/src/main/java/com/mems/security/` và `backend/ScheduleService/src/main/java/com/mems/security/` [mới]; sửa `SecurityConfig.java` hai service; tạo `OrganizationModuleGuard` [mới] dùng **chỉ** `GET /internal/orgs/{orgId}/modules` (không dùng `/modules/status`).
- Hoàn thành: request `/internal/**` thiếu/sai key → 401; key đúng đi qua; guard gọi Identity đúng endpoint.
- Test: MockMvc filter test hai service; guard test với Identity giả lập (`MockRestServiceServer`) cho org có/không module.

**T2. (Phụ thuộc) API nội bộ đọc lớp từ People** [CẦN QUYẾT ĐỊNH]
- Mục tiêu: Schedule lấy được `id, classCode, name, status, closeState, startDate, endDate, studentCount, teacherId, version` theo org.
- File: `SchoolClassController.java` đã có `GET /classes/{id}` (dòng 49) trả `SchoolClassResponse` đủ trường; đề xuất thêm controller nội bộ mỏng tái dùng service hiện có [mới], hoặc cho Schedule gọi công khai bằng token relay (không theo mẫu hiện tại).
- Hoàn thành: `GET /internal/classes/{id}?orgId=` trả đúng org, 404 nếu khác org; key bảo vệ.
- Test: contract test + org mismatch.
- Nếu **không đụng People tuần này** → cắt T13 (CRUD buổi) khỏi phạm vi, chỉ làm phòng + event + gợi ý phòng thuần túy.

### Nhóm B — Facility

**T3. Migration M16**
- File: `16_facility_room_types.sql` [mới].
- Hoàn thành: chạy 2 lần không lỗi; mỗi org có 2 loại; mọi phòng có `room_type_id`.
- Test: chạy trên DB sạch và DB có phòng cũ; đếm `room_type_id IS NULL = 0`.

**T4. API loại phòng**
- File: `FacilityService.java` (hiện rỗng) [sửa]; controller loại phòng [mới]; DTO [mới]; `ErrorCode` [sửa]; `SecurityConfig` mở path [sửa].
- Hoàn thành: CRUD không xoá; ẩn loại đang dùng vẫn được nhưng không gán cho phòng mới; code trùng trong org → 409; khác org → 404.
- Test: service test với DB test; API test quyền VIEW/MANAGE.

**T5. Migration M17**
- File: `17_facility_status_equipment_outbox.sql` [mới].
- Hoàn thành: status chỉ còn ACTIVE/INACTIVE; dữ liệu map đúng; bảng equipment/outbox tồn tại.
- Test: seed 3 phòng `active/maintenance/closed` + 1 xoá mềm → kiểm tra map; chạy lại idempotent.

**T6. CRUD phòng + chuyển trạng thái (không xoá)**
- File: `FacilityService.java` [sửa], controller phòng [mới], `RoomRequest/RoomResponse` [mới], `ErrorCode` [sửa].
- Hoàn thành: tạo/sửa với `roomTypeId`; trùng code/org → 409; `capacity<=0` → 400; `PATCH status` idempotent; **không có** endpoint DELETE phòng.
- Test: API test; test chuyển ACTIVE→INACTIVE→INACTIVE (không phát 2 event).

**T7. Thiết bị demo**
- File: service + controller + DTO [mới]; `ErrorCode` [sửa].
- Hoàn thành: CRUD theo phòng; `quantity>=0`; `condition ∈ GOOD/BROKEN/MAINTENANCE`; org filter.
- Test: API test + cross-org 404.

**T8. API nội bộ phòng**
- File: `InternalRoomController.java` [port, sửa DTO], `InternalRoomResponse` [mới].
- Hoàn thành: trả ACTIVE mặc định; 404 khác org; không lộ dữ liệu org khác.
- Test: filter key + org mismatch.

**T9. Outbox + event RoomDeactivated**
- File: port `outbox/OutboxEventRepository.java`, `OutboxEventRow.java`, `OutboxPublisher.java`, `EventRelayClient.java`, `OutboxAdminController.java` [mới]; mở rộng `OutboxEventTypes` [mới]; nối vào service T6.
- Hoàn thành: chuyển INACTIVE tạo đúng 1 event trong cùng transaction; publisher gửi/retry/FAILED/replay; test không gửi khi idempotent.
- Test: integration test outbox (relay giả lập: 500 → retry; 200 → PUBLISHED); test transaction rollback không để lại event.

### Nhóm C — Schedule

**T10. Migration M19**
- File: `19_schedule_event_infra.sql` [mới].
- Hoàn thành: 3 bảng + cột hiển thị; index đủ; chạy lại idempotent.
- Test: schema test chạy trên DB test.

**T11. Nhận event + impact**
- File: `InternalEventController` [mới], `EventEnvelope` [mới], `InboxRepository`, `ConsumerStateRepository`, `SessionImpactRepository`, `SessionImpactService`, `ScheduleEventConsumer`, `ScheduleEventApplier` [mới, port có sửa]; `ErrorCode` [sửa].
- Hoàn thành: `RoomDeactivated` tạo impact cho buổi `scheduled` từ 00:00 hôm nay (Asia/Ho_Chi_Minh); buổi quá khứ không đổi; trùng event không tạo lặp; event cũ bị bỏ.
- Test: unit cho applier (4 case: quá khứ, hôm nay, trùng, stale) + integration inbox.

**T12. FacilityClient + validate phòng**
- File: `client/FacilityClient.java`, `client/RoomInfo.java` [mới, port có sửa trường]; `ScheduleService.java` (hiện rỗng) [sửa].
- Hoàn thành: phòng không tồn tại/khác org → lỗi; INACTIVE → `ROOM_NOT_AVAILABLE`; thiếu sức chứa → lỗi; Facility down → 503 có mã riêng.
- Test: mock server cho 3 trạng thái.

**T13. CRUD buổi + trùng lịch + gợi ý phòng** (phụ thuộc T2)
- File: `DepartmentScheduleController.java` [sửa], `ScheduleService.java` [sửa], DTO `ScheduleRequest/ScheduleResponse/RoomSuggestionResponse` [mới], `schedule/ScheduleRules.java` [mới cho business zone].
- Hoàn thành: tạo/sửa/huỷ/xoá mềm; chặn trùng giáo viên/phòng/lớp; suggestions trả **toàn bộ phòng ACTIVE của org**, lọc sức chứa/đang bận; không cần quyền Facility.
- Test: integration test 2 phòng ban dùng chung 1 phòng; test phòng INACTIVE không xuất hiện.

**T14. Danh sách impact + đóng khi xếp lại**
- File: `SessionImpactRepository` [sửa], controller [sửa].
- Hoàn thành: `GET impacts` lọc `ROOM_DEACTIVATED`; khi đổi phòng thành công, impact OPEN của buổi → RESOLVED.
- Test: flow deactivate → move → impact RESOLVED; move sang phòng INACTIVE bị chặn.

**T15. E2E xác nhận**
- Kịch bản: tạo phòng/loại/thiết bị → xếp buổi tương lai + buổi quá khứ → tắt phòng → kiểm tra đúng 1 impact cho buổi tương lai → bật lại (nếu có event) → xếp lại → impact đóng.
- Bằng chứng: log outbox PUBLISHED, inbox PROCESSED, query `session_impact`, response API.

---

## 5. Danh sách port từ `test/all-in-one`

| Lớp/file trên nhánh test | Xử lý | Lý do |
|---|---|---|
| `outbox/OutboxEventRepository, OutboxEventRow, OutboxPublisher, OutboxAdminController` | **Lấy nguyên** | Generic, không phụ thuộc nghiệp vụ phòng |
| `outbox/EventRelayClient` | **Lấy**, giữ `/internal/events` | Đúng mẫu key |
| `outbox/OutboxEventTypes` | **Lấy + thêm** `ROOM_DEACTIVATED`, `ROOM_REACTIVATED` | Hiện chỉ có incident |
| `security/InternalApiFilter` (cả 2 service) | **Lấy nguyên** | Giống People/Identity |
| `security/OrganizationModuleGuard` | **Viết lại một phần** | Bỏ `/modules/status` (Identity main không có) |
| `exception/GlobalExceptionHandler` | **Lấy**, thêm mã lỗi | |
| `inbox/InboxRepository, ConsumerStateRepository` | **Lấy nguyên** | Idempotency/stale đúng |
| `inbox/SessionImpactRepository` | **Lấy + thêm** method `ROOM_DEACTIVATED` và đóng theo session | Hiện chỉ incident/class |
| `service/SessionImpactService`, `dto/SessionImpactResponse` | **Lấy** | |
| `controller/InternalEventController`, `dto/EventEnvelope` | **Lấy** | |
| `service/ScheduleEventConsumer` | **Lấy**, đổi `CONSUMER` | |
| `service/ScheduleEventApplier` | **Viết lại**: bỏ case teacher/class, thêm room | People main chưa phát event |
| `client/FacilityClient` | **Lấy**, sửa trường `RoomInfo` | Status/loại phòng đổi |
| `client/RoomInfo` | **Viết lại** | Bỏ department/roomType string, thêm roomTypeId |
| `client/PeopleClient`, `client/ClassInfo` | **Lấy một phần** | Chỉ cần classInfo; phụ thuộc T2 |
| `service/ScheduleService` | **Lấy lõi** (conflict/lock/CRUD), **viết lại** validate phòng | Bỏ subject/roomRequirement |
| `controller/DepartmentScheduleController` | **Lấy**, sửa quyền | Bỏ `permissionScopes`, dùng `SCHEDULE_*` main |
| `dto/ScheduleRequest/Response/RoomSuggestionResponse` | **Lấy**, sửa trường | |
| `schedule/ScheduleRules` | **Lấy** hằng `BUSINESS_ZONE` | Timezone |
| `service/FacilityService` | **Viết lại** | Department-scoped, asset/incident, hardcode type/status |
| `controller/DepartmentFacilityController` | **Viết lại** | Quyền/scoping khác |
| `dto/RoomRequest/RoomResponse/InternalRoomResponse` | **Viết lại** | `roomTypeId`, status hoa |
| `dto/EquipmentRequest/Response` | **Viết lại** | name/quantity/condition |
| `security/Actor` | **Giữ bản main, bổ sung** `hasPermission` | Không copy `permissionScopes` |
| `exception/ErrorCode` | **Giữ bản main, mở rộng** | |
| `scheduling/**` (solver), `ScheduleDraft*`, `AutoSchedule*`, `ScheduleConfig*`, `TeacherAvailability`, `ClassSlotRule`, `TimeSlot`, `Subject*` | **Không lấy tuần này** | Ngoài phạm vi; auto-schedule để đợt sau |
| `equipment/incident` asset-level, `deleteRoom`, `listRooms(department)` | **Không lấy** | Trái quyết định |

---

## 6. Rủi ro và câu hỏi còn lại

### 6.1 Rủi ro

| # | Rủi ro | Giảm thiểu |
|---|---|---|
| R1 | People không có API nội bộ lớp → Schedule không tạo được buổi | Chốt Q1; nếu không làm People, cắt T13 |
| R2 | Identity không có `/modules/status` → guard port nguyên sẽ 404 | Dùng endpoint active hiện có (T1) |
| R3 | Compose thiếu `INTERNAL_API_KEY`, `FACILITY_SERVICE_URL`, `PEOPLE_SERVICE_URL` cho 2 service | Cần ops bổ sung; không tự sửa env. Trong lúc chờ, key rỗng → fail-closed 401 |
| R4 | Đổi enum status và map dữ liệu có thể mất ngữ nghĩa `maintenance` | Backup trước; map `maintenance→INACTIVE` và ghi log; chốt Q3 |
| R5 | Event không có version nếu bỏ cột `version` | Thêm `classroom.version` (M17 bước 5) hoặc chấp nhận so `occurred_at` |
| R6 | Impact lặp khi tắt–bật–tắt nhanh | Guard "đã có OPEN cùng session+source_type thì bỏ qua" |
| R7 | Buổi trong hôm nay đã kết thúc vẫn bị đánh dấu | Chốt Q4 (mốc ngày vs mốc thời điểm) |
| R8 | Break API FE: status hoa, path `/rooms`, `roomTypeId` | Ghi rõ trong tài liệu handoff; giữ endpoint cũ deprecated nếu cần |
| R9 | `condition` là từ khoá MySQL | Dùng cột `equip_condition`, API vẫn `condition` |
| R10 | `ddl-auto=update` + JdbcTemplate | Không có entity nên Hibernate không tạo bảng; vẫn nên đặt `validate` ở môi trường test để tránh lệch |
| R11 | Sức chứa lớp thay đổi sau khi xếp | Chỉ validate lúc tạo/sửa buổi; không tự đánh dấu lại (ngoài phạm vi) |
| R12 | Unique code không phân biệt hoa/thường (`utf8mb4_unicode_ci`) | Chuẩn hoá lowercase ở API và ghi tài liệu |
| R13 | Guard fail-closed khi Identity down | Chốt Q12 |

### 6.2 Câu hỏi cần quyết định (nhóm chặn)

1. **People internal class API**: làm trong tuần này (thêm endpoint nội bộ ở People), hay cắt CRUD buổi khỏi phạm vi?
2. **Endpoint cũ** `GET /departments/{departmentId}/facilities`: giữ deprecated (trả org-wide) hay bỏ hẳn?
3. **Phòng đã xoá mềm cũ**: chuyển INACTIVE và `deleted_at = NULL` (tuân luật "không xoá") hay giữ `deleted_at` và tiếp tục ẩn?
4. **Mốc "từ hôm nay"**: `start_time >= 00:00 Asia/Ho_Chi_Minh` (đánh dấu cả buổi sáng đã kết thúc) hay `start_time >= thời điểm tắt phòng`?
5. **`RoomReactivated`**: có phát event khi bật lại ACTIVE để tự đóng impact không? Nếu không, cần API đóng impact thủ công.
6. **Thiết bị hỏng**: không chặn xếp lịch (đúng quyết định hiện tại) — xác nhận; hay vẫn chặn như nhánh test?
7. **`room_type_id` NOT NULL**: siết ngay sau M16 hay để nullable đến khi verify xong?
8. **`classroom.department_id`**: giữ làm metadata hay sẽ drop ở migration sau?
9. **Bỏ cột `room_type` cũ**: tuần này hay sprint sau (M18)?
10. **Env wiring**: ai bổ sung `INTERNAL_API_KEY` và các `*_SERVICE_URL` vào compose (không tự đụng env)?
11. **Quyền Schedule**: dùng `SCHEDULE_CREATE` cho mọi thao tác ghi và `SCHEDULE_VIEW` cho đọc, hay tách thêm `SCHEDULE_EDIT/DELETE` (cần migration quyền + Identity)?
12. **Guard fail-closed**: khi Identity không phản hồi, trả 503 (an toàn) hay cho phép đọc (availability)?

### 6.3 Đối chiếu quyết định → phần thiết kế

| Quyết định | Nơi xử lý |
|---|---|
| Org-level, mọi phòng ban xếp mọi phòng ACTIVE | §2.3, T13, bỏ filter department trong validate |
| ACTIVE/INACTIVE, không xoá | M17, §2.1 PATCH status, T6 |
| INACTIVE không chọn; impact `ROOM_DEACTIVATED` từ hôm nay; quá khứ giữ | §3, T11, T12 |
| `room_types` + seed + ẩn; môn học chưa sửa | M16, T3, T4 |
| Thiết bị demo, không xoá bảng cũ | M17, T7 |
| FACILITY_VIEW/MANAGE + org + module ROOM_MANAGEMENT | §2.1, T1, T4, T6 |
| Outbox RoomDeactivated + inbox + `/internal/rooms` | §3, T8, T9, T11 |
| Phòng ban khác xem qua room-suggestions | §2.3, T13 |

---

## 7. Kiểm chứng tài liệu (không thay thế test code)

- Mọi tên lớp/endpoint "có" đều dẫn từ `git show main:<path>`; số dòng đã kiểm.
- Không có mã code trong tài liệu này; phần triển khai sẽ tuân thủ TDD ở bước sau.
- Chưa có file nguồn nào bị thay đổi bởi tài liệu này.

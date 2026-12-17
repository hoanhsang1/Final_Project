# Khảo sát hiện trạng quản lý phòng học (FacilityService) và liên kết xếp lịch (ScheduleService)

- Ngày khảo sát: 2026-12-04
- Nhánh chuẩn: `main` @ `60c8997`
- Working tree khi khảo sát: `test/all-in-one` @ `bb67ab2`
- Tính chất: **chỉ đọc**. Không sửa code, env, CORS, migration.

> Cách đọc tài liệu: cột "main" là chuẩn hiện tại. `test/all-in-one` chỉ là nhánh tham chiếu đã có một phần triển khai, **không phải chuẩn** và lệch nhiều luật đã chốt. Số dòng trong tài liệu này lấy bằng `git show main:<path>` (hoặc `test/all-in-one:<path>` khi ghi rõ).

---

## 0. Kết luận nhanh

Trên `main`, FacilityService và ScheduleService gần như **chưa được triển khai**:

- Không có entity JPA; cả hai dùng `JdbcTemplate`.
- Facility chỉ có 1 endpoint `GET /departments/{departmentId}/facilities`; controller/service/repository còn lại là class rỗng.
- Schedule chỉ có 1 endpoint `GET /departments/{departmentId}/schedules` và chỉ đọc `session.room_id` để hiển thị.
- Chưa có gọi chéo Facility ↔ Schedule, chưa dùng `INTERNAL_API_KEY` ở hai service này.
- Toàn bộ nghiệp vụ phòng (loại phòng theo org, INACTIVE, NEEDS_RESCHEDULE, thiết bị demo) chưa có.

`docs/api.md` cũng ghi nhận đúng: "FacilityService :8084 — Container up, controller rỗng".

---

## 1. Hiện trạng trên `main`

### 1.1 FacilityService (:8084)

| Lớp | File | Hiện trạng |
|---|---|---|
| Controller công khai | `backend/FacilityService/src/main/java/com/mems/controller/FacilityController.java` | Class rỗng, không mapping (dòng 3) |
| Controller phòng ban | `backend/FacilityService/src/main/java/com/mems/controller/DepartmentFacilityController.java` | Chỉ `GET /departments/{departmentId}/facilities` (dòng 10, 15), query lọc `org_id` + `department_id` (dòng 20) |
| Service | `.../service/FacilityService.java`, `.../service/IFacilityService.java` | Rỗng (dòng 3) |
| Repository | `.../repository/IFacilityRespository.java` | Interface rỗng; tên có typo "Respository" |
| DTO | `.../dto/FacilityResponse.java` | Record 5 trường: id, code, name, capacity, status |
| Bảo mật | `.../security/SecurityConfig.java` | Chỉ mở `/departments/*/facilities/**` cho `ROLE_OWNER` hoặc `FACILITY_MANAGE` (dòng 32); `anyRequest().denyAll()` |

Schema `04_facility_db.sql`:

- Bảng `classroom`: `code`, `name`, `building`, `floor`, `capacity`, `room_type ENUM('classroom','computer_room')`, `status ENUM('active','maintenance','closed')`, `deleted_at`.
- Ràng buộc: `UNIQUE (org_id, code)`, `CHECK (capacity > 0)`, index `(org_id, status, deleted_at)`.
- Bảng phụ trợ asset-level: `computer_room`, `equipment`, `incident_report`, `equipment_status_log`.

Lưu ý migration:

- `classroom.department_id` **không có** trong `04_facility_db.sql`; chỉ được thêm bởi `08_facility_department_access.sql`.
- Nếu chỉ chạy 04 mà không chạy 08, endpoint duy nhất của Facility sẽ lỗi SQL.
- Không có bảng `room_types`.

### 1.2 ScheduleService (:8083) — các chỗ dùng phòng

| Lớp | Hiện trạng |
|---|---|
| `.../controller/DepartmentScheduleController.java` | Chỉ `GET /departments/{departmentId}/schedules` (dòng 10, 15) |
| `.../controller/ScheduleController.java` | Rỗng |
| `.../service/ScheduleService.java`, `IScheduleService` | Rỗng |
| `.../repository/IScheduleRespository.java` | Rỗng |
| Dùng phòng | Chỉ `SELECT s.room_id ...` để trả `ScheduleResponse.roomId` (controller dòng 19, 24). Không validate phòng, không gọi FacilityService, không kiểm tra trùng phòng |

Schema `03_schedule_db.sql`:

- `session.room_id CHAR(36) NULL` — soft reference sang Facility, không FK (khác database).
- Index `(room_id, start_time, end_time)`.
- `session.status ENUM('scheduled','cancelled','completed')` — không có `NEEDS_RESCHEDULE`.
- Có bảng `schedule_resource_lock` cho khóa tuần tự teacher/room (chưa dùng trên main).

### 1.3 Nhánh tham chiếu `test/all-in-one`

FacilityService đã có:

- `GET/POST /departments/{d}/facilities/rooms`, `PUT/DELETE /rooms/{roomId}` (`DepartmentFacilityController` dòng 59–81).
- `/equipment`, `/issues` (CRUD + resolve).
- `GET /internal/rooms`, `GET /internal/rooms/{roomId}` (`InternalRoomController` dòng 11, 20, 26).
- `/outbox/**` cho replay event.
- `FacilityService.java`: hardcode `ROOM_TYPES = {classroom, computer_room}` (dòng 27), `ROOM_STATUSES = {active, maintenance, closed}` (dòng 28), `createRoom` (dòng 57), `deleteRoom` (dòng 86), `internalRooms` (dòng 239), `internalRoom` (dòng 262).

ScheduleService đã có:

- `DepartmentScheduleController`: CRUD buổi, `room-suggestions`, `impacts`.
- `ScheduleController`: `/schedules/me`.
- Draft/auto-schedule, time slots, teacher availability, class slot rules.
- `FacilityClient`, inbox/outbox consumer, `session_impact`.
- `ScheduleService.validateRoom` (dòng 334): chặn phòng không `active`, có thiết bị hỏng, thiếu sức chứa, sai loại phòng.

---

## 2. Cách hai service gọi nhau và cơ chế `INTERNAL_API_KEY`

### 2.1 Trên `main`: chưa có liên kết Facility ↔ Schedule

- `INTERNAL_API_KEY` chỉ xuất hiện trong `src/test/resources/application.properties` của Facility/Schedule, **không có code sử dụng**.
- Mẫu đúng đã tồn tại giữa Identity ↔ People:
  - `backend/IdentityService/src/main/java/com/mems/security/InternalApiFilter.java` dòng 16–28: chỉ chặn path `/internal/**`, kiểm header `X-Internal-Api-Key` bằng so sánh constant-time.
  - `backend/PeopleService/src/main/java/com/mems/client/IdentityClient.java` dòng 28: client gắn header cùng key.

### 2.2 Trên `test/all-in-one`: 3 kênh

1. **Schedule → Facility (đồng bộ)**
   - `backend/ScheduleService/src/main/java/com/mems/client/FacilityClient.java`
   - `rootUri(FACILITY_SERVICE_URL, mặc định http://localhost:8084)`, header `X-Internal-Api-Key` (dòng 23–24).
   - Gọi `GET /internal/rooms`, `GET /internal/rooms/{id}`; lỗi mạng → `FACILITY_UNAVAILABLE` (503).

2. **Facility → Schedule (bất đồng bộ, outbox)**
   - `backend/FacilityService/src/main/java/com/mems/outbox/EventRelayClient.java` POST `/internal/events` kèm `X-Internal-Api-Key`.
   - `OutboxPublisher` polling 5 giây, at-least-once, backoff, `FAILED` để replay; có `reclaimStale`.
   - Chỉ 2 loại event: `FacilityIncidentOpened`, `FacilityIncidentResolved` (`OutboxEventTypes.java`).

3. **Facility/Schedule → Identity (module guard)**
   - `OrganizationModuleGuard`: `GET /internal/orgs/{orgId}/modules` và `/modules/status`, cùng key.

Bảo vệ phía nhận:

- `/internal/**` được `permitAll` ở Spring Security nhưng đứng sau `InternalApiFilter`.
- Key phải ≥ 32 ký tự, so sánh constant-time, thiếu/sai → 401.
- Schedule consumer có inbox chống xử lý trùng (`inbox_event`), áp dụng event trong transaction riêng.

---

## 3. Gap analysis so với luật đã chốt

| # | Luật | `main` | `test/all-in-one` | Kết luận |
|---|---|---|---|---|
| 1 | Mã, tên, sức chứa > 0, loại phòng, trạng thái ACTIVE/INACTIVE | Có cột + `CHECK capacity>0`; không API | Có API; validate `@Min(1)` + DB; trạng thái `active/maintenance/closed` | Lệch: thiếu API trên main; tên trạng thái khác luật |
| 2 | Mã phòng duy nhất trong `org_id` | Có `UNIQUE(org_id, code)` | Dựa DB; lỗi map `409 CONFLICT` (message chung) | Đã có ở DB; collation `utf8mb4_unicode_ci` nên không phân biệt hoa/thường |
| 3 | `room_types` riêng theo `org_id`, tổ chức tự tạo | Không có | Không có; hardcode 2 loại | Thiếu hoàn toàn |
| 4 | Không xóa phòng, chỉ chuyển INACTIVE | Không API | Có `DELETE` xóa mềm, chặn khi còn thiết bị; không dùng INACTIVE | Lệch |
| 5 | Loại phòng đang được dùng thì không xóa | N/A | N/A (không có CRUD loại phòng) | Thiếu |
| 6 | Thiết bị demo: tên, số lượng, tình trạng | Chỉ có bảng asset-level trong SQL | Model asset-level (`asset_code`, `purchase_date`, 5 trạng thái), không có số lượng | Lệch |
| 7 | Phòng INACTIVE không cho chọn khi xếp buổi mới | Không validate phòng | Lọc `active` ở suggestion/draft/auto và `validateRoom` | Đã có, nhưng theo trạng thái `active` |
| 8 | Buổi từ hôm nay ở phòng INACTIVE → NEEDS_RESCHEDULE; buổi đã qua giữ nguyên | Không có | Không có `NEEDS_RESCHEDULE`; chỉ có `session_impact` OPEN/RESOLVED sinh từ sự cố thiết bị, không có event đổi trạng thái phòng | Thiếu cơ chế chính |
| 9 | Quyền `FACILITY_*` (JWT), luôn lọc `org_id` | Catalog: `FACILITY_MANAGE`; seed: `FACILITY_READ/WRITE` | Dùng `facility.room.*`, `facility.manage` + `permissionScopes` | Lệch 3 hệ mã |
| 10 | Phòng ban khác chỉ xem danh sách phòng để chọn | Không có | Không có endpoint xem; chỉ thấy phòng org-wide gián tiếp qua `schedules/room-suggestions` | Thiếu endpoint chuyên biệt |
| 11 | Phòng là tài nguyên cấp org; phòng ban có module lịch được xếp mọi phòng đang hoạt động | Không có khái niệm | Mâu thuẫn nội bộ: draft/suggestion dùng `roomsOfOrg` (dòng 132/212) nhưng auto-schedule dùng `facility.rooms(orgId, departmentId)` (dòng 138) | Lệch nội bộ, cần chốt |
| 12 | Môn học có loại phòng bắt buộc (cho phép null) | Không có | Có `subject.room_requirement` nhưng NOT NULL DEFAULT 'ANY', giá trị `ANY/COMPUTER`; Schedule chặn `ROOM_TYPE_MISMATCH` | Vượt yêu cầu và lệch |
| 13 | Module code cho phòng | Seed + docs: `ROOM_MANAGEMENT`; code không dùng | Guard dùng `FACILITY_MANAGEMENT` — docs nói mã này không tồn tại | Lệch, cần chốt canonical |
| 14 | Phân quyền theo phạm vi org/phòng ban | Chỉ preauthorize thô | Có `permissionScopes` + `DEPARTMENT:<id>`/`ORGANIZATION` | Có trên nhánh test; main chưa có claim scopes |

Phân loại:

- **Có trong code (main)**: schema DB phòng + 1 endpoint list; chưa có nghiệp vụ.
- **Chưa có (main)**: entity/service/repo, CRUD phòng, room_types, thiết bị demo, validate phòng khi xếp lịch, internal API Facility↔Schedule.
- **Có trên `test/all-in-one` nhưng không đạt luật**: #1, #4, #6, #8, #9, #11, #12, #13.
- **Đề xuất**: mục 5.
- **Cần người dùng quyết định**: mục 6.

---

## 4. Điểm mâu thuẫn cần lưu ý

1. **Phạm vi phòng** trong cùng nhánh test: draft/suggestion dùng toàn org, auto-schedule chỉ dùng phòng của phòng ban → cùng một luật "mọi phòng đang hoạt động" nhưng hai hành vi.
2. **Trạng thái phòng**: `active/maintenance/closed` so với `ACTIVE/INACTIVE`; chưa rõ `maintenance` có chặn xếp lịch như INACTIVE không.
3. **Ba hệ mã quyền**: catalog `FACILITY_MANAGE`, seed `FACILITY_READ/WRITE`, nhánh test `facility.room.*`.
4. **Module code**: seed/docs `ROOM_MANAGEMENT` vs code `FACILITY_MANAGEMENT`.
5. **`subject.room_requirement`**: NOT NULL + enum `ANY/COMPUTER` vs yêu cầu "cho phép null" + loại phòng do org tự tạo.
6. **Xóa phòng**: có `DELETE` xóa mềm, trái luật "không xóa, chỉ INACTIVE".
7. **Thiết bị**: model asset-level (từng tài sản, mã tài sản, ngày mua) vs yêu cầu demo (tên, số lượng, tình trạng).

---

## 5. Đề xuất hướng (chưa triển khai)

1. Coi `test/all-in-one` là tài liệu tham khảo; giữ cơ chế internal key/outbox/inbox (đúng hướng), viết lại phần phòng trên nền `main`.
2. Thêm bảng `room_types(id, org_id, code, name, is_active)` + `classroom.room_type_id`; migration mới đánh số từ 16 (main đang dừng ở `15_sprint4_sample.sql`), không sửa 01–15.
3. Bỏ `DELETE` phòng, thay bằng `PATCH /rooms/{id}/status` (ACTIVE|INACTIVE); chuyển INACTIVE phát event `RoomDeactivated`.
4. NEEDS_RESCHEDULE: ưu tiên `session_impact` với `source_type='ROOM_DEACTIVATED'` (đã có hạ tầng inbox/outbox, không phá enum `session.status`); phương án khác là thêm giá trị vào enum.
5. Thiết bị demo: bảng `room_equipment(room_id, name, quantity, condition)` thay model asset-level; giữ incident là tuỳ chọn.
6. Gom quyền về một hệ duy nhất: `FACILITY_VIEW/FACILITY_MANAGE` theo `org_id`, hoặc bộ `facility.room.*`.

---

## 6. Câu hỏi cần chốt

1. **Chiến lược nhánh**: port dần từ `test/all-in-one` sang nhánh mới từ `main`, hay viết lại từ đầu?
2. **Trạng thái phòng**: thay hẳn bằng `ACTIVE/INACTIVE`, hay giữ `maintenance/closed` và map `closed → INACTIVE`? `maintenance` có chặn xếp lịch không?
3. **Chủ sở hữu phòng**: giữ `classroom.department_id` hay bỏ để phòng thuần cấp `org_id` (CSVC quản lý qua quyền)? Điều này quyết định auto-schedule dùng phòng org-wide hay theo phòng ban.
4. **`room_types`**: trường tối thiểu? Có seed `classroom/computer_room` cho org mới? Môn học tham chiếu loại phòng bằng `id` hay `code`? Có cho xóa loại phòng chưa dùng hay chỉ ẩn?
5. **Mã quyền canonical**: `FACILITY_MANAGE` hay `facility.room.*`? Module code là `ROOM_MANAGEMENT` hay `FACILITY_MANAGEMENT`?
6. **NEEDS_RESCHEDULE**: enum `session.status` hay bản ghi `session_impact`? Mốc "từ hôm nay" theo `Asia/Ho_Chi_Minh`, có bao gồm buổi bắt đầu đúng hôm nay?
7. **Chuyển INACTIVE khi còn buổi tương lai**: cho phép rồi đánh dấu (đúng luật đã mô tả) hay chặn? Xác nhận lại.
8. **Xem phòng để chọn**: cần endpoint riêng `GET /rooms?orgId` cho mọi phòng ban (chỉ đọc), hay dùng `room-suggestions` của Schedule là đủ?
9. **Thiết bị**: bỏ hẳn model asset-level/incident để làm demo `name/quantity/condition`, hay giữ song song?

---

## 7. Phụ lục: lệnh kiểm chứng

```bash
# Danh sách file liên quan trên main
git ls-tree -r --name-only main | grep -iE "facilit|room|schedul"

# Nội dung controller/service trên main
git show main:backend/FacilityService/src/main/java/com/mems/controller/DepartmentFacilityController.java
git show main:backend/FacilityService/src/main/java/com/mems/service/FacilityService.java
git show main:backend/ScheduleService/src/main/java/com/mems/controller/DepartmentScheduleController.java

# Tìm INTERNAL_API_KEY
git grep -n "INTERNAL_API_KEY\|X-Internal" main -- backend

# So sánh phạm vi thay đổi giữa main và nhánh tham chiếu
git diff --stat main...test/all-in-one -- backend/FacilityService backend/ScheduleService
```

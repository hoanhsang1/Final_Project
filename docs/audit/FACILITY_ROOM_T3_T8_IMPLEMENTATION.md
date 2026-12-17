# Facility Room — Tóm tắt triển khai T3–T8

> Ngày: 2026-12-04 · Nhánh: `feature/facility-room-types` (worktree `.worktrees/facility-room-types`, tạo từ `main` @ `60c8997`) · Thiết kế gốc: `docs/audit/FACILITY_ROOM_SCHEDULE_DESIGN.md`
> Trạng thái: **T3–T8 hoàn thành, 84/84 test FacilityService pass**. Chưa commit/push. Migration 16/17 chưa chạy trên DB live.

---

## 1. Bối cảnh

- Dịch vụ: **FacilityService** (Spring Boot 3.1.8, Java 17, JdbcTemplate, H2 `MODE=MySQL` cho test, MySQL 8 cho thật).
- Nguyên tắc làm việc: TDD (test đỏ trước, code tối thiểu sau), chỉ làm đúng nhiệm vụ được giao, không đụng env/docker-compose/CORS, không sửa migration 01–15.
- Toàn bộ thay đổi nằm trong worktree, **chưa commit**.

---

## 2. Tóm tắt theo nhiệm vụ

### T3 — Migration `16_facility_room_types.sql`
- Tạo bảng `room_types` (`id, org_id, code, name, is_active, timestamps`, `UNIQUE(org_id, code)`, `UNIQUE(id, org_id)`).
- Seed `classroom`/`Phòng học thường` và `computer_room`/`Phòng máy` cho mọi org đang có phòng (bỏ qua nếu đã có).
- Thêm `classroom.room_type_id` + index + FK ghép `(room_type_id, org_id)` → `room_types(id, org_id)` `ON DELETE RESTRICT`.
- Backfill phòng cũ theo mã loại, fallback `classroom`. Giữ cột cũ `room_type`.
- File test: `scripts/db-tests/test_16_facility_room_types.sh` — **31/31 pass** (MySQL 8 tạm, datadir mới, không đụng cổng 3306/3307). Chạy lại idempotent OK.

### T4 — API loại phòng
- Endpoints: `GET /room-types?includeInactive=`, `POST /room-types`, `PUT /room-types/{id}` (đổi tên), `PATCH /room-types/{id}/status`. **Không có DELETE.**
- Mã duy nhất trong org (không phân biệt hoa/thường) → 409; khác org → 404; loại đã ẩn không gán được cho phòng mới.
- File chính: `controller/RoomTypeController.java`, `service/RoomTypeService.java`, DTO `RoomType{CreateRequest,UpdateRequest,StatusRequest,Response}`.
- Test: `RoomTypeServiceTest` (9) + `RoomTypeApiSecurityTest` (13) — pass.

### T5 — Migration `17_facility_status_equipment_outbox.sql`
- Đổi `classroom.status` sang `ENUM('ACTIVE','INACTIVE')`: map `active→ACTIVE`, `maintenance/closed→INACTIVE`; phòng xóa mềm → `INACTIVE` + `deleted_at = NULL`.
- Thêm `classroom.version BIGINT NOT NULL DEFAULT 0`.
- Tạo `room_equipment` (CHECK `quantity >= 0`, FK ghép `(room_id, org_id)` `ON DELETE RESTRICT`).
- Tạo `outbox_event` đúng mô tả `docs/audit/PHASE_2_OUTBOX_DESIGN.md`.
- File test: `scripts/db-tests/test_17_facility_status_equipment_outbox.sh` — **34/34 pass**, chạy lại 2 lần không lỗi.
- **Phát hiện lỗi thiết kế**: bước `ENUM('active','maintenance','closed','ACTIVE','INACTIVE')` không chạy được trên MySQL (ENUM so sánh không phân biệt hoa/thường, nhãn trùng bị gộp). Đã dùng cột `VARCHAR(20)` trung gian — đã ghi chú và test.

### T6 — API phòng
- Endpoints: `GET /rooms?status=&q=&page=&size=` (mặc định cả 2 trạng thái), `GET /rooms/{id}`, `POST /rooms`, `PUT /rooms/{id}`, `PATCH /rooms/{id}/status`. **Không có DELETE phòng.**
- POST: `code, name, building, floor, capacity (>0), roomTypeId` (phải ACTIVE cùng org); mã trùng → 409 `ROOM_CODE_DUPLICATE`; capacity ≤ 0 → 400 `CAPACITY_INVALID`.
- PATCH idempotent; **version chỉ tăng khi trạng thái thật đổi** (UPDATE có điều kiện `status<>?`).
- **Hook T9**: `RoomService.onStatusChanged(orgId, roomId, status)` hiện rỗng, comment rõ — nơi ghi outbox event `RoomDeactivated` trong cùng transaction.
- Endpoint cũ `GET /departments/{departmentId}/facilities`: giữ, đánh `@Deprecated`, trả **toàn bộ phòng theo org** (bỏ lọc department), map sang `FacilityResponse`.
- File chính: `controller/RoomController.java`, `service/RoomService.java`, DTO `Room{CreateRequest,UpdateRequest,StatusRequest,Response,PageResponse}`.
- Test: `RoomServiceTest` (17, có kịch bản ACTIVE→INACTIVE→INACTIVE→ACTIVE, version 0→1→1→2) + `RoomApiSecurityTest` (13) — pass.

### T7 — API thiết bị theo phòng
- Endpoints: `GET/POST /rooms/{roomId}/equipment`, `PUT/DELETE /rooms/{roomId}/equipment/{equipmentId}`.
- Trường API: `name`, `quantity (>=0)`, `condition ∈ GOOD/BROKEN/MAINTENANCE` — DB lưu cột `equip_condition`, API vẫn trả `condition`; điều kiện được chuẩn hoá (nhận chữ thường).
- Phòng khác org/không tồn tại → 404 `ROOM_NOT_FOUND`; thiết bị khác org/không tồn tại → 404 `EQUIPMENT_NOT_FOUND`; mọi query lọc `org_id` + `room_id`.
- File chính: `controller/RoomEquipmentController.java`, `service/RoomEquipmentService.java`, DTO `Equipment{CreateRequest,UpdateRequest,Response}`.
- Test: `RoomEquipmentServiceTest` (9) + `RoomEquipmentApiSecurityTest` (11) — pass.

### T8 — API nội bộ phòng
- Endpoints: `GET /internal/rooms?orgId=&status=` (mặc định `ACTIVE`) và `GET /internal/rooms/{roomId}?orgId=`.
- Response: `id, code, name, capacity, status, roomTypeId, roomTypeCode`.
- Bảo vệ bằng header `X-Internal-Api-Key` (`InternalApiFilter` port từ `test/all-in-one`, so sánh bằng `MessageDigest.isEqual`); thiếu/sai key → 401 `UNAUTHENTICATED`. `/internal/**` được `permitAll` (không cần JWT).
- Khác org/không tồn tại → 404 `ROOM_NOT_FOUND`; query luôn lọc `org_id` + `deleted_at IS NULL` nên không lộ dữ liệu org khác.
- DTO mới **thay** bản port: bỏ `departmentId`, `brokenEquipmentCount`, `roomType`; thêm `roomTypeId`, `roomTypeCode`.
- File chính: `controller/InternalRoomController.java`, `dto/InternalRoomResponse.java`, `security/InternalApiFilter.java`; `RoomService` thêm `internalRooms`, `internalRoom`.
- Test: `InternalRoomQueryTest` (5) + `InternalRoomApiSecurityTest` (7) — pass.

---

## 3. Mã lỗi mới (`exception/ErrorCode.java`, dải 4101+)

| Mã số | Tên | HTTP |
|---|---|---|
| 4103 | `ROOM_NOT_FOUND` | 404 |
| 4104 | `EQUIPMENT_NOT_FOUND` | 404 |
| 4109 | `ROOM_TYPE_NOT_FOUND` | 404 |
| 4110 | `ROOM_TYPE_CODE_DUPLICATE` | 409 |
| 4111 | `ROOM_CODE_DUPLICATE` | 409 |
| 4112 | `ROOM_TYPE_INACTIVE` | 409 |
| 4113 | `CAPACITY_INVALID` | 400 |

---

## 4. Phân quyền (`security/SecurityConfig.java`)

| Endpoint | Quyền |
|---|---|
| GET `/room-types`, GET `/rooms`, GET `/rooms/*`, GET `/rooms/*/equipment` | `FACILITY_VIEW` hoặc `FACILITY_MANAGE` |
| POST `/room-types`, PUT `/room-types/*`, PATCH `/room-types/*/status` | `FACILITY_MANAGE` |
| POST `/rooms`, PUT `/rooms/*`, PATCH `/rooms/*/status` | `FACILITY_MANAGE` |
| POST `/rooms/*/equipment`, PUT/DELETE `/rooms/*/equipment/*` | `FACILITY_MANAGE` |
| `/internal/**` | `X-Internal-Api-Key` (filter riêng) |
| `/departments/*/facilities` (deprecated) | `ROLE_OWNER` hoặc `FACILITY_MANAGE` |
| Còn lại | `denyAll` |

---

## 5. Kết quả test

```
Tests run: 84, Failures: 0, Errors: 0, Skipped: 0   (BUILD SUCCESS)
```

| Test class | Số test |
|---|---|
| `RoomTypeServiceTest` | 9 |
| `RoomTypeApiSecurityTest` | 13 |
| `RoomServiceTest` | 17 |
| `RoomApiSecurityTest` | 13 |
| `RoomEquipmentServiceTest` | 9 |
| `RoomEquipmentApiSecurityTest` | 11 |
| `InternalRoomQueryTest` | 5 |
| `InternalRoomApiSecurityTest` | 7 |

Script DB (chạy trên MySQL 8 tạm, datadir dùng một lần):
- `scripts/db-tests/test_16_facility_room_types.sh` — 31/31
- `scripts/db-tests/test_17_facility_status_equipment_outbox.sh` — 34/34

Lệnh chạy test (offline bắt buộc):
```bash
cd backend/FacilityService
./mvnw -o test
```

---

## 6. Những gì chưa làm / còn rủi ro

1. **Chưa commit/push** — toàn bộ thay đổi nằm trong worktree `feature/facility-room-types`.
2. **Migration 16/17 chưa chạy trên DB live** — mới kiểm chứng trên MySQL tạm.
3. **T1 chưa đủ**: `InternalApiFilter` đã có (phục vụ T8), nhưng `OrganizationModuleGuard` (kiểm tra module `ROOM_MANAGEMENT` qua Identity) trên `test/all-in-one` **chưa port**.
4. **Identity chưa seed** `FACILITY_VIEW` / `FACILITY_MANAGE` vào catalog quyền — test dùng JWT giả lập.
5. **T9 chưa làm**: outbox event `RoomDeactivated`; hook đã để sẵn tại `RoomService.onStatusChanged`, chưa nối `@Transactional`.
6. Endpoint cũ `/departments/{id}/facilities` giờ trả toàn bộ phòng org với status `ACTIVE/INACTIVE` — FE dùng endpoint này cần đồng bộ.
7. PUT phòng cho phép đổi `code` (khác PUT room-type chỉ đổi name) — nếu muốn cấm đổi mã khi đã có lịch cần chốt thêm.
8. Phòng `INACTIVE` vẫn xem/sửa thiết bị được — spec không yêu cầu chặn.
9. `INTERNAL_API_KEY` khi chạy thật phải ≥32 ký tự, nếu không mọi request `/internal/**` trả 401.

---

## 7. Các nhiệm vụ tiếp theo (theo thiết kế)

- **T9**: Outbox + event `RoomDeactivated` — nối hook `onStatusChanged`, publisher/retry/FAILED/replay, test transaction rollback.
- **T10–T13**: phía Schedule (migration M19, nhận event, FacilityClient, room-suggestions).
- **T1 (phần còn lại)**: `OrganizationModuleGuard` + seed quyền/module ở Identity.

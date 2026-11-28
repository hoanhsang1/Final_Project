# Spec: auto-schedule default an toàn (D5)

## Objective
Endpoint cũ `POST /api/departments/{id}/schedules/auto-generate` đã `@Deprecated` nhưng gọi thiếu `?dryRun=` sẽ ghi DB. Đổi mặc định thành `dryRun=true` để không ghi bản chưa xác nhận. Không xoá endpoint (tránh gãy client cũ).

## Approaches
- **Chọn:** đổi `defaultValue = "true"` + test MockMvc standalone bắn request KHÔNG kèm `dryRun`, verify service nhận `true`; giữ nguyên hành vi khi truyền explicit `false`.
- Bỏ: xoá endpoint (cần migration client), đổi overload `AutoScheduleService.generate(org,dept,req)` (10 test hiện tại giả định ghi; nằm ngoài D5).

## Commands
`cd backend/ScheduleService`; `.\mvnw.cmd -B -Dtest=AutoScheduleControllerTest test` với `JAVA_HOME` portable; khi xong chạy đủ module.

## Structure / Style
Test mới `src/test/java/com/mems/controller/AutoScheduleControllerTest.java` noi theo `ScheduleDraftControllerTest`: JUnit5 + Mockito thuần + AssertJ. Không Spring context, không DB.

## Testing strategy
- RED: test assert default `true` → phải fail vì code đang `false`.
- GREEN: đổi 1 dòng `@RequestParam`.
- Một test bảo vệ explicit `dryRun=false` vẫn đi vào ghi (tương thích client cũ).

## Boundaries
- Always: chạy test module trước commit; không gọi endpoint thật.
- Ask first: đổi schema, đổi chữ ký/overload service.
- Never: bấm “Xác nhận xếp lịch”, đụng DB thật, push.

## Success criteria
`AutoScheduleControllerTest` xanh; full module ScheduleService xanh; FE không đổi (luôn gửi explicit `dryRun`).

## Open questions
Không có — đã chốt trong `../../adr/0004-auto-schedule-khong-ghi-khi-chua-xac-nhan.md`.

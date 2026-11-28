# ADR-0004 — Auto-schedule không ghi DB khi chưa xác nhận

- **Ngày:** 28/11/2026
- **Trạng thái:** Accepted (nguyên tắc đã chốt và đã áp dụng tại commit `9c8dc7a`)

## Bối cảnh

Luồng đã chốt của xếp lịch là **nháp → xem trước → xác nhận** (`../scope-can-chot-xep-lich.md`, S5): bản tính toán không ghi DB, chỉ khi xác nhận mới INSERT. `AutoScheduleService` thực hiện đúng với `dryRun=true` (trả `PREVIEW-n`).

Tuy nhiên endpoint cũ `/schedules/departments/{d}/auto-generate` đã `@Deprecated` nhưng khai `dryRun` với `defaultValue = "false"` (`backend/ScheduleService/.../AutoScheduleController.java:48-54`). Gọi thiếu tham số sẽ đi thẳng vào `scheduleService.create(...)` và ghi DB, trái với docs ghi mặc định `true`.

## Quyết định

- Chuẩn cho luồng mới là `/schedules/drafts`: tạo nháp → xem trước → xác nhận.
- `/auto-generate` chỉ giữ tương thích client cũ; nếu còn tồn tại thì đổi mặc định `dryRun=true` để không ghi DB khi gọi thiếu tham số.
- Nguyên tắc áp dụng cho mọi lần chạy auto-schedule: **không gọi thiếu `dryRun=true`**, không bấm "Xác nhận xếp lịch" khi đang kiểm chứng, không đụng DB thật.

## Phương án bị bỏ

- Giữ nguyên `defaultValue = "false"`: một lần gọi quên tham số là ghi bản chưa xác nhận vào DB; rủi ro cao hơn lợi ích tương thích.
- Xoá ngay `/auto-generate`: có thể làm gãy client cũ trước khi có plan migration; để lại đến plan riêng.

## Hệ quả / rủi ro

- Đã đổi `defaultValue` thành `"true"` theo test RED→GREEN tại commit `9c8dc7a`; endpoint vẫn nhận `dryRun=false` từ client cũ nên không mất khả năng ghi khi được yêu cầu rõ ràng.
- FE `AutoSchedulePage` đang gửi `sessionsPerWeek`/`sessionMinutes` nhưng `buildPayload` không gửi `auto`, còn `AutoScheduleRequest` không có 3 field đó — cần đối chiếu khi lập plan.
- Migration `59_schedule_draft.sql` ghi `DRAFT ONLY — DO NOT RUN AUTOMATICALLY`; không tự apply.
- Nguồn liên quan: `../scope-backlog-2026-11-28.md` (D5), `../trang-thai-hien-tai-2026-11-26.md`.

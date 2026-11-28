# Spec: thông báo in-app tối thiểu (D4)

## Objective
Người dùng thấy chuông thông báo trên header console: danh sách 50 mới nhất, số chưa đọc, đọc 1/tất cả. Thông báo được tạo khi duyệt/từ chối tổ chức và khi admin reset mật khẩu. **Không gửi email** (chưa chốt) và **không làm self-service forgot/reset** (BE chưa có endpoint).

## Approaches
- **Chọn:**
  - FE: `features/notifications/` (types, `notificationApi`, query hook) + `NotificationBell` nhúng tại `ConsoleShell.tsx` header-end, dùng `Popover`/`IconButton`/`Badge` có sẵn của Astryx.
  - BE: PeopleService thêm `POST /internal/notifications` (đứng sau `InternalApiFilter`, key `X-Internal-Api-Key`), gọi `NotificationService.notify`. IdentityService thêm `PeopleNotificationClient` (RestTemplate, fail-soft — lỗi thông báo không được chặn duyệt/reset) và gọi từ `OrganizationApprovalService` (approve/reject, gửi cho owner account của org) + `AccountService.resetPassword` (gửi cho chính account đó). Giữ constructor cũ để không gãy test hiện có.
- Bỏ: email/SMTP, websocket/push, phân trang (BE đã limit 50), sửa endpoint `/notifications` hiện có.

## Commands / Structure / Style
FE như spec trước. BE: `mvnw.cmd -B -Dtest=<TestClass> test` trong từng module (JDK portable, không DB cho unit Mockito).

## Testing strategy
FE: contract test API + test bell (mở popover, badge, mark read). BE: `InternalNotificationControllerTest`, `PeopleNotificationClientTest`, test approve/reject/reset verify client được gọi và fail-soft. Sau đó full suite FE + module BE liên quan.

## Boundaries
- Always: scope notification theo `orgId + userId` từ JWT (BE hiện có); encode id; fail-soft ở caller.
- Ask first: email, self-service forgot/reset BE, permission notification.
- Never: đọc notification của người khác, chặn luồng duyệt vì lỗi notification, đụng DB thật, push.

## Success criteria
Chuông hiện số chưa đọc và đọc được thông báo thật từ BE; approve/reject/reset tạo notification; full suite xanh.

## Open questions
Không có (email và forgot/reset đã nằm ngoài D4 theo backlog).

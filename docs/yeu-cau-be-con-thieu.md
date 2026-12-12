# Việc Backend còn thiếu để Frontend hoàn thiện

> Lập ngày **2026-12-01**, đối chiếu trên nhánh `feat/combine-fe-be-all-in-one-20261128`
> (HEAD `f01d4d2`). Mỗi mục ghi rõ: FE đang có gì, BE cần bổ sung gì, bằng chứng trong code,
> và mức ưu tiên. Cập nhật 04/12/2026: **B1 đã có endpoint ở BE**, các mục khác vẫn chỉ ghi nhận.
>
> Bản gửi BE: `D:\Đồ án tốt nghiệp\YEU-CAU-BE-CON-THIEU-2026-12-01.md` (nội dung tương đương).

## Bảng tổng hợp

| # | Hạng mục | Ưu tiên | Ảnh hưởng FE |
|---|---|---|---|
| B1 | `POST /auth/forgot-password` và `POST /auth/reset-password` | **Đã có (04/12)** — chưa có SMTP | 2 màn `/quen-mat-khau`, `/dat-lai-mat-khau` đã gọi được BE; cần kênh email thật để gửi link |
| B2 | Gửi email (mật khẩu tạm, duyệt/từ chối tổ chức, reset) | Cao | FE có `notifyEmail` nhưng BE không gửi mail |
| B3 | `gender`, `version` (optimistic lock), lịch sử thay đổi, lớp quá khứ của học sinh | Trung bình | Hồ sơ học sinh thiếu trường, không cảnh báo ghi đè |
| B4 | `GET .../equipment/{id}/status-log` (lịch sử trạng thái thiết bị) | Trung bình | FR-EQP-005 chưa có màn |
| B5 | Sửa `07_people_department_access.sql` (lỗi DDL) | Cao (chặn setup DB) | Không nâng cấp được schema People |
| B6 | Chạy/xác nhận `10_department_functional_group.sql` | Trung bình | Nhóm chức năng phòng ban chưa có dữ liệu |
| B7 | `db.sql` chưa gồm migration 51–59 | Trung bình | Nạp nhanh bằng `db.sql` thiếu bảng |
| B8 | Xác nhận `auto-generate` với **nhiều lớp** trong một request | Trung bình | FE vừa mở multi-select (2026-12-01) |
| B9 | Báo cáo / dashboard (SRS EP-14) | Thấp (ngoài phase 1) | Chưa có màn, đúng chủ trương defer D1 |
| B11 | `GET /schedule-config/time-slots` đòi `schedule.config` (quyền ghi) | Trung bình | Giáo vụ có `schedule.view` vẫn nhận 403 khi mở màn Cấu hình tiết học |
| B13 | Khung giờ DB ↔ app phải khớp (**đã chốt 05/12 ở cấu hình + code**); `01_identity_db.sql` lỗi thời | Trung bình (chặn cài mới) | Phần lệch 7 giờ đã khắc phục 05/12 (0 giây, xem mục B13); còn lại: cài mới từ file SQL root thì IdentityService không khởi động |

---

## B1. Forgot / reset password self-service — đã có endpoint (04/12/2026)

- **FE đang có:** `frontend/src/pages/ForgotPasswordPage/`, `ResetPasswordPage/`, route
  `/quen-mat-khau`, `/dat-lai-mat-khau`, gọi `POST /api/v1/auth/forgot-password` và
  `/api/v1/auth/reset-password`.
- **BE đã thêm (04/12):** `PasswordController` có `POST /forgot-password` (202, luôn trung tính
  kể cả khi email không tồn tại) và `POST /reset-password` (204; token sai/hết hạn/đã dùng → 400
  `RESET_TOKEN_INVALID`; quá nhiều yêu cầu → 429 `PASSWORD_RESET_RATE_LIMITED`).
- **Luồng token:** sinh token ngẫu nhiên, chỉ lưu SHA-256 vào `password_reset_token`; TTL mặc định
  30 phút (`app.password-reset.ttl-minutes`); dùng xong vô hiệu mọi token còn sống của tài khoản và
  thu hồi refresh token; không cho đặt lại về đúng mật khẩu cũ.
- **Kênh gửi link:** **chưa có SMTP**. Mặc định ghi link vào log server
  (`app.password-reset.log-link=true`). Môi trường phát triển có thể bật
  `app.password-reset.expose-token=true` để response 202 trả `resetToken` cho kiểm thử tự động —
  **không bật ở môi trường thật**. Cần B2 để gửi email thật.
- **Contract FE khớp:** `{ email }` → 202; `{ token, new_password }` → 204.
- **04/12 (sau rà soát):** đặt lại về **đúng mật khẩu cũ** trả 400 `PASSWORD_UNCHANGED`
  (trước là `RESET_TOKEN_INVALID`, khiến người dùng tưởng liên kết hỏng); FE phân loại 400 theo
  `code` nên chỉ mời "yêu cầu liên kết mới" khi thật sự là lỗi token.
- **IP cho giới hạn tần suất:** mới đọc `X-Forwarded-For` khi
  `app.http.trust-forwarded-headers=true` (mặc định `false`). Bật khi chạy sau gateway tin cậy;
  bật sai chỗ thì client tự khai IP để né giới hạn đăng nhập/quên mật khẩu.
- **Còn thiếu:** kênh email thật (B2) — hiện link chỉ nằm trong log server.

## B2. Gửi email

- **FE đang có:** `notifyEmail` trong duyệt/từ chối tổ chức; thông báo in-app (chuông) đã chạy.
- **BE hiện có:** `POST /internal/notifications` + bảng `notification` (in-app), **không có**
  `JavaMailSender`/`spring-boot-starter-mail` trong toàn bộ `backend/`.
- **Thiếu:** kênh email cho (a) mật khẩu tạm khi tạo/reset tài khoản, (b) kết quả duyệt/từ chối
  tổ chức khi `notifyEmail=true`, (c) link đặt lại mật khẩu ở B1.
- **FE cần từ BE:** khi nào thực sự gửi, mẫu/nội dung, và hành vi khi gửi thất bại
  (fail-soft hay rollback) để FE hiển thị đúng.

## B3. Hồ sơ học sinh — trường còn thiếu

- **FE đang có:** `/dao-tao/hoc-sinh`, `/dao-tao/hoc-sinh/:id`.
- **BE hiện có:** `StudentResponse` gồm `id, orgId, studentCode, fullName, dateOfBirth, email,
  phone, status, classId, classCode, className, createdBy, createdAt, updatedAt,
  accountUsername, accountCreatedAt`.
- **Thiếu:**
  - `gender` (FE đã có chỗ hiển thị nhưng không có dữ liệu),
  - `version` + kiểm tra optimistic lock khi cập nhật (hiện FE không cảnh báo ghi đè),
  - lịch sử thay đổi hồ sơ (audit theo học sinh),
  - danh sách lớp **quá khứ** (hiện chỉ trả 1 lớp hiện tại).
- **FE cần từ BE:** schema response bổ sung + mã lỗi `VERSION_CONFLICT`.

## B4. Lịch sử trạng thái thiết bị

- **BE hiện có:** ghi `equipment_status_log` (`FacilityService.java:349`) nhưng **không có**
  endpoint đọc; `DepartmentFacilityController` chỉ có rooms/equipment/issues + resolve.
- **Thiếu:** `GET /api/departments/{departmentId}/facilities/equipment/{equipmentId}/status-log`
  (phân trang, lọc khoảng ngày) cho FR-EQP-005.
- **FE cần từ BE:** shape item (`oldStatus`, `newStatus`, `changedBy`, `changedAt`, `reason`).

## B5. `07_people_department_access.sql` lỗi DDL

- **Hiện trạng:** `07_people_department_access.sql:21` và `:34` dùng
  `REFERENCES position(id)` / `position(id,org_id)` trong khi `position` là **từ khoá reserved**
  của MySQL → `ERROR 1064`.
- **Đề nghị:** quote thành `` `position` `` (hoặc đổi tên bảng). Sau khi sửa phải chạy lại trên
  DB mới và cập nhật `db.sql`.
- **Ảnh hưởng FE:** màn phòng ban/chức vụ/nhân viên chỉ đúng khi schema People đã nâng cấp.

## B6. `10_department_functional_group.sql`

- File đã tạo ở thư mục gốc repo nhưng **chưa chạy** trên DB nào; phụ thuộc B5.
- **Cần:** chốt có dùng cột nhóm chức năng trên `department` hay không; nếu có thì đưa vào
  `db.sql` + migration chuẩn để FE hiển thị/lọc theo gói (Gói chuẩn / Enterprise).

## B7. `db.sql` chưa gồm migration 51–59

- `db.sql` (62 bảng) không có bảng của `docs/phase-1/migrations/51…59` → nạp nhanh bằng `db.sql`
  sẽ thiếu bảng môn học/CTĐT/cấu hình lịch/nháp lịch.
- **Cần:** dump lại `db.sql` sau khi áp đủ migration, hoặc ghi rõ thứ tự nạp trong README.

## B8. Xác nhận `auto-generate` với nhiều lớp

- **FE vừa đổi (2026-12-01):** màn `/dao-tao/tu-dong-xep-lich` cho chọn nhiều lớp và gửi
  `classIds: string[]` (trước đây luôn 1 phần tử). Contract đã khai báo mảng, nhưng BE mới được
  kiểm chứng với 1 lớp/lần.
- **Cần BE xác nhận:** với `classIds` nhiều phần tử thì (a) kiểm tra xung đột chéo giữa các lớp
  trong cùng request, (b) `unscheduled` trả lý do **theo từng lớp**, (c) với `dryRun=false` là
  một transaction hay nhiều transaction, (d) giới hạn số lớp tối đa mỗi request (nếu có).

## B9. Báo cáo / dashboard (ngoài phase 1)

- Không có `ReportController`/`DashboardController` trong `backend/`.
- Đúng chủ trương defer (D1 trong `docs/scope-backlog-2026-11-28.md`), chỉ ghi nhận để không bị
  coi là thiếu sót khi nghiệm thu.

## B10. Yêu cầu đổi lịch (change request) chưa có endpoint

- Hộp duyệt FE (`/dao-tao/duyet-yeu-cau`) có 3 tab theo đúng thứ có thật trong BE:
  điều chuyển phòng ban (`/transfer-requests`), nghỉ việc (`/departments/{d}/resignation-requests`),
  vòng đời lớp (`ClassLifecycleInboxItem` trong `/users/me/approval-inbox`).
- **Thiếu:** yêu cầu **đổi lịch/dời buổi** (giáo viên xin đổi tiết, xin nghỉ dạy và cần người dạy thay).
  Trong `ScheduleService` chỉ có `impacts` (xem buổi bị ảnh hưởng) và `drafts`, không có
  controller nhận/duyệt yêu cầu đổi lịch.
- **Cần BE:** `POST /schedules/{sessionId}/change-requests`, `GET .../change-requests?status=`,
  `POST .../{id}/approve|reject`, và thêm mảng `changeRequests` vào `/users/me/approval-inbox`
  để FE bật tab thứ tư. Chưa có endpoint này thì FE không làm UI trước.

## B11. Cấu hình tiết học: đọc cũng đòi quyền ghi

- **Hiện trạng (kiểm chứng trên stack thật, 2026-12-02):** `e2e_giao_vu` có
  `schedule.view`/`schedule.create`/`schedule.edit` nhưng **không** có `schedule.config`;
  `GET /api/schedule-config/time-slots` trả **403**.
- **Nguyên nhân ở BE:** `ScheduleConfigController#authorizeRead` gọi
  `actor.requirePermissionIn("schedule.config", null)` — cùng quyền với đường ghi
  (`authorizeWrite`).
- **Đề nghị:** cho `GET` dùng quyền đọc (`schedule.view`, hoặc `schedule.config` **hoặc**
  `schedule.view`), giữ nguyên `schedule.config` cho `PUT` — để giáo vụ xem được lưới tiết
  đang áp dụng mà không sửa được.
- **FE đang làm gì:** tạm thời ẩn toàn bộ lưới và hiện trạng thái "không có quyền" cho người
  thiếu `schedule.config` (không còn lỗi tải + nút "Thử lại" bấm bao nhiêu lần cũng 403).
  Khi BE nới quyền đọc, FE chỉ cần đổi lại điều kiện `canEdit` trong `ScheduleConfigPage`.

---

## B12. Giáo vụ không đọc được `/api/teachers` — **đã gỡ ở FE**, còn 1 lỗi nhỏ của BE

- **Hiện tượng (02/12/2026):** `GET /api/teachers` trả **403 FORBIDDEN** cho giáo vụ
  (`e2e_giao_vu`) vì endpoint này đòi `employee.view`, trong khi token giáo vụ chỉ có
  `class.*`, `schedule.*`, `subject.*`, `student.*`.
- **Đã gỡ, không cần BE sửa gì thêm:** màn Lịch dùng `GET /api/teachers/assignable`
  (`class.assign_teacher` — giáo vụ có) làm nguồn danh sách giáo viên khi `/api/teachers` bị
  chặn. Đã thử tạo buổi học thật bằng tài khoản giáo vụ: thành công (`POST /schedules` → 201).
- **Còn lại — lỗi nhỏ của BE:** `PUT /schedules/{id}` bỏ qua `teacherName` trong body
  (`ScheduleService` dòng ~139 dùng `info.teacherName()`), nên đổi giáo viên qua sửa buổi thì
  tên hiển thị vẫn là tên cũ. `POST` thì lưu đúng tên nếu FE gửi kèm (FE đã gửi).
- **Tuỳ chọn cho BE (không bắt buộc):** nếu muốn danh sách giáo viên gọn theo môn của lớp,
  FE có thể chuyển sang `GET /api/subjects/{id}/eligible-teachers` (cũng cho `class.view`);
  cần BE xác nhận endpoint này ổn định lâu dài trước khi FE đổi.

---

## B13. Khung giờ DB ↔ app và `01_identity_db.sql` lỗi thời (phát hiện 05/12/2026)

Hai việc thuộc BE, ghi lại từ đợt kiểm luồng reset mật khẩu trên MySQL UTC (IdentityService chạy
thật, schema tạm, không đụng dữ liệu thật):

- **Múi giờ phiên DB phải khớp múi giờ của driver.** Khi MySQL chạy UTC
  (`--default-time-zone='+00:00'`, mặc định của RDS/container) mà app chạy
  `-Duser.timezone=Asia/Ho_Chi_Minh` và `DB_URL` không đặt `serverTimezone`, driver ghi `DATETIME`
  theo +07 còn `CURRENT_TIMESTAMP`/`NOW()` trả UTC: cùng một sự kiện nằm ở hai khung giờ
  (`audit_log.created_at` 14:47 vs `password_reset_token.used_at` 21:47).
  **Đã chốt 05/12/2026 (FE sửa, không đổi code Java):** mọi `DB_URL` mang
  `connectionTimeZone=%2B07:00&forceConnectionTimeZoneToSession=true` — `docker-compose.yml`,
  `docs/phase-1/e2e/run-services.sh`, `scripts/start-all-in-one.ps1`, ví dụ trong `README.md`; compose
  thêm `TZ: Asia/Ho_Chi_Minh`. Đo trên MySQL UTC: trước **25 199 giây** lệch, sau **0 giây**.
  Lưu ý cho BE: `serverTimezone=Asia/Ho_Chi_Minh` một mình **không đủ** (session vẫn UTC), còn
  `forceConnectionTimeZoneToSession` + **tên vùng** thì lỗi `Unknown or incorrect time zone` nếu
  server chưa nạp `mysql.time_zone_name` → dùng **offset số** `%2B07:00`.
- **Đã sửa 05/12/2026 (code IdentityService):** `AuthService` (ghi `last_login_at`) và
  `RefreshTokenService` (`issued_at`/`expires_at`/`revoked_at`) chuyển sang `com.mems.util.AppTime`
  (+07 cố định) thay `LocalDateTime.now(ZoneOffset.UTC)`. Đo lại trên stack: `last_login_at`,
  `issued_at`, `updated_at` lệch **0 giây**, `POST /auth/refresh` → 200. `grep` toàn `backend/`
  không còn chỗ nào khác ghi UTC tường minh. Quy ước cho các service khác: cột `DATETIME` do app
  ghi phải cùng khung +07 với `DEFAULT CURRENT_TIMESTAMP`. Token phát hành trước bản sửa hết hạn
  sớm tối đa 7 giờ (TTL 7 ngày) — không cần migrate dữ liệu.
- **`01_identity_db.sql` ở root không dựng nổi IdentityService:** file chỉ có 13 bảng, thiếu cột
  `allowed_scopes` (và các cột/bảng của migration sau), nên `IdentityDataInitializer` chết ngay khi
  khởi động với `Unknown column 'allowed_scopes' in 'field list'`. Cài mới hiện phải dùng `db.sql`
  (62 bảng) hoặc clone cấu trúc từ schema e2e (`mysqldump --no-data mems_e2e_identity_db`).

## B14. Sự cố thiết bị: BE trả tên người báo/người xử lý = null (phát hiện 12/12/2026)

`IssueResponse` có `reportedByName`, `assignedByName`, `resolvedByName` (xem
`backend/FacilityService/src/main/java/com/mems/dto/IssueResponse.java`), nhưng khi người báo là
**học sinh** thì BE trả `reportedByName: null` và `resolvedByName: null`. Cùng bản ghi đó,
người xử lý là nhân viên CSVC lại có tên.

Đo trên stack thật ngày 12/12/2026 (`GET /api/departments/{id}/facilities/issues`, tài khoản
`owner_5e0928`, DB e2e):

```json
{"reportedBy": "e0c96338-…", "reportedByName": null,
 "assignedTo": "5249c9ed-…", "assignedByName": "Nguyen Van CSVC",
 "resolvedBy": "e0c96338-…", "resolvedByName": null}
```

- Nguyên nhân (đoán theo kết quả, **cần BE xác nhận**): bước tra tên chỉ phủ tài khoản có hồ sơ
  nhân viên trong PeopleService, không tra `people.student` và tài khoản OWNER.
- Hệ quả ở FE: màn **Sự cố thiết bị** và **Lịch sử thiết bị** hiện "Chưa rõ tên" ở cột Người báo /
  Người xử lý. FE giữ nguyên fallback vì contract cho phép null, không tự đoán tên.
- Đề nghị: mở rộng tra tên cho mọi `account.id` (học sinh, giáo viên, owner), hoặc trả thêm
  `reportedByLabel` đã format. Ảnh kiểm: `ui-issues.png` (12/12/2026 08:32, cột Người báo).

## Ghi chú cho BE

- Đã **có** và FE đang dùng được: `/users/me/approval-capabilities`,
  `/users/me/approval-inbox`, `transfer-requests/{id}/steps/{step}/approve|reject`,
  `resignation-requests/{id}/approve|reject`, `classes/{id}/close-requests|cancel-requests` (duyệt/từ chối),
  `reason` khi từ chối/tạm ngưng/kích hoạt tổ chức,
  `is_core` trong module, `PUT /organizations/{id}/modules`, `/internal/notifications`,
  `class_student` (ghi danh/chuyển lớp), `subject`/`curriculum`,
  `schedules/drafts` (nháp → xác nhận), `room-suggestions`, `impacts`.
- Khi sửa bất kỳ mục nào ở trên, cập nhật `docs/api.md`/`docs/phase-1/api-contract.md` và báo
  FE để đồng bộ type trong `frontend/src/features/**`.

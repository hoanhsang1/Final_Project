# Design: Gộp FE Astryx với BE `test/all-in-one`

- Ngày: 2026-11-28
- Trạng thái: **chờ phê duyệt**
- Nhánh làm việc hiện tại: `chore/role-page-gaps-20261127` @ `ec1ea98`
- Nhánh dự kiến: `feat/combine-fe-be-all-in-one-20261128` (tách từ `ec1ea98`, **không** đẩy `origin/main`)

## 1. Mục tiêu

Tạo một dự án chạy được trong một repo: giữ nguyên toàn bộ frontend Astryx hiện tại, thay toàn bộ backend bằng backend từ `origin/test/all-in-one`. Kết quả phải đăng nhập được, dùng được các trang lịch/cơ sở vật chất và chạy lại được bộ kiểm chứng 25 use-case trước đó (với account/dữ liệu mới).

## 2. Quyết định đã chốt với người dùng

| Quyết định | Lựa chọn |
|---|---|
| Cách gộp | **Cách 1**: thay `backend/` bằng `test/all-in-one`, giữ `frontend/` nguyên vẹn |
| Vị trí | **Nhánh mới** từ HEAD hiện tại, không đụng nhánh `chore/role-page-gaps-20261127` |
| Commit BE `3e1fa1b` | Vẫn còn trong lịch sử nhánh mới, nhưng nội dung bị bản all-in-one thay thế; không port riêng |
| Tài khoản test | Dùng account của all-in-one (`e2e_owner` / `Sample@123456`, `e2e_teacher1`, `e2e_student`), không dùng `demo_owner` cũ |
| Ghi db/sql | Dùng `db.sql`, `.env.example`, `frontend/.env.example`, `docs/phase-1/**` từ all-in-one làm nguồn chuẩn; file SQL số `01…10` và `mems.sql` của nhánh cũ giữ lại chỉ để tham khảo |
| Phạm vi sửa BE | Nếu smoke test phát hiện lỗi, sửa ngay trên nhánh gộp (quyết định "không sửa BE" chỉ áp dụng cho vòng ghi nhận lỗi cũ) |

## 3. Phạm vi

**Làm:**
- Tạo nhánh mới từ `ec1ea98`.
- Thay toàn bộ cây `backend/` bằng `origin/test/all-in-one:backend/` (gồm gateway, Identity, People, Schedule, Facility, Eureka).
- Đồng bộ các file hạ tầng phía BE: `db.sql`, `.env.example`, `frontend/.env.example`, `docs/phase-1/**`, `README.md` gốc từ all-in-one.
- Giữ nguyên tuyệt đối `frontend/src/**`, `frontend/package.json`, `frontend/vite.config.ts`, `frontend/vitest.config.ts` và 4 commit FE đã push.
- Chạy verify FE, build BE, smoke runtime, cập nhật script 25 case và bộ ảnh.

**Không làm:**
- Không copy FE từ `origin/main` hoặc từ `test/all-in-one`.
- Không đổi contract FE (`/api/v1/auth/login`, `/api/departments/{id}/schedules/**`, `/api/departments/{id}/facilities/**`).
- Không bấm "Xác nhận xếp lịch" (`dryRun=false`), không thao tác ghi DB từ UI trong lúc test.
- Không đẩy `origin/main`; chỉ push nhánh gộp sau khi được yêu cầu.

## 4. Đối chiếu contract (đã kiểm tra tĩnh)

| Thành phần | FE hiện tại | BE `test/all-in-one` | Kết luận |
|---|---|---|---|
| Đăng nhập | `POST /api/v1/auth/login`, body `{username,password}`, nhận `{accessToken,refreshToken,tokenType,expiresIn}` | `AuthController` cùng route, `LoginResponse` cùng 4 field | Khớp |
| JWT | FE đọc `roles`, `permissions`, `permissionScopes`, `delegatedPermissions`, `permissionsStale`, `orgId`, `mustChangePassword` | `JwtService` ghi đủ các claim trên | Khớp |
| Mã quyền | FE có alias 2 chiều dotted ↔ UPPERCASE (`schedule.*`, `facility.*`, `class.*`…) | `Actor` dùng mã lowercase (`schedule.create`, `schedule.view`, `owner()` bypass `ROLE_OWNER`) | Khớp nhờ alias FE |
| Lịch | `ScheduleItem`, `SchedulePayload` | `ScheduleResponse` có `teacherName`, `roomCode`, `subjectName` | Khớp (FE optional field) |
| Auto-schedule | `POST /api/departments/{id}/schedules/auto-generate?dryRun=…`, payload `classIds/dateFrom/dateTo/slots/sessionDays` (+ `sessionsPerWeek`, `sessionMinutes` khi nhập tay) | `AutoScheduleRequest` nhận 5 field đầu; `AutoScheduleResult` = `scheduled/unscheduled/summary` | Khớp; cần xác nhận Jackson bỏ qua 2 field thừa khi chạy thật |
| Facility | `/api/departments/{id}/facilities/{rooms,equipment,issues}` | Gateway `facility-department-api` + `DepartmentFacilityController` | Khớp |
| Room suggestions / impacts | FE gọi `/room-suggestions`, `/impacts` | `DepartmentScheduleController` có 2 endpoint này | Khớp |
| Port dev | FE đọc `VITE_API_TARGET`, mặc định `127.0.0.1:8080` | Script e2e chạy gateway `9080` (isolated) hoặc `9180` (org DEMO) | Chạy FE với `VITE_API_TARGET=http://127.0.0.1:9080`; **không sửa vite.config.ts** |

## 5. Kiến trúc sau gộp

```text
FE Astryx (5173, VITE_API_TARGET=http://127.0.0.1:9080)
        │  proxy /api, /api/v1, /departments, /permissions …
        ▼
APIGateway (9080) ── Identity (9081) ── People (9082)
        │                    ├─ Schedule (9083)
        └────────────────────┴─ Facility (9084)
MySQL: 4 schema `mems_e2e_*` (clone từ schema live, không đụng dữ liệu thật)
```

Luồng kiểm chứng: `e2e_owner` đăng nhập → chọn org "E2E Xep lich" → xem lịch/phòng → gọi dry-run auto-schedule → chụp màn hình. Không gọi xác nhận, không ghi DB từ ứng dụng.

## 6. Kế hoạch thực hiện (theo slice)

1. **Slice 1 — tạo nhánh & thay BE:** `git switch -c feat/combine-fe-be-all-in-one-20261128`, checkout `backend/` + file hạ tầng từ `origin/test/all-in-one`. Kiểm tra `git diff --stat` để chứng minh `frontend/src` không đổi.
2. **Slice 2 — verify tĩnh:** chạy `npx vitest run`, `npm run lint`, `npx tsc -b --pretty false`; build 5 service BE bằng Maven (`-o -DskipTests package`). Nếu lỗi do contract, sửa ở nhánh gộp.
3. **Slice 3 — chuẩn bị runtime:** tạo `.env` từ `.env.example`, clone 4 schema `mems_e2e_*`, build jar, bật 5 service cổng 9080–9084. Windows dùng script PowerShell tương đương `docs/phase-1/e2e/run-services.sh` (script bash chỉ dùng được nếu có Git Bash).
4. **Slice 4 — smoke & 25 use-case:** cập nhật script `C:\Users\night\AppData\Local\Temp\opencode\be-runtime\use-case-schedule-full.mjs` đổi account/departmentId/classId sang dữ liệu e2e; chạy FE `npm run dev` với `VITE_API_TARGET=http://127.0.0.1:9080`. Auto-schedule **chỉ `dryRun=true`**. Chụp ảnh mọi case kể cả blocked/fail.
5. **Slice 5 — bàn giao:** cập nhật `README-ảnh.md`, tắt hết service, báo kết quả, commit/push nhánh gộp khi user yêu cầu.

## 7. Kiểm chứng chấp nhận

- [ ] Nhánh mới tách từ `ec1ea98`; `git diff ec1ea98 -- frontend/` trống.
- [ ] `backend/` khớp `origin/test/all-in-one:backend/` (không còn file BE của nhánh cũ).
- [ ] FE: 63 file / 517 test PASS, lint exit 0, tsc exit 0.
- [ ] BE: 5 service (Identity, People, Schedule, Facility, Gateway) build/package thành công.
- [ ] Runtime: login `e2e_owner` qua gateway 9080 thành công; các endpoint lịch/facility trả 200 hoặc lỗi nghiệp vụ có ý nghĩa (không 404 route, không 403 do thiếu alias).
- [ ] 25 use-case: 0 FAIL. Các case trước đây BLOCKED (`room-suggestions`, `impacts`, lịch GV/HS, facility gateway) phải chuyển sang PASS nếu BE all-in-one hoạt động đúng; nếu vẫn blocked, ghi rõ lý do và sửa trên nhánh gộp.
- [ ] Không có thao tác ghi DB từ UI; auto-schedule chỉ dry-run.
- [ ] Ảnh chụp + index ảnh được cập nhật.
- [ ] Không push `origin/main`.

## 8. Rủi ro & giảm thiểu

| Rủi ro | Giảm thiểu |
|---|---|
| BE all-in-one mới chỉ đọc tĩnh, chưa chạy thật | Slice 3/4 bắt buộc smoke trước khi báo hoàn thành |
| 2 field payload thừa (`sessionsPerWeek`, `sessionMinutes`) bị Jackson từ chối | Nếu 400, thêm cấu hình bỏ qua unknown property hoặc đưa 2 field vào DTO trên nhánh gộp |
| DB/account khác nên script 25 case cũ chạy sai | Đổi account + lấy id thật từ seed; không dùng id cũ `965f9d17…`, `9f05ed1c…` |
| Script chạy service là bash, máy Windows | Dùng PowerShell script đã có trong temp, sửa cổng/env cho 9080–9084 |
| Mất nội dung BE `3e1fa1b` | Cố ý theo lựa chọn Cách 1; commit vẫn trong lịch sử để đối chiếu/rollback |
| FE mock test cũ lệch response thật | Chạy lại toàn bộ vitest; chỉ chỉnh test khi BE trả field đúng contract mới |

## 9. Rollback

Vì nhánh gộp là nhánh mới, rollback đơn giản: `git switch chore/role-page-gaps-20261127` (working tree nhánh cũ không bị đụng). Nếu đã push nhánh gộp và cần hủy, xóa nhánh remote đó — không ảnh hưởng `origin/main` hay nhánh cũ.

## 10. Cần phê duyệt

Mình cần bạn xác nhận đặc tả này trước khi bắt đầu Slice 1. Nếu bạn muốn đổi tên nhánh, giữ thêm file SQL cũ theo cách khác, hoặc nới phạm vi smoke (ví dụ cho phép xác nhận lịch thật trên schema cách ly), nói rõ để mình cập nhật doc trước khi code.

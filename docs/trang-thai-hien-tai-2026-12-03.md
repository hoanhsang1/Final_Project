# Trạng thái hiện tại MEMS — snapshot 2026-12-03 (cập nhật 2026-12-07)

> Đây là **điểm tham chiếu trạng thái hiện tại**. `trang-thai-hien-tai-2026-12-01.md` và
> `trang-thai-hien-tai-2026-11-26.md` là snapshot lịch sử; khi mâu thuẫn, **file này thắng**.
> Phạm vi làm việc ban đầu: **chỉ Frontend** (xem `AGENTS.md`). Người dùng đã cho phép sửa
> backend trong đợt 04/12 để gỡ 2 điểm chặn (xem mục 2).

## 1. Git & working copy

| Mục | Giá trị |
|---|---|
| Nhánh | `feat/combine-fe-be-all-in-one-20261128` |
| HEAD code | `b4617b9 docs: bo not sample_teacher khoi bang tai khoan README muc 9` |
| Remote | `origin/feat/combine-fe-be-all-in-one-20261128` |
| Working tree | **chưa sạch** — 1 file sửa chưa commit: `docs/phase-1/e2e/e2e-fixtures.sql` (gán role `STAFF` cho cả 2 giáo vụ, vá lỗi dựng DB trắng 11/12). Xem §1.2 |

6 commit của đợt này:

| Commit | Nội dung |
|---|---|
| `e1017a9` | Trang chủ theo phiên, logo bấm được, người đã đăng nhập không bị đưa về form đăng nhập |
| `7b5bca1` | Lịch/nháp lịch thân thiện: ngày VN, tên lớp–môn, khối tĩnh khi chỉ xem |
| `f2fecb1` | CSVC: chọn thiết bị theo tên, xác nhận thao tác học vụ |
| `aeaa25b` | Thống nhất ngày giờ theo giờ Việt Nam, empty state có hành động |
| `4b0289f` | Màn Đăng ký bỏ chữ "module", cập nhật snapshot trạng thái |
| `6534074` | BE: forgot/reset password + `fullName`; FE dùng tên nhân viên |

### 1.1 Commit đợt 06/12 (e2e)

| Commit | Nội dung |
|---|---|
| `a9e0aba` | `test(fe)`: hết chập chờn 2 ca `TeachersPage` (dùng chung `userEvent.setup({ delay: null })`, empty state tìm theo heading) — 13/13 pass, không nới assertion |
| `6b77b53` | `test(e2e)`: seed JWT Sprint 4 sang role `STAFF` (trước là `OWNER` nên `AcademicGuard` chặn `/dao-tao`); sửa 2 chỗ lệch UI (`DD/MM/YYYY HH:mm`, nhãn "Huỷ lớp") |
| `bb6b0fd` | `test(e2e)`: scope locator theo vùng hiển thị (toast `region "Notifications"`, heading EmptyState, ô bảng, ô lỗi trường) vì Astryx nhân bản câu thông báo sang live-region; bỏ đuôi lặp tên màn ở `aria-label` thẻ Tổng quan |
| `75dbec2` | `test(e2e)`: "Xem" trong bảng là link, ô "Tổ chức" là trigger dạng nút, dialog chưa lưu là `alertdialog`, nút thoát 404 là "Về trang chủ" |
| `45dbb40` | `test(e2e)`: chính sách mật khẩu 12 ký tự, phân trang không còn "Tổng N tổ chức", skip-link kiểm bằng `boundingBox`, 403/404 đổi sang nhãn tiếng Việt |

### 1.2 Thay đổi đợt rà soát (đã commit tới `b4617b9`; 11/12 còn 1 file fixture)

| Nhóm | Nội dung |
|---|---|
| `docs/phase-1/e2e/bootstrap-e2e.sh`, `e2e-fixtures.sql` | Dựng lại 8 schema e2e bằng một lệnh; fixture role/permission + giáo vụ cho cả 2 tổ chức (ScheduleService chặn role OWNER). **11/12:** gán thêm role `STAFF` cho `e2e_giao_vu` (trước chỉ có `e2e2_staff`) — thiếu `STAFF` thì token không có `class.view`/`student.view`, `GET /api/classes` 403 dù login 200 |
| `docs/phase-1/e2e/results/` | Bằng chứng T1–T14 **11/12: 35/35 PASS** trên DB dựng lại từ đầu; các mốc trước 07/12 35/35, 06/12 33/35 |
| `backend/ScheduleService` — `ScheduleDraftService.java` | Sửa câu fallback khi lớp đã đủ buổi: "Không còn buổi học nào cần xếp cho lớp đã chọn trong khoảng ngày này" (câu cũ nói sai là thiếu môn) |
| `ScheduleDraftServiceTest.java` | Thêm test lớp đã đủ buổi → `VALIDATION_ERROR`, không tạo `schedule_draft`; **13/13 test** của lớp PASS (07/12) |
| `frontend/e2e/*.spec.ts`, `tsconfig.e2e.json` | Siết assertion (`exact`, phạm vi live-region/bảng/dialog), không nới lỏng ca nào |
| `frontend/e2e/real-api.e2e.ts`, `playwright.real.config.ts` | 7 ca chạy **API thật** (không `page.route`), tách khỏi bộ mock; preview **5173** (gateway chỉ cho origin này), chạy tay vì máy không có `npm` trong PATH — **7/7 PASS (07/12 và 11/12)** |
| `docs/api.md`, `truy-vet-srs-fe-test.md` | D-32/D-33 đánh dấu đã có (04/12), mã lỗi + chính sách mật khẩu 12 ký tự/72 byte, thiếu SMTP |

## 2. Kiểm chứng Frontend (đo lại 06–07/12)

Node portable `C:/Users/night/AppData/Local/Temp/node-v22.20.0-win-x64/node.exe` (v22.20.0),
chạy trong `frontend/`:

| Lệnh | Kết quả |
|---|---|
| `node_modules/typescript/bin/tsc -b --pretty false` | EXIT 0 |
| `node_modules/eslint/bin/eslint.js .` | EXIT 0 |
| `node_modules/vitest/vitest.mjs run --maxWorkers=2` | **82 file / 713 test pass** (chạy lại 11/12, EXIT 0) |
| `@playwright/test` — 126 ca e2e (mock API, bản build `vite preview`) | **126/126 pass** (chạy lại 11/12, EXIT 0; chạy trên preview 4173 bật tay vì `npm run build` của webServer lỗi trên máy này) — chi tiết `phase-1/e2e-report.md` §11 |

Đây là unit/component với mock — **không phải** integration.

E2E **API thật** (MySQL 8.0.44 + 5 service native 9080–9084, schema `mems_e2e_*`, không mock):
**T1–T14 = 35/35 check PASS**, EXIT 0 (chạy lại **11/12 trên DB trắng**) — chi tiết `docs/phase-1/e2e-report.md` §2.
Bộ Playwright **API thật** `e2e/real-api.e2e.ts`: **7/7 PASS** trên cùng DB (11/12) — §10.1 của báo cáo đó.
Backend `ScheduleService`: **122/122 test PASS** (11/12).

### Kiểm chứng Backend đợt 04/12 (được phép sửa BE)

| Module | Lệnh | Kết quả |
|---|---|---|
| IdentityService (toàn bộ) | `mvnw -o -B test` | **98/98 test pass** (đo lại 07/12) |
| PeopleService (liên quan) | `mvnw -o -B -Dtest=EffectivePermissionControllerTest,MemberServiceOffboardingTest,ResignationServiceTest,TransferServiceTest test` | **32/32 test pass** |
| PeopleService (toàn bộ) | `mvnw -o -B test` | **399/399 test pass** (đo lại 07/12) |

3 lỗi từng đỏ trong full suite PeopleService — `OutboxEventRepositoryTest.appendStoresPendingEvent`,
`DelegationExpiryTest.marksOnlyOverdueActiveDelegations`,
`DefaultPositionSeederTest.seedsDefaultsForNewOrganization` — đã chạy lại trên baseline sạch
(`git stash`) và **fail y hệt**, nên không phải hồi quy của đợt 04/12. **Cập nhật 2026-12-05: cả 3 lỗi
đã sửa** (mốc ngày cố định trong test + số quyền cũ 50→52) → full suite **399/399**; xem nhật ký §7.

JDK portable `C:/Users/night/AppData/Local/Temp/opencode/be-runtime/jdk-21.0.13.1+2`.
Đây là unit test với `JdbcTemplate` mock — **chưa chạy DB/E2E thật** cho luồng forgot/reset.
Chưa gọi API ghi dữ liệu thật; `auto-generate` không nằm trong đợt này.

**E2E thật đã chạy 03/12** (MySQL 3306 + 5 service BE + Vite 5173, schema `mems_e2e_*`,
không mock): kiểm bằng trình duyệt theo từng vai trò, gồm cả 7 màn `/quan-tri` sau khi bật
`SUPER_ADMIN_BOOTSTRAP_*`. Kết quả chi tiết ở mục 4.

## 3. Phần đã xong (FE)

Giữ nguyên các mục của snapshot 12-01 (Sprint 1–4, P4 xếp lịch, D2–D5, RBAC), cộng thêm:

- **04/12 — trang chủ & điều hướng**: thêm `/trang-chu` (route `/` cũng theo phiên); mọi vai trò
  đăng nhập đều có đường về trang chủ, logo trên thanh trên bấm được; tài khoản không có khu vực
  nào thấy màn giải thích + **Đăng xuất** thay vì trang trắng (`landing.ts` tách
  `areaPathFor`/`landingPathFor`); thêm trang 404 tiếng Việt.
- **04/12 — nháp lịch & lịch**: khoảng ngày/trạng thái có nhãn, tra tên lớp–môn thay mã; lỗi khi
  sửa nháp hiện ngay trong hộp thoại; lưới lịch chỉ đọc là khối tĩnh (`role="group"`), có nhãn
  "Đã hủy"; bỏ fallback hiện UUID; "Thêm buổi học" tắt khi thiếu phòng ban; cảnh báo khi tắt
  "Tự động xếp".
- **04/12 — học vụ**: xác nhận trước khi đổi trạng thái chương trình và trước khi gỡ học sinh
  khỏi lớp; chương trình hiện tên môn thay mã; CSVC chọn thiết bị theo tên (không bắt gõ ID),
  bỏ ô URL ảnh; khối "Tìm phòng" chỉ hiện khi có quyền `schedule.create`.
- **04/12 — ngày giờ & empty state**: `format.ts` ghim `Asia/Ho_Chi_Minh` cho mốc có kèm múi giờ
  (chuỗi không kèm múi giờ giữ giờ địa phương của trường); chuông thông báo dùng `formatDateTime`;
  empty state Chương trình/Giáo viên/Phòng–Thiết bị có nút hành động, khi đang lọc thì hiện
  "Không có … khớp bộ lọc." + **Xoá bộ lọc**; màn Đăng ký đổi chữ "module" thành "chức năng"
  cho người không kỹ thuật.
- **04/12 — nhận tên nhân viên từ BE**: `MemberResponse` trả thêm `fullName` (join `staff_profile`
  trong `MemberRepository.require`); FE ưu tiên họ tên → tên đăng nhập → mã rút gọn, dùng cho cả
  `aria-label` và hộp xác nhận gỡ nhân viên; hộp mật khẩu tạm hiện đúng tên đăng nhập.
- **04/12 — forgot/reset password tự phục vụ**: IdentityService có `POST /auth/forgot-password`
  (202 trung tính, chống dò email, giới hạn 5 yêu cầu/15 phút theo email+IP) và
  `POST /auth/reset-password` (204; lưu SHA-256 token, TTL 30 phút, dùng một lần, thu hồi phiên
  cũ). Chưa có SMTP → mặc định ghi link vào log; cờ `PASSWORD_RESET_EXPOSE_TOKEN=true` chỉ cho
  môi trường dev. Xem `yeu-cau-be-con-thieu.md` B1.
- **02/12 — rà soát "người dùng thật"**: form "Thêm/Sửa buổi học" chọn ngày bằng lịch và giờ
  bằng danh sách (không nhập chuỗi ISO/mã); form nháp lịch dùng `Selector` thay vì gõ mã;
  4 guard (`AdminGuard`, `OwnerGuard`, `AcademicGuard`, `FacilityGuard`) điều hướng về đúng
  trang chủ của vai trò; menu `/dao-tao` lấy từ `getAcademicConsoleMenu`; chuông thông báo có
  trạng thái lỗi + "Thử lại"; modal đổi mật khẩu tạm có nút **Đăng xuất** (không kẹt người
  dùng); lọc câu tiếng Anh lọt từ BE (`isVietnameseText`); CSVC/Sự cố/Impacts dùng `Selector`
  + nhãn trạng thái tiếng Việt; `STUDENT_STATUS_LABEL`; xác nhận trước khi đổi trạng thái môn
  và trước khi bỏ môn khỏi lớp.
- **03/12 — định dạng ngày giờ**: một helper `features/platform/format.ts` → `formatDateTime`
  (`DD/MM/YYYY HH:mm`, thiếu/hỏng → `—`, nhận cả epoch). 7 màn `/quan-tri` + `ModuleConfigPanel`
  dùng helper; `sprint4/labels.ts` re-export để không phá call-site cũ. Chi tiết:
  `ui-conventions.md` §5.3.
- **03/12 — trạng thái rỗng khi lọc** (Lớp học, Môn học, Học sinh): đang lọc mà không khớp thì
  câu là "Không có … khớp bộ lọc." + nút **Xoá bộ lọc**, không còn "Chưa có …" gây hiểu là mất
  dữ liệu. Chi tiết: `ui-conventions.md` §5.1.
- **03/12 — chính tả**: thống nhất **"Huỷ"** (trước đó 17 chỗ "Huỷ" / 5 chỗ "Hủy").
- **03/12 — cổng mật khẩu tạm**: `RootLayout` không render màn phía sau khi
  `mustChangePassword` bật (trước đó màn tự gọi API, BE trả 403 `PASSWORD_CHANGE_REQUIRED` và
  người dùng thấy "Kiểm tra kết nối máy chủ rồi thử lại"). Có test hồi quy trong
  `router.test.tsx`.
- **03/12 — câu lỗi tải dữ liệu**: helper `features/platform/loadError.ts` →
  `describeLoadError(error)` dịch theo mã nghiệp vụ rồi HTTP status; thay 8 chỗ hard-code
  "Kiểm tra kết nối máy chủ rồi thử lại" (Accounts, AllOrganizations, PendingOrganizations,
  ModuleCatalog, Overview, AccountDetail, OrganizationDetail, AuditLogTable). Chi tiết:
  `ui-conventions.md` §5.2.
- **03/12 — trang Lớp**: bỏ nút "Mở lịch nháp" (sai nghiệp vụ + 403 với người chỉ có
  `CLASS_VIEW`), chỉ giữ "Xoá bộ lọc" khi đang lọc; "Xem lịch học" ở Lớp-của-tôi trỏ
  `/dao-tao/lich-cua-toi`.
- `aria-label` của `WeeklyScheduleGrid`/`CompactScheduleGrid` không còn mã trạng thái thô
  (`DRAFT`/`CONFIRMED`).
- **03/12 — 404 "Tính năng đang chờ backend" cho nhật ký**: nhánh này nằm ngay trong
  `components/AuditLogTable` nên cả 3 chỗ dùng bảng (Nhật ký hệ thống, Lịch sử duyệt tổ chức,
  Nhật ký của tài khoản) xử lý giống nhau; bỏ 2 nhánh trùng lặp ở cấp trang. Có test riêng.

## 4. Kiểm thử hộp đen 03/12 (chạy thật, không mock)

Dựng MySQL portable + 5 service BE + Vite, dữ liệu trên schema `mems_e2e_*`. Tài khoản:
`e2e_giao_vu`, `e2e_owner`, `e2e_student`, `e2e_admin` (bootstrap, mật khẩu đã đổi).

| Việc kiểm | Kết quả |
|---|---|
| `/dao-tao/lop-hoc` | 12 lớp, nhãn tiếng Việt, kỳ `30/11/2026 – 31/01/2027` |
| Lọc rác trên Lớp/Môn/Học sinh | "Không có … khớp bộ lọc." + "Xoá bộ lọc" hoạt động (sau khi sửa) |
| `/dao-tao/mon-hoc`, `/dao-tao/hoc-sinh` | 6 môn / 107 học sinh, trạng thái ra chữ, dialog xác nhận đúng |
| Chi tiết lớp 10A | Không lộ `class_student`, `active`, UUID |
| `/dao-tao/lich` | 9 khối buổi, `aria-label` không còn mã trạng thái |
| Owner → `/co-so-vat-chat` | Bảng ra "Phòng máy tính / Đang dùng", 0 enum thô; form có chọn Loại phòng/Trạng thái, picker Ngày + Bắt đầu/Kết thúc; "Tìm phòng" `aria-disabled` khi chưa chọn ngày |
| Học sinh chưa có lớp (tạm xoá ghi danh) | "Bạn chưa được ghi danh vào lớp nào." + **Xem lịch học** → `/dao-tao/lich-cua-toi` |
| `/quan-tri/to-chuc/tat-ca`, `/tai-khoan`, `/tai-khoan/:id` | Ngày `DD/MM/YYYY HH:mm`, **0** chuỗi ISO |
| `/quan-tri/to-chuc/:id`, `/module`, `/nhat-ky` | Nhãn tổ chức/module đọc được; lịch sử duyệt 0 sự kiện (seed trống) |
| Mật khẩu tạm | Chỉ hiện modal, không còn banner lỗi sai nguyên nhân (sau khi sửa) |

Lỗi tìm được và **đã sửa** trong đợt này: xem mục 3 (empty do lọc, "Huỷ"/"Hủy", cổng mật
khẩu tạm, câu lỗi tải dữ liệu).

Cách chạy lại: `docs/huong-dan-test-d2-d5.md` §7.4 (bootstrap SUPER_ADMIN) và §7.6 (hai ca
đặc biệt: cờ mật khẩu tạm, học sinh chưa có lớp).

## 5. Còn thiếu / phụ thuộc BE

Chi tiết + đường dẫn code: [`yeu-cau-be-con-thieu.md`](yeu-cau-be-con-thieu.md).

Tóm tắt: **email thật** cho mật khẩu tạm/duyệt tổ chức/link reset (B1 đã có endpoint, B2 vẫn thiếu
kênh gửi), `gender`/`version` của học sinh, lịch sử trạng thái thiết bị, báo cáo/dashboard (ngoài
phase 1), script `07_*.sql` lỗi DDL, `db.sql` chưa gồm migration 51–59, `PUT /schedules/{id}` bỏ
qua `teacherName`.

Nợ FE đã biết (chưa sửa):
- Chọn phòng trống chỉ tìm trong **một ngày** (trước đây nhập 2 mốc ISO) — cần chốt lại nếu
  nghiệp vụ cần tìm nhiều ngày.

## 6. Tài liệu cần đọc

| File | Nội dung |
|---|---|
| `AGENTS.md` | Rule làm việc (FE-only, stack, UI, verify) |
| `docs/ui-conventions.md` | Quy ước UI v2 (token, 5 state, BR-04/08, NFR-REL-001, §5.1–5.3) |
| `docs/huong-dan-test-d2-d5.md` | Chạy e2e DB cách ly, tài khoản, kịch bản test tay (§7.4, §7.6) |
| `docs/truy-vet-srs-fe-test.md` | Bảng truy vết SRS ↔ route ↔ file test ↔ trạng thái |
| `docs/kich-ban-demo.md` | Kịch bản demo 12 phút theo vai trò |
| `docs/scope-can-chot-xep-lich.md` | Quyết định D1/D7–D11/S1–S7 cho xếp lịch |
| `docs/scope-backlog-2026-11-28.md` | Trạng thái D1–D6 |
| `docs/yeu-cau-be-con-thieu.md` | Việc BE cần làm để FE hoàn thiện |
| `docs/adr/0001–0004` | Astryx thay antd, gateway StripPrefix, multi-DB soft reference, dryRun |

## 7. Nhật ký

- **2026-12-06 (e2e Playwright)**: đưa bộ 125 ca e2e từ **65 xanh / 60 đỏ** về **125/125** qua 4 đợt,
  mỗi đợt chạy lại toàn suite để lấy tử số thật (65 → 84 → 107 → 116 → 125). Bốn nhóm nguyên nhân,
  tất cả đều là **spec bám UI/helper cũ**, không phải lỗi nghiệp vụ:
  (1) helper JWT Sprint 4 seed `OWNER` trong khi `canAccessAcademicArea()` cố ý chặn OWNER khỏi
  `/dao-tao` → đổi seed sang `STAFF`;
  (2) Astryx nhân bản thông báo sang live-region (`role="status"`/`alert`) nên `getByText` khớp 2
  phần tử hoặc `.first()` trúng bản ẩn → thêm `toast()` helper + scope theo heading/ô bảng/ô lỗi;
  (3) locator lệch UI: "Xem" là link, ô "Tổ chức" là trigger dạng nút, hộp thoại chưa lưu là
  `alertdialog`, `StatusScreen` đổi mã HTTP thành nhãn tiếng Việt;
  (4) chính sách mật khẩu 8 → 12 ký tự, phân trang bỏ "Tổng N tổ chức", skip-link `position: fixed`.
  Phạm vi: chỉ `frontend/e2e/*` + **một dòng** `aria-label` của `OverviewPage`; không đổi logic phân
  quyền/API/BE. `tsc -b` + `eslint .` EXIT 0, vitest **82 file / 713 test** pass. Chưa push.
  - *Rà soát lại cùng ngày*: siết các chỗ đã nới — lỗi ô nhập đòi thêm `aria-invalid="true"`
    trên chính ô (trước đó `.first()` chỉ cần câu chữ tồn tại ở đâu đó), tag trạng thái đổi từ
    `.first()` sang `toHaveCount` đúng số dòng + `exact` (tránh khớp lẫn nút "Vô hiệu hoá …"),
    và thêm **CL-06b** phủ đúng luật "OWNER bị chặn khỏi `/dao-tao`" mà helper `STAFF` đã che mất.
    Bỏ assert CSS `position` của skip link và `filter({ visible: true })` thừa. Kết quả **126/126**.
- **2026-12-05 (sửa BE được phép)**: sửa 3 test hỏng theo thời gian của PeopleService (ghim ngày
  2026-11 và đếm 50 quyền trong khi seeder có 52) → **399/399**; `PasswordResetService` so hạn token
  bằng mốc thời gian của app thay vì `NOW()` (DB chạy UTC thì lệch 7 giờ); audit `LOGIN_FAILED` ghi ở
  `PROPAGATION_REQUIRES_NEW` để không bị rollback cùng transaction đăng nhập → Identity **98/98**;
  câu gợi ý lớp học ở trang cá nhân tách theo vai trò (`tsc`/`eslint` EXIT 0, SelfHome 4/4).
  Kiểm thật trên MySQL UTC (`--default-time-zone='+00:00'`, JVM +07, schema tạm, không đụng schema
  e2e/thật): token hết hạn 5 giây → 400, token còn hạn → 204, dùng lại token → 400, dòng
  `LOGIN_FAILED` vẫn còn sau khi login trả 401. Chốt luôn ràng buộc múi giờ: mọi `DB_URL` mang
  `connectionTimeZone=%2B07:00&forceConnectionTimeZoneToSession=true` (compose + `run-services.sh` +
  `start-all-in-one.ps1` + README, compose thêm `TZ: Asia/Ho_Chi_Minh`) — đo lại trên MySQL UTC:
  trước lệch 25 199 giây, sau **0 giây**. Đồng bộ nốt mốc thời gian phía code: thêm
  `com.mems.util.AppTime` (+07 cố định) thay `LocalDateTime.now(ZoneOffset.UTC)` ở `AuthService`
  (`last_login_at`) và `RefreshTokenService` (`issued_at`/`expires_at`/`revoked_at`); đo trên stack
  đang chạy: hai cột app ghi và `updated_at` lệch **0 giây**, `expires_at` đúng 7 ngày, `POST
  /auth/refresh` → 200, Identity **98/98**. Chưa push. Còn chuyển BE: `01_identity_db.sql` lỗi
  thời — xem `yeu-cau-be-con-thieu.md` B13.
- **2026-12-04 (sửa BE được phép)**: `MemberResponse.fullName` + FE dùng tên nhân viên;
  `PasswordResetService`/`PasswordController` + 2 endpoint công khai + rate limit + log link;
  thêm `PasswordResetServiceTest` (9 test). Verify: Identity 93/93, People liên quan 32/32
  (full suite 396/399 — 3 lỗi có sẵn đã xác nhận trên baseline), FE `tsc`/`eslint` EXIT 0,
  81 file / 705 test. Chưa push.
- **2026-12-04 (rà soát "người dùng thật", 4 lô)**: (1) trang chủ theo phiên + 404 + logo bấm
  được; (2) nháp lịch/lịch hiện ngày VN, tên lớp–môn, khối tĩnh khi chỉ xem; (3) xác nhận thao
  tác học vụ + chọn thiết bị theo tên ở màn Sự cố; (4) `format.ts` ghim `Asia/Ho_Chi_Minh` +
  empty state có hành động. Thêm `features/platform/format.test.ts`. Test: 81 file / 705 test.
- **2026-12-03 (404 nhật ký)**: chuyển nhánh 404 "Tính năng đang chờ backend" vào
  `AuditLogTable` (dùng chung cho 3 chỗ), bỏ bản trùng ở `AuditLogPage`/`OrganizationAuditPage`;
  thêm `AuditLogTable.test.tsx`. Test: 79 file / 694 test.
- **2026-12-03 (review câu lỗi tải dữ liệu)**: rà lại `describeLoadError` bằng mắt mới. Bỏ 3 mã
  bịa không có trong BE (`ACCOUNT_INACTIVE`, `ACCOUNT_LOCKED`, `SESSION_EXPIRED`); sửa lỗi coi
  mọi `status === null` là "mất kết nối" (kể cả `TypeError` hay `undefined`) — giờ chỉ lỗi axios
  hoặc lỗi FE khai báo `status: null` mới nói về kết nối; bỏ vế khẳng định nguyên nhân trong
  câu 404. Test: 78 file / 690 test.
- **2026-12-03 (kiểm thử hộp đen)**: bật bootstrap SUPER_ADMIN, kiểm 7 màn `/quan-tri`; tạo
  tình huống học sinh chưa có lớp để kiểm nút "Xem lịch học". Sửa: cổng mật khẩu tạm
  (`RootLayout` + test), câu lỗi tải dữ liệu dùng chung, empty-do-lọc, chính tả "Huỷ", định dạng
  `DD/MM/YYYY HH:mm` thống nhất một helper. Ghi `ui-conventions.md` §5.1–5.3, `huong-dan-test`
  §7.6. Test: 78 file / 690 test.
- **2026-12-02**: rà soát "người dùng thật" (xem mục 3). Sửa payload thiếu múi giờ khi tạo buổi
  học, dịch `TEACHER_NOT_ASSIGNED`, gỡ B12 bằng `GET /api/teachers/assignable`. Test: 77 file /
  675 test.
- **2026-12-01**: các đợt 2–5 (môn của lớp, cấu hình tiết, nhập lịch, hộp duyệt, quyền hiệu
  lực, audit #8) — chi tiết ở `trang-thai-hien-tai-2026-12-01.md` mục 6.

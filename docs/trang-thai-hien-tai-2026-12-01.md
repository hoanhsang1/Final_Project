# Trạng thái hiện tại MEMS — snapshot 2026-12-01

> ⚠️ **Snapshot lịch sử (01/12/2026).** Nguồn chuẩn hiện tại: 
> [`trang-thai-hien-tai-2026-12-03.md`](trang-thai-hien-tai-2026-12-03.md). File này giữ để
> tra cứu các đợt 01/12; số liệu test và trạng thái working tree bên dưới đã cũ.
> Phạm vi làm việc: **chỉ Frontend** (xem `AGENTS.md`).

## 1. Git & working copy

| Mục | Giá trị |
|---|---|
| Nhánh | `feat/combine-fe-be-all-in-one-20261128` |
| HEAD | `f01d4d2 test(router): cap nhat ki vong owner bi chan /dao-tao` |
| Remote | `origin/feat/combine-fe-be-all-in-one-20261128` (đã push) |
| Working tree | sạch, chỉ còn `frontend/.playwright-cli/` untracked |

## 2. Kiểm chứng Frontend (2026-12-01)

Node portable `C:/Users/night/AppData/Local/Temp/node-v22.20.0-win-x64/node.exe` (v22.20.0),
chạy trong `frontend/`:

| Lệnh | Kết quả |
|---|---|
| `node_modules/typescript/bin/tsc -b --pretty false` | EXIT 0 |
| `node_modules/eslint/bin/eslint.js .` | EXIT 0 |
| `node_modules/vitest/vitest.mjs run --maxWorkers=2` | **77 file / 674 test pass** (trước đợt này: 72 file / 650 test) |

E2E Playwright: **không chạy** trong đợt này (cần 5 service + 4 schema `mems_e2e_*`).

## 3. Phần đã xong (FE)

- **Sprint 1–4**: auth (login/refresh/logout/change-password), admin console (`/quan-tri`),
  owner console (`/to-chuc`), vòng đời lớp + gán giáo viên + duyệt đóng/mở lại.
- **P4 xếp lịch tự động**: `/dao-tao/tu-dong-xep-lich`, nháp (`dryRun=true`) → xem trước →
  xác nhận (`dryRun=false`); bảng tiết 45 phút; nguồn "chương trình" hoặc "nhập tay".
  **Mới 2026-12-01:** chọn **nhiều lớp** trong một lần chạy (`MultiSelector`, payload
  `classIds: string[]`), trước đây chỉ 1 lớp.
- **Lịch**: lịch tuần, lịch gọn 3 buổi, lịch theo giờ, lịch cá nhân GV/HS, buổi bị ảnh hưởng.
- **D2**: môn học + chương trình đào tạo (`/dao-tao/mon-hoc`, `/dao-tao/chuong-trinh-dao-tao`).
- **Mới 2026-12-01 — môn của lớp** (`/dao-tao/lop-hoc/:id/mon-hoc`): bảng môn của lớp,
  thêm/sửa/xoá môn, đặt `sessions_per_week`/`stage_no`/phút mỗi tiết, **áp chương trình**
  (giữ môn nhập tay). `PUT` gửi kèm `version` của **lớp** → xung đột trả 409.
- **Mới 2026-12-01 — cấu hình tiết** (`/dao-tao/cau-hinh-lich`): sửa cả lưới tiết một lần
  (`PUT /schedule-config/time-slots` thay toàn bộ), validate `HH:mm` + `end > start` ở client.
- **Mới 2026-12-01 — nháp lịch bền** (`/dao-tao/lich-nhap?departmentId=…`): tạo nháp theo
  lớp + khoảng ngày, xem lưới tuần (`?week=`), danh sách buổi chưa xếp được, sửa tay một
  buổi (PATCH phòng/giáo viên), xác nhận (409 → hiện đúng buổi lỗi, **không** báo thành công), bỏ nháp.
- **Mới 2026-12-01 — hộp duyệt yêu cầu** (`/dao-tao/duyet-yeu-cau`): ba tab theo đúng thứ BE
  có (điều chuyển phòng ban 4 bước, nghỉ việc, vòng đời lớp đóng/huỷ). Quyền duyệt lấy từ
  `GET /users/me/approval-capabilities` (policy nghiệp vụ, không suy từ mã quyền); danh sách từ
  `GET /users/me/approval-inbox`. Từ chối bắt buộc ghi lý do; duyệt điều chuyển theo từng
  `actionableSteps`. Yêu cầu **đổi lịch** chưa có endpoint — ghi ở B10.
- **Mới 2026-12-01 — quyền hiệu lực** (`/dao-tao/quyen-cua-toi`): đọc
  `GET /users/me/permissions`, hiển thị mã quyền + phạm vi (toàn tổ chức/phòng ban) + dấu uỷ quyền, lọc theo mã.
- **D3**: ghi danh / chuyển lớp qua `class_student` (dialog trên danh sách HS + trong chi tiết lớp).
- **D4**: chuông thông báo in-app trên console shell.
- **D5**: `/auto-generate` mặc định `dryRun=true`; UI không báo thành công khi chưa xác nhận.
- **RBAC**: OWNER chỉ dùng `/to-chuc`, bị chặn khỏi `/dao-tao` (commit `9d9b826` + test `f01d4d2`).
- Self-service: `/dao-tao/trang-ca-nhan`, `lich-cua-toi`, `lop-hoc-cua-toi`, `hoc-sinh/lop-cua-toi`.

## 4. Còn thiếu / phụ thuộc BE

Chi tiết + đường dẫn code: [`yeu-cau-be-con-thieu.md`](yeu-cau-be-con-thieu.md) (bản gửi BE nằm ở
`D:\Đồ án tốt nghiệp\YEU-CAU-BE-CON-THIEU-2026-12-01.md`).

Tóm tắt: forgot/reset password self-service + email, `gender`/`version` của học sinh, lịch sử
trạng thái thiết bị, báo cáo/dashboard (ngoài phase 1), script `07_*.sql` lỗi DDL,
`db.sql` chưa gồm migration 51–59.

## 5. Tài liệu cần đọc

| File | Nội dung |
|---|---|
| `AGENTS.md` | Rule làm việc (FE-only, stack, UI, verify) |
| `docs/ui-conventions.md` | Quy ước UI v2 (Astryx token, 5 state, BR-04/08, NFR-REL-001) |
| `docs/scope-can-chot-xep-lich.md` | Quyết định D1/D7–D11/S1–S7 cho xếp lịch |
| `docs/scope-backlog-2026-11-28.md` | Trạng thái D1–D6 |
| `docs/huong-dan-test-d2-d5.md` | Chạy e2e DB cách ly + kịch bản test tay |
| `docs/truy-vet-srs-fe-test.md` | Bảng truy vết SRS ↔ route ↔ file test ↔ trạng thái |
| `docs/kich-ban-demo.md` | Kịch bản demo 12 phút theo 5 vai trò |
| `docs/yeu-cau-be-con-thieu.md` | Việc BE cần làm để FE hoàn thiện |
| `docs/be-co-tren-nhanh-ma-chua-co-hien-tai-de-lam-fe.md` | Inventory endpoint BE |
| `docs/phase-1/api-contract.md`, `docs/sprint4-fe-handoff.md` | Hợp đồng API |
| `docs/adr/0001–0004` | Astryx thay antd, gateway StripPrefix, multi-DB soft reference, dryRun |

## 6. Nhật ký

- **2026-12-01 (đợt 5 — audit #8)**: rà 46 màn theo 5 trạng thái + BR-04 + BR-08. Sửa:
  BR-04 cho 5 chỗ xoá mềm (học sinh, phòng, thiết bị, chức vụ, buổi học) + bỏ câu "không
  hoàn tác được"; "Gỡ" thay "Xoá" khi gỡ khỏi phòng ban/lớp; "Vô hiệu hoá" thay "Ngừng dùng"
  (môn, CTĐT); sửa lỗi chính tả "Huỳ" → "Huỷ"; thêm `role="status"` cho 3 Banner thành công
  (đăng ký, quên/đặt lại mật khẩu). Kết quả rà ghi ở `ui-conventions.md` mục 14.
- **2026-12-02 (rà soát "người dùng thật")**: form "Thêm buổi học" bỏ chuỗi ISO/mã
  (chọn ngày trên lịch, chọn giờ trong danh sách, chọn giáo viên/phòng/môn theo tên);
  bỏ lối "xem thử theo vai trò" ở trang Đăng nhập; chủ tổ chức vào được Hộp duyệt
  (nhóm menu "Việc của tôi"); màn chặn quyền có nút "Về trang chủ" thay vì "Về trang
  đăng nhập"; "Nháp lịch" đổi tên thành "Nhập lịch"; tab Hộp duyệt ngắn lại và thẻ lịch
  gọn xuống dòng thay vì cắt chữ trên màn hẹp. Khi thử tạo buổi học thật: sửa payload
  gửi thiếu múi giờ (BE nhận `Instant`, trước đó trả 400) và dịch `TEACHER_NOT_ASSIGNED`
  (câu tiếng Anh của BE từng lọt ra giao diện); ghi **B12** — giáo vụ bị 403 khi đọc danh
  sách giáo viên. Đã gỡ bằng `GET /api/teachers/assignable` (quyền `class.assign_teacher`
  mà giáo vụ đang có): tạo được buổi học thật bằng giao diện. Test: 77 file / 675 test.
- **2026-12-01 (đợt 5b — rà lại đợt 5)**: sửa nốt 8 chỗ còn sót: toast "Đã gỡ học sinh khỏi
  lớp", câu xác nhận gỡ nhân viên khỏi phòng ban, "Chức vụ … sẽ bị vô hiệu hoá" (trước đó vẫn
  ghi "sẽ bị xoá"), `ROOM_IN_USE`/`SUBJECT_IN_USE` → "không thể vô hiệu hoá", 3 câu lỗi trong
  `ownerApi.ts` (gỡ hết nhân viên / gỡ chức vụ trước khi vô hiệu hoá / tự gỡ quyền). Gộp câu
  xác nhận vô hiệu hoá buổi vào `scheduleMessages.ts` thay vì viết cứng trong page.
- **2026-12-01 (đợt 4)**: thêm màn "Hộp duyệt yêu cầu" (kèm test); ghi B10 (yêu cầu đổi
  lịch chưa có endpoint). Test: 77 file / 674 test.
- **2026-12-01 (đợt 3)**: thêm màn "Nháp lịch" + "Quyền hiệu lực của tôi" (kèm test);
  cập nhật bảng truy vết. Test: 76 file / 668 test.
- **2026-12-01 (đợt 2)**: thêm màn "Môn của lớp" + "Cấu hình tiết học" (kèm test);
  viết `truy-vet-srs-fe-test.md`, `kich-ban-demo.md`; dọn `ui-conventions.md` (bỏ
  Figma/antd, thêm mục 6.12). Test: 74 file / 659 test.
- **2026-12-01**: tạo file; cập nhật số test thật; ghi nhận multi-select lớp; sửa link chết trong
  `README.md`; thêm `AGENTS.md` (FE-only) và danh sách việc BE còn thiếu.
- **2026-12-01 (bỏ Figma):** xoá `.figma-cache/` (repo) và
  `D:\Đồ án tốt nghiệp\Tài liệu liên quan dự án\Design-System-Figma-Mapping.md`; bỏ dòng
  `.figma-cache/` khỏi `.gitignore`; cập nhật `AI-ONBOARDING-MEMS.md`, `AGENTS-MEMS.md`,
  `Sprint-van-hanh/README.md`. Nguồn design duy nhất: `astryx-theme.ts`, `theme.ts`,
  `docs/ui-conventions.md`.

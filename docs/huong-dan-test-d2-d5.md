# Hướng dẫn test backlog D2–D5 bằng dữ liệu mẫu có sẵn

Tài liệu này dành cho người nhận bàn giao: chỉ cần làm theo các lệnh dưới đây là có thể tự chạy
và kiểm chứng 4 hạng mục đã triển khai trên nhánh `feat/combine-fe-be-all-in-one-20261128`.

| Mã | Tính năng | Đường dẫn FE | Dữ liệu mẫu dùng |
|---|---|---|---|
| D2 | Môn học + chương trình đào tạo | `/dao-tao/mon-hoc`, `/dao-tao/chuong-trinh-dao-tao` | 6 môn có sẵn + **3 CTĐT mới** (`E2E-CURR-*`) |
| D3 | Ghi danh / chuyển lớp | `/dao-tao/hoc-sinh`, chi tiết lớp | **12 học sinh mới** (`E2EN001..012`) + 2 lớp `10Y`/`10W` |
| D4 | Thông báo in-app | Chuông ở header console | **7 thông báo** (đã đọc / chưa đọc) cho owner, giáo viên, học sinh |
| D5 | Auto-schedule an toàn | `/dao-tao/tu-dong-xep-lich` | 10 lớp + 95 học sinh từ seed gốc; **chỉ tạo nháp, không xác nhận** |

> **Nguyên tắc an toàn:** mọi lệnh SQL trong tài liệu này chỉ ghi vào 4 schema cách ly
> `mems_e2e_*`. Không chạy trên `mems_identity_db` / `mems_people_db` / ... thật.
> Không bấm nút **"Xác nhận xếp lịch"**, không gọi `/auto-generate` thiếu `dryRun=true`.
> Code đã push lên `origin/feat/combine-fe-be-all-in-one-20261128`; khi test không force push
> và không đụng `origin/main`. Các luồng ghi DB (xác nhận lịch, duyệt tổ chức, reset mật khẩu)
> chỉ làm trên schema `mems_e2e_*` rồi chạy lại mục 5 để về baseline.

---

## 1. Chuẩn bị một lần

### 1.1 Điều kiện

- MySQL local có 4 schema thật `mems_*` để **clone cấu trúc** (script chỉ đọc cấu trúc, không đọc dữ liệu thật).
- File `.env` ở gốc repo có `DB_USERNAME`, `DB_PASSWORD`, `JWT_SECRET_BASE64`, `INTERNAL_API_KEY`.
- Git Bash (các script `.sh` trong repo viết cho Bash).
- Đã build 5 jar (xem `docs/phase-1/e2e/TEST-DATA.md` mục 3.1):

```bash
cd backend/IdentityService   && ./mvnw -o -DskipTests package
cd ../PeopleService          && ./mvnw -o -DskipTests package
cd ../ScheduleService        && ./mvnw -o -DskipTests package
cd ../FacilityService        && ./mvnw -o -DskipTests package
cd ../APIGateway             && ./mvnw -o -DskipTests package
```

### 1.2 Tạo DB cách ly + nạp seed gốc + seed D2–D5

```bash
cd D:/Final_Project

# Dựng lại từ đầu (khuyến nghị, MỘT lệnh): xoá 8 schema live + e2e rồi nạp DDL,
# migration, clone 4 schema mems_e2e_*, bù bảng/cột thiếu, seed + fixture
bash docs/phase-1/e2e/bootstrap-e2e.sh

# Hoặc chỉ clone 4 schema mems_e2e_* từ schema live đang có (live phải đã đúng)
./docs/phase-1/e2e/setup-e2e-db.sh

# Bổ sung dữ liệu D2–D5 (file mới, không làm thay đổi seed gốc)
export MYSQL_PWD="$(grep -m1 '^DB_PASSWORD=' .env | cut -d= -f2- | tr -d '\r')"
DB_USER="$(grep -m1 '^DB_USERNAME=' .env | cut -d= -f2- | tr -d '\r')"
mysql -h127.0.0.1 -P3306 -u"$DB_USER" --default-character-set=utf8mb4 \
  < docs/phase-1/e2e/seed-d2-d5.sql
```

Seed bổ sung **idempotent**: chạy lại nhiều lần không tạo trùng. Ngoài dữ liệu D2–D5, seed này còn
bật module `STUDENT_MANAGEMENT` cho org 1 (seed gốc chỉ bật `SCHEDULE_MANAGEMENT` và
`FACILITY_MANAGEMENT`). Nếu đã chạy `setup-e2e-db.sh --reset`, phải nạp lại cả 2 seed như trên.
Script `--reset` đã tự áp các migration 53/55/56/57/58/59 (đổi đích sang `mems_e2e_*`) trước khi
chạy `e2e-schema-patch.sql`, nên không cần chạy migration trên 4 schema thật `mems_*`.

### 1.3 Chạy backend + frontend

```bash
# Cửa sổ 1: 5 service native, gateway cổng 9080
./docs/phase-1/e2e/run-services.sh

# Cửa sổ 2: FE trỏ đúng gateway 9080
cd frontend
VITE_API_TARGET=http://127.0.0.1:9080 npm run dev
```

Trên PowerShell:

```powershell
$env:VITE_API_TARGET='http://127.0.0.1:9080'
npm run dev
```

> `vite.config.ts` đọc biến **`VITE_API_TARGET`** (không phải `VITE_API_PROXY_TARGET` như một số
> tài liệu cũ ghi). Không sửa `vite.config.ts`.

Mở `http://localhost:5173`.

### 1.4 Tài khoản

| Username | Vai trò | Dùng cho |
|---|---|---|
| `e2e_giao_vu` | STAFF org 1, chức vụ Giáo vụ | Vào `/dao-tao`: D2, D3, D5 (chủ tổ chức không vào khu vực này) |
| `e2e_owner` | OWNER org 1 | Chỉ `/to-chuc`: bật/tắt module, thông báo của tổ chức |
| `e2e_teacher1` | TEACHER | Kiểm tra ẩn nút quản lý và thông báo của giáo viên |
| `e2e_student` | STUDENT | Kiểm tra thông báo của học sinh |

Mật khẩu chung: **`Sample@123456`**. Token hết hạn sau ~5 phút → đăng nhập lại nếu gặp 401.

---

## 2. Dữ liệu mẫu mới có gì

### D2 — Chương trình đào tạo

| Mã | Tên | Trạng thái | Môn trong CTĐT |
|---|---|---|---|
| `E2E-CURR-TOAN` | CTDT Toan co ban | Đang dùng | Toán (bắt buộc), Lý (bắt buộc), Văn (tự chọn) |
| `E2E-CURR-TIN` | CTDT Tin hoc | Đang dùng | Tin (phòng máy), Toán |
| `E2E-CURR-ANH` | CTDT Tieng Anh (ngung dung) | **Ngừng dùng** | Anh |

6 môn gốc (`TOAN`, `VAN`, `LY`, `ANH`, `TIN`, `SU`) vẫn dùng để test tạo/sửa môn và trùng mã.

### D3 — Học sinh & lớp

- `E2EN001`–`E2EN008`, `E2EN012`: **chưa có lớp** → test nút "Ghi danh lớp".
- `E2EN009`–`E2EN011`: đang ở lớp **10Y** → test nút "Chuyển lớp" sang **10W**.
- 10 lớp gốc `10A`–`10G`, `10X`, `10Z`, `10O` và 95 học sinh gốc vẫn giữ nguyên cho kịch bản D5.

### D4 — Thông báo

| Người nhận | Chưa đọc | Đã đọc |
|---|---|---|
| `e2e_owner` | 2 (`ORG_APPROVED`, `PASSWORD_RESET`) | 2 |
| `e2e_teacher1` | 1 (`PASSWORD_RESET`) | 1 |
| `e2e_student` | 1 (`PASSWORD_RESET`) | 0 |

---

## 3. Kịch bản test tay

### D2 — Môn học / Chương trình đào tạo

1. Đăng nhập `e2e_giao_vu` → vào `/dao-tao/mon-hoc`.
   - Thấy 6 môn; gõ `TOAN` vào ô "Tìm theo mã hoặc tên môn học" → còn 1 dòng.
2. Bấm **"Thêm môn học"**, nhập mã `TOAN` → lưu → hiện lỗi **"Mã môn học này đã được dùng."**
   (BE chặn trùng mã).
3. Vào `/dao-tao/chuong-trinh-dao-tao` → thấy 3 CTĐT `E2E-CURR-*`.
4. Chọn **CTDT Toan co ban** → bấm "Xem"/"Môn học" → thấy 3 dòng, có badge **Bắt buộc** và **Tự chọn**
   đúng như bảng ở mục 2. Thử **"Bỏ môn"** rồi nạp lại trang → dòng biến mất; chạy lại seed nếu muốn khôi phục.
5. Chọn **CTDT Tieng Anh (ngung dung)** → bấm **"Kích hoạt lại"** → trạng thái chuyển sang "Đang dùng".
6. Sửa CTĐT → payload gửi kèm `version` (xem Network tab). Nếu sửa ở 2 tab cùng lúc, tab cũ nhận
   **"Dữ liệu đã thay đổi ở nơi khác..."** (`VERSION_CONFLICT`).

### D3 — Ghi danh / chuyển lớp

1. Đăng nhập `e2e_giao_vu` → `/dao-tao/hoc-sinh` → tìm `E2EN001` (chưa có lớp).
   - Bấm **"Ghi danh lớp E2EN001"** → chọn lớp **10W** → bấm **"Ghi danh"** → toast "Đã ghi danh vào lớp."
   - Tải lại trang → dòng `E2EN001` hiện lớp `10W`.
2. Tìm `E2EN009` (đang ở **10Y**) → bấm **"Chuyển lớp E2EN009"** → chọn **10W** → bấm **"Chuyển lớp"**
   → toast **"Đã chuyển lớp."** → tải lại thấy lớp `10W`.
   - Kiểm tra DB cách ly: chỉ còn 1 dòng `class_student` cho `E2EN009` (lớp cũ đã xóa, lớp mới thêm).
3. Vào chi tiết lớp **10Y** → bấm **"Thêm học sinh vào lớp"** → chọn `E2EN012` → **"Ghi danh"** →
   sĩ số tăng 1. Bấm **"Xoá học sinh HS moi 12"** → xác nhận → sĩ số giảm 1.
4. Đăng nhập `e2e_teacher1` → `/dao-tao/hoc-sinh`: **không thấy** các nút ghi danh/chuyển lớp
   (FE ẩn theo alias `CLASS_EDIT`; quyền thật vẫn do BE chặn).

### D4 — Thông báo

1. Đăng nhập `e2e_owner` → chuông ở header hiện **"Thông báo (2 chưa đọc)"** + badge `2`.
2. Mở chuông → thấy 4 dòng; 2 dòng đầu là `ORG_APPROVED`, `PASSWORD_RESET` (mới nhất).
3. Bấm nút **"Đánh dấu đã đọc ..."** của 1 thông báo chưa đọc → badge giảm còn `1`, `read_at` được ghi
   trong `mems_e2e_people_db.notification`.
4. Bấm **"Đọc tất cả"** → badge biến mất; nút bị vô hiệu hoá.
5. Đăng nhập `e2e_teacher1` → 1 chưa đọc; `e2e_student` → 1 chưa đọc. Không thấy thông báo của người khác.
6. (Tùy chọn, luồng sinh thông báo thật) ở màn phê duyệt tổ chức, duyệt/từ chối một tổ chức chờ
   hoặc reset mật khẩu một tài khoản → chuông nhận thêm thông báo `ORG_APPROVED` / `ORG_REJECTED` /
   `PASSWORD_RESET`. Nếu PeopleService tạm thời không gọi được, luồng duyệt/reset **vẫn thành công**
   (fail-soft).

### D5 — Auto-schedule (chỉ xem trước, KHÔNG ghi)

1. Đăng nhập `e2e_giao_vu` → `/dao-tao/tu-dong-xep-lich` → chọn lớp **10A** → bấm tạo nháp.
   - Kết quả: 6 buổi nháp, không trùng.
2. Chọn **10B** → tạo nháp → môn Anh báo thiếu giáo viên đủ điều kiện, Toán vẫn được xếp.
3. **Không bấm "Xác nhận xếp lịch"**. Kiểm tra số dòng `mems_e2e_schedule_db.session` không đổi
   trước/sau: hiện là **11 dòng** (5 gốc của `10O`/`10D` + 6 buổi 10A đã xác nhận ở mục 7.3b).
   Nếu đã chạy mục 5 để về baseline thì con số tương ứng là **5 dòng**.
4. Mặc định an toàn của endpoint cũ được kiểm chứng bằng unit test, **không gọi trực tiếp trên DB mẫu**:
   `backend/ScheduleService/.../AutoScheduleControllerTest` có 2 ca "Gọi thiếu dryRun phải chạy preview,
   không ghi DB" và "Gọi rõ dryRun=false vẫn giữ hành vi ghi". Chạy ở mục 4 bên dưới.

Muốn test đường ghi thì dùng luồng mới `/schedules/drafts` → xem trước → xác nhận, và chỉ trên schema
`mems_e2e_*`.

---

## 4. Chạy test tự động

### Frontend (589 test)

```bash
cd frontend
npm run test -- --maxWorkers=2   # vitest run; --maxWorkers=2 tránh timeout do tải máy
npm run lint
npm run build                    # tsc -b && vite build
```

Kết quả mong đợi: `Test Files ... passed`, `Tests 589 passed`, lint/build exit 0.
Nếu chạy `npm run test` không có `--maxWorkers`, một số file nặng (`router`, `LoginPage`,
`TeachersPage`, `SchedulePage`, `MySchedulePage`) có thể timeout dù chạy riêng vẫn xanh.

Trên máy tác giả dùng node portable do `npm` không có trong PATH:

```powershell
& 'C:\Users\night\AppData\Local\Temp\node-v22.20.0-win-x64\node.exe' node_modules/vitest/vitest.mjs run --maxWorkers=2
& 'C:\Users\night\AppData\Local\Temp\node-v22.20.0-win-x64\node.exe' node_modules/typescript/bin/tsc -b
& 'C:\Users\night\AppData\Local\Temp\node-v22.20.0-win-x64\node.exe' node_modules/eslint/bin/eslint.js .
& 'C:\Users\night\AppData\Local\Temp\node-v22.20.0-win-x64\node.exe' node_modules/vite/bin/vite.js build
```

### Backend (chạy từng module, JDK 21)

```bash
cd backend/ScheduleService
./mvnw.cmd -B -Dtest=AutoScheduleServiceTest,AutoScheduleControllerTest test

cd ../PeopleService
./mvnw.cmd -B -Dtest=InternalNotificationControllerTest test

cd ../IdentityService
./mvnw.cmd -B -Dtest=PeopleNotificationClientTest,OrganizationApprovalServiceTest,AccountServiceTest test
```

Tất cả phải `BUILD SUCCESS`.

---

## 5. Dọn dẹp

```bash
# Gỡ riêng dữ liệu D2–D5, giữ nguyên seed auto-schedule
export MYSQL_PWD="$(grep -m1 '^DB_PASSWORD=' .env | cut -d= -f2- | tr -d '\r')"
DB_USER="$(grep -m1 '^DB_USERNAME=' .env | cut -d= -f2- | tr -d '\r')"
mysql -h127.0.0.1 -P3306 -u"$DB_USER" --default-character-set=utf8mb4 \
  < docs/phase-1/e2e/rollback-d2-d5.sql

# Hoặc về baseline hoàn toàn từ đầu (xoá 8 schema live + e2e rồi dựng lại)
bash docs/phase-1/e2e/bootstrap-e2e.sh
# (chỉ muốn tạo lại 4 schema e2e từ live đang có: ./docs/phase-1/e2e/setup-e2e-db.sh --reset)

# Dừng service
./docs/phase-1/e2e/stop-services.sh
```

Rollback chỉ xóa id tiền tố riêng (`eeeeeeee-c111-`, `eeeeeeee-999a-`,
`eeeeeeee-d111-`, `10Y`/`10W`); dữ liệu `eeeeeeee-9999-*` (học sinh gốc),
6 môn gốc, 10 lớp gốc và lịch gốc không bị đụng.

---

## 6. Lỗi thường gặp

| Hiện tượng | Xử lý |
|---|---|
| `port 9080 already in use` | `BASE_PORT=9280 ./docs/phase-1/e2e/run-services.sh` rồi đổi `VITE_API_TARGET` thành `http://127.0.0.1:9280` |
| FE gọi nhầm cổng 8080 | Thiếu `VITE_API_TARGET`; biến này mới là biến `vite.config.ts` đọc |
| `missing DB/JWT/internal key in .env` | Bổ sung 4 biến ở mục 1.1 |
| `Unknown column 'system_code'` | Đang trỏ nhầm schema live chưa nâng cấp → chạy lại `setup-e2e-db.sh` |
| 401 sau vài phút | Access token 5 phút → đăng nhập lại |
| Chữ Việt thành `?` | Nạp SQL với `--default-character-set=utf8mb4` (lệnh ở mục 1.2 đã có) |
| D2/D3 báo `MODULE_NOT_ENABLED` | Chạy lại `seed-d2-d5.sql` (seed này bật `STUDENT_MANAGEMENT` cho org 1); nếu dùng org khác thì bật ở màn module |
| D3 không thấy nút ghi danh | Đăng nhập owner; giáo viên không có `CLASS_EDIT` nên FE ẩn nút |
| D4 badge không giảm sau khi đọc | Refresh chuông; kiểm tra `read_at` trong `mems_e2e_people_db.notification` |
| FE test timeout khi chạy toàn bộ | Thêm `--maxWorkers=2` như mục 4 |

Tham chiếu thêm: `docs/phase-1/e2e/TEST-DATA.md` (chi tiết 10 lớp/kịch bản auto-schedule),
`docs/scope-backlog-2026-11-28.md` (trạng thái D1–D6), `docs/superpowers/specs/` (spec từng hạng mục).

---

## 7. Test theo tài khoản (tác nhân)

FE chỉ ẩn/hiện nút và chặn route để cải thiện trải nghiệm; **quyền thật do BE chặn** (401/403).
Vì vậy khi test quyền phải thử cả gõ thẳng URL lẫn quan sát menu. Token hết hạn sau ~5 phút
→ gặp 401 thì đăng nhập lại.

### 7.1 Tài khoản có sẵn

| Username | Mật khẩu | Vai trò / tổ chức | Dùng để test |
|---|---|---|---|
| `e2e_giao_vu` | `Sample@123456` | STAFF, org 1, chức vụ Giáo vụ | Vào được `/dao-tao/*`: D2–D5, ghi danh/chuyển lớp, **Nhập lịch** (`/dao-tao/lich-nhap`) |
| `e2e_owner` | `Sample@123456` | OWNER, org 1 "E2E Xep lich" | Chỉ `/to-chuc/*`: bật/tắt module, thông báo tổ chức; gõ `/dao-tao/*` bị chặn |
| `e2e_owner2` | `Sample@123456` | OWNER, org 2 "E2E To chuc 2" | Kiểm tra cách ly dữ liệu theo org; org 2 chỉ có 6 tiết học + module lịch, không có lớp/học sinh |
| `e2e_teacher1` | `Sample@123456` | TEACHER, org 1 | Dạy 10A (Toán), 10B (Toán), 10E (Sử), 10X (Sử); **đang có 2 buổi Toán 10A** để test lịch cá nhân |
| `e2e_teacher2` | `Sample@123456` | TEACHER, org 1 | Dạy 10C (Sử), 10G (Văn); **đang có 2 buổi Văn 10A** |
| `e2e_teacher3` | `Sample@123456` | TEACHER, org 1 | Dạy 10A (Lý), 10F (Tin); **đang có 2 buổi Lý 10A** |
| `e2e_teacher4` | `Sample@123456` | TEACHER, org 1 | Dạy 10D (Sử), 10Z (Sử), 10O; **đã có 5 buổi thật** để test lịch cá nhân |
| `e2e_student` | `Sample@123456` | STUDENT, org 1, lớp 10A (`E2E-SELF`) | Lớp của tôi, lịch cá nhân, thông báo riêng |
| `e2e_admin` *(tùy chọn)* | do bạn đặt lúc bật bootstrap | SUPER_ADMIN, không thuộc org | `/quan-tri`: duyệt/từ chối tổ chức, đặt lại mật khẩu. **Không có sẵn** trong seed; xem 7.4 |

`Sample@123456` chỉ đúng cho 8 tài khoản `e2e_*` đầu bảng. Các mật khẩu của org DEMO
(`AnhSang`, `demo_gv1..4` / `123456abcdef`) thuộc kịch bản `TEST-DATA.md` cách C, **không** dùng
với schema `mems_e2e_*`.

### 7.2 Quyền và đường dẫn theo vai trò

| Vai trò | Vào được | Không có / bị chặn |
|---|---|---|
| OWNER (`e2e_owner`, `e2e_owner2`) | `/to-chuc/*`, `/co-so-vat-chat/*` | Mọi mục `/dao-tao/*` → trang "Truy cập bị hạn chế" (dù JWT có sẵn `schedule.*`); `/quan-tri/*` → 403 (thiếu `SUPER_ADMIN`); chỉ toggle module **optional**, module core/không đăng ký/khóa bị từ chối |
| STAFF / Giáo vụ (`e2e_giao_vu`) | Mọi mục `/dao-tao/*`, kể cả `/dao-tao/tu-dong-xep-lich` | `/to-chuc`, `/co-so-vat-chat`, `/quan-tri` → 403 |
| TEACHER (`e2e_teacher1..4`) | `/dao-tao/trang-ca-nhan`, `/dao-tao/giao-vien/cua-toi`, `/dao-tao/lop-hoc-cua-toi`, `/dao-tao/lich-cua-toi` | Ẩn các màn quản lý (`/dao-tao/hoc-sinh`, `/lop-hoc`, `/mon-hoc`, `/chuong-trinh-dao-tao`, `/lich`, `/tu-dong-xep-lich`); `/to-chuc`, `/co-so-vat-chat`, `/quan-tri` → 403; gõ thẳng URL quản lý hiện "Không có quyền" |
| STUDENT (`e2e_student`) | `/dao-tao/trang-ca-nhan`, `/dao-tao/hoc-sinh/cua-toi`, `/dao-tao/hoc-sinh/lop-cua-toi`, `/dao-tao/lich-cua-toi` | Giống TEACHER, thêm không có nút ghi danh/chuyển lớp (`CLASS_EDIT`) |
| SUPER_ADMIN *(tùy chọn)* | `/quan-tri/to-chuc`, `/quan-tri/to-chuc/:id`, `/quan-tri/to-chuc/:id/lich-su`, `/quan-tri/tai-khoan/:id` | Không cần thuộc org; lần đầu đăng nhập bắt đổi mật khẩu |

Cách test nhanh: đăng nhập `e2e_teacher1` → menu chỉ còn mục cá nhân; gõ thẳng
`/dao-tao/tu-dong-xep-lich` → trang báo không có quyền; đăng nhập `e2e_giao_vu` → đủ menu.
Đăng nhập `e2e_owner` → gõ `/dao-tao/lich` cũng báo "Truy cập bị hạn chế".

### 7.3 Tương tác giữa các tài khoản trên dữ liệu có sẵn

**a) Owner quản lý lớp, giáo viên/học sinh nhìn lại**
1. `e2e_giao_vu` → `/dao-tao/hoc-sinh` → ghi danh `E2EN001` vào 10W, chuyển `E2EN009` từ 10Y sang 10W
   (kịch bản D3). Reload vẫn giữ lớp mới.
2. `e2e_teacher1` → `/dao-tao/lop-hoc-cua-toi` → thấy đúng 10A, 10B, 10E, 10X. `e2e_teacher4`
   thấy 10D, 10Z, 10O. Đây là danh sách lớp có `class_subject` gán cho giáo viên đó.
3. `e2e_student` → `/dao-tao/hoc-sinh/lop-cua-toi` → thấy lớp 10A.
   Lưu ý `E2EN001..012` **không có tài khoản đăng nhập**, nên không thể tự đăng nhập để xem lớp mới.
   Muốn kiểm chứng thay đổi theo thời gian thực bằng UI: cho `e2e_giao_vu` chuyển lớp `E2E-SELF`
   sang 10W rồi đăng nhập `e2e_student` → trang lớp của tôi hiện 10W; xong chạy mục 5 để về baseline.

**b) Giáo vụ xếp lịch → giáo viên/học sinh thấy buổi học (đã ghi sẵn dữ liệu thật)**
Hiện trạng thái DB e2e có **11 session**: 5 buổi gốc + 6 buổi 10A được tạo qua luồng
`/schedules/drafts` → `confirm` (không phải SQL trực tiếp).

| Tài khoản | `/dao-tao/lich-cua-toi` thấy |
|---|---|
| `e2e_teacher1` | 2 buổi Toán 10A (30/11, 07/12 — 07:30, R2) |
| `e2e_teacher2` | 2 buổi Văn 10A (30/11, 07/12 — 09:15, R2) |
| `e2e_teacher3` | 2 buổi Lý 10A (01/12, 08/12 — 07:30, R2) |
| `e2e_teacher4` | 5 buổi gốc (10D: 30/11 + 07/12 tại R3; 10O: 03/12 lúc 07:30, 09:15, 10:55 tại R1) |
| `e2e_student` | **6 buổi của 10A** (Toán + Văn + Lý), liên kết qua lớp `E2E-SELF` |

Muốn tự làm lại luồng ghi: đăng nhập `e2e_giao_vu` →
`/dao-tao/tu-dong-xep-lich?departmentId=eeeeeeee-dddd-4ddd-8ddd-ddddddddddd1` (phòng ban của org 1) → 10A,
`30/11–13/12`, Thứ Hai + Thứ Ba → "Tạo nháp lịch" (6 buổi) → **"Xác nhận xếp lịch"**.
Nếu chạy lại khi 6 buổi đã tồn tại sẽ tạo thêm buổi trùng lịch; muốn về đúng 5 buổi gốc thì chạy mục 5
trước, rồi mới làm luồng này. **Đây là kịch bản GHI DB** — không trộn với D5 (chỉ nháp, giữ nguyên số session).

**c) Thông báo in-app riêng từng người**
- `e2e_owner`: chuông 4 dòng, 2 chưa đọc (`ORG_APPROVED`, `PASSWORD_RESET`).
- `e2e_teacher1`: 2 dòng, 1 chưa đọc. `e2e_student`: 1 dòng, 1 chưa đọc. `e2e_owner2`: 0 dòng.
- Đọc 1 / đọc tất cả ở từng tài khoản → badge chỉ giảm ở tài khoản đó. BE luôn lọc theo
  `org_id + user_id` từ JWT, nên không đọc trộm thông báo của người khác qua API.

**d) Cách ly tổ chức**
- Đăng nhập `e2e_owner2` → `/to-chuc` chỉ thấy org 2; gõ `/dao-tao/lop-hoc` bị chặn vì chủ tổ chức
  chỉ dùng `/to-chuc`. Mọi query BE đều mang `org_id` của JWT (khi test đào tạo dùng `e2e_giao_vu` của org 1).

### 7.4 Đăng ký tổ chức → chờ duyệt → duyệt/từ chối (cần SUPER_ADMIN)

Seed e2e có **2 org đều đã `active`**, không có org/account chờ duyệt, và `run-services.sh` mặc định
tắt bootstrap admin. Để test trọn vẹn luồng bạn nêu ("đăng ký rồi đợi duyệt"):

1. Trình duyệt chưa đăng nhập → `/dang-ky`: nhập tên tổ chức, loại (Trường học / Trung tâm),
   username (≥ 3 ký tự), email, mật khẩu (**≥ 12 ký tự**), chọn ít nhất 1 module → "Gửi đăng ký".
   Thông báo trên UI có nhắc email, nhưng BE **không gửi email** — chỉ có thông báo in-app.
2. Hệ quả: org + owner account ở trạng thái `PENDING`, module `requested`. Thử đăng nhập bằng
   username vừa tạo → bị từ chối (`ACCOUNT_NOT_ACTIVE` / org chưa active) cho đến khi được duyệt.
3. Bật admin tạm thời (lệnh này chỉ đổi biến môi trường của IdentityService, không sửa code):

   ```bash
   ./docs/phase-1/e2e/stop-services.sh
   SUPER_ADMIN_BOOTSTRAP_ENABLED=true \
   SUPER_ADMIN_BOOTSTRAP_EMAIL=e2e_admin@example.com \
   SUPER_ADMIN_BOOTSTRAP_USERNAME=e2e_admin \
   SUPER_ADMIN_BOOTSTRAP_PASSWORD='Sample@123456' \
   ./docs/phase-1/e2e/run-services.sh
   ```

   `run-services.sh` truyền 4 biến này sang IdentityService; mặc định `false` nên chạy bình thường
   sẽ **không** tạo admin. Khởi động lại không đụng dữ liệu org 1/2.
4. Đăng nhập `e2e_admin` / `Sample@123456` → modal **đổi mật khẩu bắt buộc** (BE chặn mọi API khác
   cho đến khi đổi xong; modal không đóng được bằng ESC/nền) → nhập mật khẩu mới (≥ 12 ký tự) →
   hệ thống tự đưa về `/dang-nhap` → **đăng nhập lại bằng mật khẩu mới** → `/quan-tri/to-chuc`
   → mở tổ chức vừa đăng ký → **"Duyệt tổ chức"** hoặc **"Từ chối tổ chức"** (bắt buộc nhập lý do).
   Checkbox "Gửi email thông báo cho chủ tổ chức" **không có tác dụng** ở BE, đừng assert email.
5. Sau **duyệt**: org `active`, owner `active`, module `active`; audit `ORG_APPROVED`; owner nhận
   thông báo `ORG_APPROVED` → đăng nhập được và thấy thông báo trong chuông.
   Sau **từ chối**: org `rejected`, owner `disabled`; thông báo `ORG_REJECTED` vẫn được ghi vào
   `mems_e2e_people_db.notification` nhưng **không xem bằng UI được** (tài khoản đã bị khóa)
   → kiểm tra bằng SQL hoặc unit test.
6. Duyệt/từ chối là **fail-soft**: nếu PeopleService tạm thời không gọi được, thao tác vẫn thành
   công và vẫn ghi audit, chỉ có thông báo in-app có thể thiếu.
7. Không muốn bật admin thì chạy `backend/IdentityService/.../OrganizationApprovalServiceTest`
   (audit, thông báo, fail-soft) và `frontend/e2e/approve-reject.spec.ts` (UI với mock).

### 7.5 Đặt lại mật khẩu giữa các tài khoản

- Có UI: chỉ SUPER_ADMIN tại `/quan-tri/tai-khoan/:id` → modal đặt lại → gọi
  `POST /api/v1/accounts/{id}/reset-password`. Tài khoản bị reset nhận thông báo `PASSWORD_RESET`,
  refresh session bị thu hồi và `must_change_password=TRUE` → lần đăng nhập tiếp phải đổi mật khẩu.
- `/quen-mat-khau` và `/dat-lai-mat-khau` đã gọi được BE từ 04/12 (`D-32`, `D-33`). Chưa có kênh
  email thật (B2): link đặt lại nằm trong **log server** (`PASSWORD_RESET_LOG_LINK` mặc định `true`);
  muốn thấy token ngay trong response thì bật `PASSWORD_RESET_EXPOSE_TOKEN=true` (chỉ môi trường dev).
- BE còn có endpoint reset của People (`employee.reset_password`, do OWNER có quyền) trả mật khẩu
  tạm nhưng **không** gửi `PASSWORD_RESET` và **không có UI** — chỉ test qua API nếu cần.
- Mật khẩu mới phải ≥ 12 ký tự và ≤ 72 byte UTF-8 — FE (`passwordPolicy`, màn đặt lại) kiểm tra
  cùng ngưỡng với BE, nên lỗi chính sách hiện ngay trên form.

### 7.6 Ca kiểm thử hộp đen đã dùng (chạy lại được)

**a) Ép đổi mật khẩu tạm.** Đăng nhập `e2e_admin` khi cờ còn bật → FE **chỉ** hiện modal
`Đổi mật khẩu tạm`; màn phía sau **không** render nên không còn dòng "Kiểm tra kết nối máy chủ
rồi thử lại" (lỗi cũ: màn tự gọi API, BE trả 403 `PASSWORD_CHANGE_REQUIRED`, FE báo sai nguyên
nhân). Muốn thử lại sau khi đã đổi mật khẩu:

```sql
UPDATE mems_e2e_identity_db.account SET must_change_password = 1 WHERE username = 'e2e_admin';
```

rồi đăng nhập lại (claim nằm trong JWT mới). Không quên đặt lại `0` sau khi thử.

**b) Học sinh chưa có lớp.** Xoá ghi danh của `E2E-SELF` (nhớ sao lưu trước, xong khôi phục):

```sql
CREATE TABLE _bak_cs_self AS SELECT * FROM mems_e2e_people_db.class_student
  WHERE student_id = 'eeeeeeee-aaaa-4aaa-8aaa-aaaaaaaaaa05';
DELETE FROM mems_e2e_people_db.class_student
  WHERE student_id = 'eeeeeeee-aaaa-4aaa-8aaa-aaaaaaaaaa05';
-- kiểm xong:
INSERT INTO mems_e2e_people_db.class_student SELECT * FROM _bak_cs_self;
DROP TABLE _bak_cs_self;
```

Đăng nhập `e2e_student` → `/dao-tao/hoc-sinh/lop-cua-toi`: empty state "Bạn chưa được ghi danh
vào lớp nào." + nút **Xem lịch học** → `/dao-tao/lich-cua-toi` ("Lịch cá nhân").

**c) Empty do lọc.** Ở `/dao-tao/lop-hoc` (hoặc `/mon-hoc`, `/hoc-sinh`) gõ từ khoá không khớp:
câu phải là "Không có … khớp bộ lọc." + nút **Xoá bộ lọc** — **không** phải "Chưa có …"
(xem `docs/ui-conventions.md` §5.1).

Dọn dẹp sau các luồng ghi (trước khi bàn giao):
- 7.3b (xác nhận lịch): chạy `rollback-d2-d5.sql` + nạp lại `seed-d2-d5.sql` như mục 5 là đủ.
- 7.4 / 7.5 (tạo org/account mới, đổi mật khẩu): rollback D2–D5 **không xoá** admin/org/account
  vừa tạo. Phải dừng service rồi chạy `./docs/phase-1/e2e/setup-e2e-db.sh --reset`, nạp lại
  `seed-e2e.sql` + `seed-d2-d5.sql`, sau đó `run-services.sh` (không truyền bootstrap env).

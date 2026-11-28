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
> Không push; commit trên nhánh local cho đến khi có yêu cầu rõ ràng.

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

# Tạo/clone 4 schema mems_e2e_*, vá schema, nạp seed auto-schedule (seed gốc)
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
| `e2e_owner` | OWNER org 1 | Toàn quyền: D2, D3, D4, D5 |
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

1. Đăng nhập `e2e_owner` → vào `/dao-tao/mon-hoc`.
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

1. Đăng nhập `e2e_owner` → `/dao-tao/hoc-sinh` → tìm `E2EN001` (chưa có lớp).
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

1. Vào `/dao-tao/tu-dong-xep-lich` → chọn lớp **10A** → bấm tạo nháp.
   - Kết quả: 6 buổi nháp, không trùng.
2. Chọn **10B** → tạo nháp → môn Anh báo thiếu giáo viên đủ điều kiện, Toán vẫn được xếp.
3. **Không bấm "Xác nhận xếp lịch"**. Kiểm tra `mems_e2e_schedule_db.session` vẫn chỉ có 5 dòng gốc
   của seed (3 buổi của `10O` + 2 buổi của `10D`).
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

# Hoặc về baseline hoàn toàn (xoá & tạo lại CHỈ 4 schema e2e)
./docs/phase-1/e2e/setup-e2e-db.sh --reset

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

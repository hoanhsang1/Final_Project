# DỮ LIỆU MẪU & CÁCH CHẠY ĐỂ TEST XẾP LỊCH TỰ ĐỘNG

Có 3 cách. **Cách A** chạy ngay trên schema cách ly; **Cách C** đã nạp sẵn vào org DEMO trong DB local của bạn; **Cách B** (seed cách ly vào `mems_*`) hiện **chưa chạy được** vì guard phát hiện schema live còn thiếu (xem mục 5).

> **Test backlog D2–D5** (môn học/CTĐT, ghi danh/chuyển lớp, thông báo, auto-schedule an toàn):
> xem `../huong-dan-test-d2-d5.md`. File đó nạp thêm `seed-d2-d5.sql` **sau** `seed-e2e.sql`
> và dùng biến `VITE_API_TARGET` (không phải `VITE_API_PROXY_TARGET`) khi chạy FE.

| | Cách A — schema cách ly | Cách C — org DEMO (đã nạp) | Cách B — seed cách ly vào `mems_*` |
|---|---|---|---|
| DB | 4 schema `mems_e2e_*` (tạo từ cấu trúc live) | `mems_*` local, org DEMO | `mems_*` local |
| Dữ liệu thật | Không đụng | Có, chỉ **thêm** id `d0000000-…` | Có, chỉ **thêm** dòng id `eeeeeeee-` |
| Điều kiện | Có `.env` + 4 schema live để clone cấu trúc | Đã chạy `apply-demo-schema.sql` + `seed-demo-org.sql` | Phải chạy đủ migration 43–59 trước |
| Trạng thái | **Sẵn sàng** | **Sẵn sàng** | **Chưa** (guard sẽ báo thiếu cột/bảng) |
| Cổng | 9080–9084 | 9180–9184 | 9180–9184 |

---

## 1. Tài khoản đăng nhập (dùng chung 2 cách)

| Username | Vai trò | Ghi chú |
|---|---|---|
| `e2e_owner` | OWNER org 1 | Toàn quyền org "E2E Xep lich" |
| `e2e_teacher1` | TEACHER | Chuyên môn Toán; dạy 10A, 10B, 10E, 10X |
| `e2e_teacher2` | TEACHER | Chuyên môn Văn; dạy 10C, 10G |
| `e2e_teacher3` | TEACHER | Chuyên môn Lý + Tin; dạy 10A (Lý), 10F (Tin) |
| `e2e_teacher4` | TEACHER | Chuyên môn Sử; dạy 10D, 10Z, 10O |
| `e2e_student` | STUDENT | Học sinh lớp 10A |
| `e2e_owner2` | OWNER org 2 | Org khác, không thấy dữ liệu org 1 |

Mật khẩu tất cả: **`Sample@123456`** (lấy đúng hash của `sample_owner`).

## 2. Dữ liệu mẫu có gì

- **Org 1 "E2E Xep lich"** — phòng ban `To Hoc vu E2E`; **Org 2 "E2E To chuc 2"** (chỉ có ca học, không có lớp).
- **6 ca/org**: tiết 1–6, 07:30 → 12:25 (buổi 90 phút = 2 tiết liền).
- **7 phòng**: R1 (40 chỗ), R2–R5 (20 chỗ, phòng thường), R6–R7 (40 chỗ, phòng máy).
- **6 môn**: Toán, Văn, Lý, Anh (không có GV đủ điều kiện), Tin (`COMPUTER`), Sử.
- **10 lớp** (mỗi lớp gắn một kịch bản):

| Lớp | Môn / kế hoạch | Dùng để test |
|---|---|---|
| 10A | Toán 2, Văn 2, Lý 2 | T2/T3: tạo nháp **5 buổi mới** (đã có 1 buổi Toán trong seed), xác nhận, xem lịch; lớp có **6 buổi** |
| 10B | Toán 2, Anh 1 | T4: Anh báo "Không có giáo viên đủ điều kiện", Toán vẫn xếp |
| 10C | Sử 1 | T6/T7/T8/T9/T12 |
| 10D | Sử 2 — **đã có 2 buổi thật** | T14: không sinh yêu cầu mới; BE trả 400 "không còn buổi cần xếp" — **PASS 07/12** |
| 10E | Sử 1, 30 HS | T13a: phòng thường kín → dùng phòng máy |
| 10F | Tin 1 | T5: bảo trì R6/R7 → môn Tin không xếp được |
| 10G | Văn 5 buổi / 2 tuần | T11: tạo ô mẫu |
| 10Z | Sử 1, giai đoạn 2 | T11: đúng 1 ngoại lệ ở một tuần |
| 10X | Sử 1 | T6: tạo tay buổi trùng rồi xác nhận → 409 |
| 10O | không môn, **3 buổi thật thứ 5 (12-03) tại R1** | T13a: chiếm phòng |

- 95 học sinh, trong đó `e2e_student` ở 10A.

---

## 3. Cách A — chạy ngay (khuyến nghị)

### 3.1 Build BE trước khi chạy `run-services.sh` (bắt buộc với người mới)

`run-services.sh` chạy JAR, mà **JAR không có trong repo** — clone về chưa có
`backend/*/target/*.jar` thì script dừng ngay với `jar missing: …`. Cần:

- JDK 17 trở lên (repo build bằng JDK 21) và `java` có trong `PATH`;
- lần build đầu cần mạng để Maven tải dependency (các lần sau dùng lại cache).

```bash
cd backend/IdentityService   && ./mvnw -o -DskipTests package
cd ../PeopleService          && ./mvnw -o -DskipTests package
cd ../ScheduleService        && ./mvnw -o -DskipTests package
cd ../FacilityService        && ./mvnw -o -DskipTests package
cd ../APIGateway             && ./mvnw -o -DskipTests package
```

`-o` (offline) chỉ dùng được khi máy đã có sẵn dependency trong `~/.m2`; máy mới
thì bỏ `-o`. Kiểm tra đủ 5 JAR trước khi chạy service:

```bash
ls backend/*/target/*.jar
```

### 3.2 Tạo DB mẫu + chạy service + giao diện

```bash
# 1) MỘT LỆNH: dựng lại toàn bộ DB e2e (live + 4 schema mems_e2e_*)
bash docs/phase-1/e2e/bootstrap-e2e.sh

# 2) Chạy 5 service native (Eureka tắt, không đụng registry thật)
bash docs/phase-1/e2e/run-services.sh

# 3) Cửa sổ khác: chạy FE trỏ vào gateway 9080
cd frontend
VITE_API_TARGET=http://127.0.0.1:9080 npm run dev
```

`bootstrap-e2e.sh` xoá 8 schema (live + e2e) rồi dựng lại từ đầu: DDL `01…05` + `db.sql`, migration
53/55–59, clone `mems_e2e_*`, bù bảng/cột còn thiếu, seed + fixture. Chạy xong phải thấy
2 org / 9 account / 10 lớp / 95 HS / 12 `class_subject` / 7 phòng / 6 tiết / 6 buổi
(5 buổi cho 10O + 10D, 1 buổi cho 10A trong phòng R2 để học sinh báo sự cố) /
1 thiết bị trong R2.

Mở `http://localhost:5173`, đăng nhập `e2e_owner` / `Sample@123456`.

Dừng service:

```bash
./docs/phase-1/e2e/stop-services.sh
```

Tạo lại DB sạch (xoá **cả 8 schema** rồi dựng lại):

```bash
bash docs/phase-1/e2e/bootstrap-e2e.sh
```

### 3.3 Đường dẫn trên giao diện

- Xếp lịch nháp: `/dao-tao/tu-dong-xep-lich`
- Cấu hình lịch (ca, quy tắc lớp, giờ rảnh): `/dao-tao/cau-hinh-lich`
- Màn lịch / lịch của tôi: `/dao-tao/lich`, `/lich-cua-toi`
- Quản lý môn học: `/dao-tao/mon-hoc`

### 3.4 Gợi ý kịch bản test tay

1. Đăng nhập `e2e_owner` → tạo nháp cho **10A** → thấy **5 buổi mới** (seed đã có 1 buổi Toán), không trùng → **Xác nhận** → mở màn Lịch thấy **6 buổi**.
2. Đăng nhập `e2e_teacher1` → `/lich-cua-toi` thấy 2 buổi Toán của 10A.
3. Đăng nhập `e2e_student` → `/lich-cua-toi` thấy 6 buổi lớp 10A.
4. Tạo nháp **10B** → panel "Chưa xếp được" báo môn Anh thiếu GV.
5. Bảo trì R6 + R7 (màn phòng học) → tạo nháp **10F** → môn Tin không xếp được.
6. Tạo nháp **10G + 10Z** → đúng 1 ngoại lệ đổi phòng.
7. Tạo nháp **10C**, sửa tay 1 buổi, xác nhận → kiểm tra DB/màn lịch.

---

## 4. Cách C — test trên org DEMO của bạn (đã nạp sẵn 2026-11-27)

Dùng chính DB local `mems_*` và org **DEMO** (owner `AnhSang`). Đã chạy 2 file:

```bash
mysql --default-character-set=utf8mb4 ... < docs/phase-1/e2e/apply-demo-schema.sql
mysql --default-character-set=utf8mb4 ... < docs/phase-1/e2e/seed-demo-org.sql
```

### 4.1 Đã thêm gì (chỉ thêm, id `d0000000-…`)

| Nhóm | Nội dung |
|---|---|
| Schema | 2 cột `teacher_subject.approved_by`, `approved_at`; quyền `schedule.config` cấp cho `ORG_OWNER` + `SUPER_ADMIN` |
| Danh mục môn | 7 danh mục (Toán, Lập trình, CSDL, Mạng & Hệ thống, Ngoại ngữ, AI, Tin học) + **gán danh mục cho 13 môn cũ** (chỉ khi còn NULL) |
| Chuyên môn | 5 chuyên môn gắn danh mục; chuyên môn `English` cũ gắn *Ngoại ngữ* |
| Giáo viên | `demo_gv1..4` (`DEMO-GV1..4`), mật khẩu **`123456abcdef`** như `AnhSang`, vai trò TEACHER, thuộc phòng **CNTT**; chuyên môn: 1=Toán, 2=Lập trình, 3=CSDL+Tin, 4=Mạng |
| Tiết học | 6 tiết 07:30 → 12:25 (org-level) |
| Lớp demo | `XLDEMO1`, `XLDEMO2` — `DANG_DIEN_RA`, 01/12/2026 – 31/01/2027, mỗi lớp 3 môn, 1 môn/lớp bắt buộc **phòng máy** (`TINHOC`) |
| Học sinh | 20 em `DEMOHS01..20`, 10 em/lớp |

Môn của 2 lớp (đã có `sessions_per_week`):

| Lớp | Môn | Buổi/tuần | GV |
|---|---|---|---|
| XLDEMO1 | MATH101 (Toán cao cấp) | 1 | demo_gv1 |
| XLDEMO1 | JAVA | 2 | demo_gv2 |
| XLDEMO1 | DATABASE | 1 | demo_gv3 |
| XLDEMO2 | TINHOC (*bắt buộc phòng máy*) | 1 | demo_gv3 |
| XLDEMO2 | NETWORKING | 2 | demo_gv4 |
| XLDEMO2 | PYTHON | 1 | demo_gv2 |

### 4.2 Chạy

```bash
# Chạy 5 service trỏ vào schema mems_* local, cổng 9180–9184
SCHEMA_PREFIX=mems_ BASE_PORT=9180 ./docs/phase-1/e2e/run-services.sh

# Cửa sổ khác
cd frontend
VITE_API_PROXY_TARGET=http://localhost:9180 npm run dev
```

Đăng nhập `AnhSang` / `123456abcdef` → `/dao-tao/tu-dong-xep-lich` → tạo nháp cho `XLDEMO1`/`XLDEMO2`.

Nếu màn "Cấu hình lịch" báo 403, khởi động lại **IdentityService** một lần để nạp lại catalog quyền.

### 4.3 Giới hạn ở chế độ này

- API `GET /departments/{d}/schedules/impacts` và luồng consumer sự kiện cần bảng `inbox_event`, `session_impact`, `outbox_event` (Facility) — DB local **chưa có**, nên đừng test các phần đó ở đây.
- Dữ liệu cũ có sẵn mojibake (`TEST-K27` tên `Lá»?p Test K27`, `GV011` tên `Phan Thu Ph??ng`) — không sửa; dữ liệu mới ghi đúng UTF-8.

### 4.4 Gỡ dữ liệu mẫu

```bash
mysql --default-character-set=utf8mb4 ... < docs/phase-1/e2e/rollback-demo-org.sql
```

Chỉ xoá id `d0000000-…`, trả `category_id` về NULL và gỡ quyền `schedule.config`. Nếu đã tạo lịch nháp cho 2 lớp demo, xoá nháp trong UI trước.

---

## 5. Cách B — schema `mems_*` local với seed cách ly (đang bị chặn)

### 5.1 Vì sao chưa chạy được

HEAD cần các cột/bảng của migration 43–59. Trên DB local hiện mới có 53, 55, 56, 57, 58, 59; **51/52 chưa chạy được** vì precheck tự abort trên schema cũ, và các bảng/cột tương đương 43–50 cũng chưa có. Vì vậy:

- `seed-local-test-org.sh` sẽ **dừng và liệt kê** cột/bảng còn thiếu.
- Muốn dùng cách B phải viết + chạy migration nâng cấp riêng (chưa có trong đợt này).

### 5.2 Khi schema đã đủ

```bash
# Ghi dữ liệu mẫu (chỉ THÊM, id eeeeeeee-)
./docs/phase-1/e2e/seed-local-test-org.sh --i-approve

# Chạy service trên schema mems_*, cổng 9180-9184
SCHEMA_PREFIX=mems_ BASE_PORT=9180 ./docs/phase-1/e2e/run-services.sh

# FE trỏ vào 9180
cd frontend
VITE_API_PROXY_TARGET=http://localhost:9180 npm run dev
```

Lưu ý: đây là DB local mà tunnel có thể đang trỏ tới. Script không sửa module/role catalog và không xoá dữ liệu, nhưng vẫn là **ghi vào DB thật trên máy** — chỉ chạy khi bạn chủ động.

---

## 6. Dọn dẹp

- Cách A: `bash docs/phase-1/e2e/bootstrap-e2e.sh` (xoá 8 schema live + e2e rồi dựng lại từ đầu). Chỉ muốn tạo lại 4 schema e2e từ schema live đang có: `setup-e2e-db.sh --reset`.
- Cách B: mọi dòng mẫu có id bắt đầu `eeeeeeee-` (account `e2e_*`). Không có script xoá tự động để tránh xoá nhầm; nếu cần, xoá thủ công theo id sau khi đã sao lưu.
- Cách C: `rollback-demo-org.sql` (xoá đúng id `d0000000-…`).

## 7. Lỗi thường gặp

| Hiện tượng | Xử lý |
|---|---|
| `port 9080 already in use` | Đổi cổng: `BASE_PORT=9280 ./run-services.sh` + đổi `VITE_API_PROXY_TARGET` |
| `missing DB/JWT/internal key in .env` | Kiểm tra `.env` có `DB_USERNAME`, `DB_PASSWORD`, `JWT_SECRET_BASE64`, `INTERNAL_API_KEY` |
| People chết với `Unknown column 'system_code'` | Đang trỏ nhầm schema live chưa nâng cấp → dùng cách A |
| 401 sau vài phút | Access token chỉ 5 phút, đăng nhập lại |
| Chữ Việt thành `?` | Nạp SQL bằng `--default-character-set=utf8mb4` (script đã đặt sẵn) |
| `FileNotFoundError: mysql` | Máy này không có mysql trong `PATH`; đặt `MYSQL_BIN=D:/_tools/mysql-8.0.44-winx64/bin/mysql.exe` (bootstrap và `run_scenarios.py` đều tự dò) |
| Playwright real-api đỏ ở bước đăng nhập, network `403` | Preview không phải cổng 5173 → CORS của gateway chặn. Chạy `vite preview --port 5173 --strictPort` |
| `port 9080 already in use` khi service cũ chưa chết | `bash docs/phase-1/e2e/stop-services.sh`, nếu vẫn còn thì `netstat -ano \| grep :9080` rồi `taskkill //F //PID <pid>` |

---

## 8. Đã seed: liên kết curriculum cho lớp 10A (2026-12-05)

**Hiện tượng:** `POST /api/departments/{d}/schedules/drafts` cho 10A trả **400**, dù 10A đã có 3 dòng
`class_subject`. Câu cũ "Không lớp nào có môn học trong chương trình để xếp lịch" **sai bản chất**;
từ 07/12 fallback đổi thành "Không còn buổi học nào cần xếp cho lớp đã chọn trong khoảng ngày này"
(trường hợp lớp đã đủ buổi kế hoạch).

**Nguyên nhân:** `curriculum`, `curriculum_subject`, `class_subject` nằm ở
**`mems_e2e_people_db`** (migration 51/52; `ClassSubjectRepository` của PeopleService đọc ở đó),
**không** nằm ở `mems_e2e_schedule_db` (schedule DB chỉ có `class`, `session`, `teacher_assignment`).
3 dòng `class_subject` của 10A có `curriculum_id = NULL`, `required_sessions = NULL`,
`source = 'MANUAL'`, và môn Văn chưa có `teacher_id` — nên `SchedulingRequirementBuilder`
không dựng được yêu cầu xếp lịch nào.

**Đã sửa (chỉ 4 schema `mems_e2e_*`):**

| Việc | Giá trị |
|---|---|
| `school_class.curriculum_id` của 10A | `eeeeeeee-c111-4c11-8c11-000000000001` (E2E-CURR-TOAN) |
| 3 dòng `class_subject` của 10A | gán `curriculum_id`, `required_sessions`/`session_minutes` lấy từ `curriculum_subject` (Toán 30 buổi, Văn 20, Lý 20), `planned_sessions = 4`, `sessions_per_week = 1`, `source = 'CURRICULUM'` |
| Giáo viên các môn | Toán `eeeeeeee-aaaa-4aaa-8aaa-aaaaaaaaaa11` (e2e_teacher1), Văn `…aa12` (e2e_teacher2), Lý `…aa13` (e2e_teacher3) |

SQL đã chạy (idempotent, chạy lại an toàn):

```sql
SET NAMES utf8mb4 COLLATE utf8mb4_unicode_ci;
SET @cu1 := 'eeeeeeee-c111-4c11-8c11-000000000001';
SET @c10a := 'eeeeeeee-bbbb-4bbb-8bbb-000000000001';

UPDATE mems_e2e_people_db.school_class SET curriculum_id=@cu1 WHERE id=@c10a;

UPDATE mems_e2e_people_db.class_subject cs
JOIN mems_e2e_people_db.curriculum_subject cus
  ON cus.curriculum_id=@cu1 AND cus.subject_id=cs.subject_id
SET cs.curriculum_id=@cu1,
    cs.required_sessions=cus.required_sessions,
    cs.planned_sessions=LEAST(cus.required_sessions, 4),
    cs.session_minutes=cus.session_minutes,
    cs.sessions_per_week=COALESCE(cs.sessions_per_week,1),
    cs.source='CURRICULUM',
    cs.updated_at=NOW(3)
WHERE cs.class_id=@c10a;

UPDATE mems_e2e_people_db.class_subject
SET teacher_id='eeeeeeee-aaaa-4aaa-8aaa-aaaaaaaaaa12'
WHERE class_id=@c10a
  AND subject_id='eeeeeeee-5555-4555-8555-000000000002'   -- Văn
  AND teacher_id IS NULL;
```

**Kiểm chứng:** tạo nháp 10A, `dateFrom=2026-11-30`, `dateTo=2026-12-13`, `sessionDays=[1,2]`
→ **201**, `status=DRAFT`, `totalItems=2`, `unscheduled=2` (2 buổi Lý không còn ô vì trần
2 buổi/240 phút mỗi ngày của lớp).

**Lưu ý khi reset:** `bootstrap-e2e.sh` dựng lại schema từ `seed-e2e.sql` + `e2e-fixtures.sql`,
tức là mất liên kết curriculum này. **Nhưng đoạn SQL trên không còn bắt buộc:** đo lại 07/12 trên
DB vừa dựng lại từ một lệnh (không áp SQL curriculum) — T2 tạo nháp 10A vẫn **201, 5 buổi mới
(seed đã có 1 buổi Toán), 0 unscheduled**, T14 cũng PASS. Chỉ chạy lại SQL trên nếu cần đúng `totalItems=2, unscheduled=2`
như mô tả cũ.

---

## 9. Lỗi trong repo đã phát hiện khi dựng DB bằng một lệnh (07/12)

Ghi lại để lần sau không mất thời gian dò lại. Không sửa `backend/**`, `*.sql` gốc hay
`migrations/**` (theo `AGENTS.md`); các chỗ dưới đây được **bù trong script e2e** hoặc ghi nhận.

| # | Lỗi | Ảnh hưởng | Cách xử lý trong repo e2e |
|---|---|---|---|
| 1 | Migration `51`/`52` (curriculum Revision-3) không áp được trên MySQL 8.0: `52_people_class_subject.sql` dựng STORED generated column rồi cho FK `ON DELETE CASCADE` trỏ vào base column (`(CASE WHEN is_primary = 1 THEN class_id END) STORED`) → `ERROR 3780` | Không dựng được schema theo đường migration | Bootstrap bỏ qua 51/52, dùng `db.sql` (schema cũ có `major_code`) đúng với nhánh BE này |
| 2 | `07_people_department_access.sql` sai cú pháp: `REFERENCES position(...)` — `position` là từ khoá | Migration 07 không chạy | Bootstrap chỉ áp 08/09/10, bù phần của 07 bằng ALTER |
| 3 | DDL repo cũ hơn BE: thiếu bảng (`class_subject_history`, `specialty_subject`, …) và ~36 cột | Service khởi động lỗi `Unknown column` | Bootstrap lấy `SHOW CREATE TABLE` từ `backend/*/src/test/resources/*-test-schema.sql` và tự sinh ALTER |
| 4 | Hash bcrypt trong `db.sql` **không khớp** `Sample@123456` | Mọi tài khoản seed không đăng nhập được | Fixture ghi lại hash đúng cho toàn bộ account `e2e%` |
| 5 | `ScheduleService` chặn role `OWNER` (`Actor.hasPermissionIn`: `owner() → false`) | `e2e_owner` nhận 403 khi xếp lịch | `run_scenarios.py` đăng nhập bằng `e2e_giao_vu` (ACADEMIC_STAFF) |
| 6 | `organization_module.status` là enum `requested/active/rejected` (không có `disabled`) | T7 phải dùng đúng trạng thái | Scenario dùng `active` / `requested` |
| 7 | `seed-e2e.sql` gán `account_role` theo `role_id` cứng (9/10/11/35) trong khi bảng `role` chỉ có 1..7 | Login trả `ACCOUNT_NO_ROLES` | Fixture map lại `account_role` theo `role.code` |
| 8 | Role `STAFF`/`MANAGER`/`OWNER` chỉ được tạo **lúc service khởi động** (`DepartmentAccessSeeder`), mà fixture chạy trước đó | `INSERT ... JOIN role` không có dòng → org2 thiếu role | Fixture tự `INSERT IGNORE` role `STAFF`/`MANAGER` |
| 9 | Quyền hiệu lực đọc từ bảng `assignment` (`EffectivePermissionsService → AssignmentRepository.active`), **không** phải `member_position`; seed chỉ tạo assignment cho org1 | Org2 login 200 nhưng mọi call trả 403 `Missing permission in scope` | Fixture tạo `department` + `department_member` + `member_position` + `assignment` cho `e2e2_staff` |
| 10 | Gateway CORS chỉ cho `http://127.0.0.1:5173` | Playwright real-api ở 4173 đỏ ở bước đăng nhập (403 `Invalid CORS request`) | `playwright.real.config.ts` dùng `baseURL` 5173 |
| 11 | `seed-e2e.sql` tạo 8 account `e2e_*`, T1 lại đếm 8 nhưng fixture thêm `e2e2_staff` (đặt tên khác tiền tố để không lệch `e2e_%`) | — | T1 đếm `username LIKE 'e2e\_%'` = 8 |
| 12 | Máy này không có `mysql` trong `PATH` | `setup-e2e-db.sh` và `run_scenarios.py` (T1) chết `FileNotFoundError` | Cả hai tự dò `MYSQL_BIN`/`D:/_tools/mysql-*`; bootstrap export `PATH` trước khi gọi `setup-e2e-db.sh` |
| 13 | Fixture xoá `account_role` rồi chỉ gán lại role `STAFF` cho `e2e2_staff`, quên `e2e_giao_vu` (11/12) | Token `e2e_giao_vu` chỉ có 7 quyền UPPER, thiếu `class.view`/`student.view` → `GET /api/classes` 403 dù login 200; T1–T14 vẫn xanh vì dùng API lịch, chỉ bộ real-api đỏ | Fixture gán `STAFF` cho **cả hai** (`WHERE a.username IN ('e2e_giao_vu','e2e2_staff')`); token có 24 quyền, `/api/classes` 200 / 10 lớp |

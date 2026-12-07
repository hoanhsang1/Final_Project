# MEMS — Hệ thống Quản lý Giáo dục theo Module

Nền tảng quản lý giáo dục **đa tổ chức** (multi-tenant): một hệ thống phục vụ nhiều
trường/trung tâm, mỗi tổ chức bật/tắt module theo nhu cầu.

Repo gồm **backend microservices** (Spring Boot), **frontend** (React + TypeScript) và
**bộ script SQL** tạo database. Tài liệu này hướng dẫn từ lúc clone repo đến lúc chạy
được toàn bộ hệ thống ở máy cá nhân.

---

## 0. Trạng thái dự án

| Phần | Trạng thái |
|---|---|
| Backend | Sprint 1–4 đã xong: xác thực, tổ chức, phân quyền theo phòng ban, học sinh/lớp, hồ sơ giáo viên, gán giáo viên, vòng đời lớp, đóng lớp có duyệt. Có thêm `POST /internal/notifications` và auto-schedule mặc định `dryRun=true`. |
| Frontend | Console Astryx: môn học, chương trình đào tạo, học sinh/lớp (ghi danh & chuyển lớp), lịch, cơ sở vật chất, thông báo in-app; menu nhóm theo `Tổng quan / Tổ chức / Hệ thống / Cá nhân`. |
| Giao diện Sprint 4 | **Đã có trong frontend hiện tại** (`frontend/src/pages`), không còn là hướng dẫn dựng mới. Hợp đồng API giữ ở `docs/sprint4-fe-handoff.md` để tra cứu. |
| Database | Script gốc `01 → 10` ở thư mục gốc + `db.sql` (dump tổng hợp) + migration `51 → 59` trong `docs/phase-1/migrations`. Dùng seed cách ly `mems_e2e_*` khi test (xem mục 9). |

> Cập nhật gần nhất: backlog D2–D5 đã triển khai xong trên nhánh
> `feat/combine-fe-be-all-in-one-20261128` (xem `docs/scope-backlog-2026-11-28.md`).

**Bạn muốn làm gì?**

| Nhu cầu | Đọc mục |
|---|---|
| Chạy thử nhanh | [1](#1-chạy-nhanh-tldr) |
| Hiểu kiến trúc, cổng, route | [2](#2-kiến-trúc-và-cổng) |
| Nạp database | [4](#4-chuẩn-bị-database) |
| Cấu hình biến môi trường | [5](#5-cấu-hình-biến-môi-trường) |
| Chạy backend / frontend | [6](#6-chạy-backend) · [7](#7-chạy-frontend) |
| Chạy test | [8](#8-kiểm-thử) |
| Gọi thử API bằng tài khoản mẫu | [9](#9-dữ-liệu-mẫu-và-gọi-thử-api) |
| **Test backlog D2–D5 bằng dữ liệu mẫu có sẵn** | [`docs/huong-dan-test-d2-d5.md`](docs/huong-dan-test-d2-d5.md) |
| **Truy vết SRS ↔ màn hình ↔ test** | [`docs/truy-vet-srs-fe-test.md`](docs/truy-vet-srs-fe-test.md) |
| **Kịch bản demo 12 phút** | [`docs/kich-ban-demo.md`](docs/kich-ban-demo.md) |
| Tra cứu API | [`docs/sprint4-fe-handoff.md`](docs/sprint4-fe-handoff.md) · [`docs/api.md`](docs/api.md) · [`docs/phase-1/api-contract.md`](docs/phase-1/api-contract.md) |

---

## 1. Chạy nhanh (TL;DR)

Cần: **JDK 17+**, **MySQL 8.0.16+**, **Node 20+**. Maven không bắt buộc vì mỗi service
có Maven Wrapper (`mvnw` / `mvnw.cmd`). Docker chỉ cần nếu chạy bằng `docker compose`.

> Windows cmd/PowerShell: dùng `mvnw.cmd` thay cho `./mvnw`; lệnh `mysql ... < file.sql`
> chạy trong `cmd /c`, Git Bash hoặc MySQL Workbench. Linux/macOS nếu báo
> `Permission denied`, chạy `chmod +x mvnw` một lần trong thư mục service (file trong
> repo chưa có bit thực thi).

```bash
# 1) Tạo file biến môi trường
cp .env.example .env          # Windows: copy .env.example .env
# Mở .env và điền 4 biến, thiếu biến nào thì run-services.sh dừng ngay:
#   DB_USERNAME / DB_PASSWORD  → tài khoản MySQL đang chạy (bắt buộc)
#   JWT_SECRET_BASE64          → openssl rand -base64 32
#   INTERNAL_API_KEY           → chuỗi ngẫu nhiên ≥ 32 ký tự, ví dụ: openssl rand -hex 32
# Không có openssl (Windows): dùng Git Bash, hoặc PowerShell
#   [Convert]::ToBase64String((1..32 | ForEach-Object { Get-Random -Max 256 }))

# 2) Nạp database — CHỌN MỘT nhánh dưới đây, đừng chạy cả hai (2B xoá sạch DB của 2A):

# 2A) DB dev/test nạp từ dump tổng hợp. Repo chỉ có script gốc 01 → 10; db.sql chưa gồm
#     bảng của migration 51–59 (docs/phase-1/migrations).
mysql -u root -p --default-character-set=utf8mb4 < db.sql
#     Hoặc chạy lần lượt 01 → 10 rồi áp migration cần thiết. Chỉ chạy trên DB mới:
#     các script có DROP TABLE.
#     → schema mems_*, gateway 8080 (chạy theo mục 6), tài khoản ở bảng (A).

# 2B) DB e2e dựng lại toàn bộ bằng MỘT LỆNH — cách khuyến nghị cho dev/test.
bash docs/phase-1/e2e/bootstrap-e2e.sh
#     XOÁ 8 schema mems_* + mems_e2e_* trên MySQL đích rồi nạp DDL, migration 53/55–59,
#     clone 4 schema mems_e2e_*, bù bảng/cột thiếu, seed + fixture (2 org / 9 account /
#     10 lớp / 95 HS). Cần bash + perl (Git Bash) và client `mysql` — không có trong PATH
#     thì đặt MYSQL_BIN (xem .env.example). Nạp thêm dữ liệu D2–D5:
#       SEED_D2D5=1 bash docs/phase-1/e2e/bootstrap-e2e.sh
#     → schema mems_e2e_*, gateway 9080 (run-services.sh), tài khoản ở bảng (B).
#     `setup-e2e-db.sh` chỉ clone 4 schema e2e từ schema live đang có (thiếu role/phân
#     quyền) — dùng khi đã có live schema chuẩn, không dùng để dựng từ đầu.

# 3) Build 5 service
for s in IdentityService PeopleService ScheduleService FacilityService APIGateway; do
  (cd backend/$s && ./mvnw package -DskipTests) || exit 1
done

# 4) Chạy 5 service: nhánh 2A chạy theo mục 6 (gateway 8080); nhánh 2B dùng
#    ./docs/phase-1/e2e/run-services.sh   # gateway :9080, identity :9081, ...

# 5) Chạy frontend (nhánh 2B trỏ vào gateway 9080)
cd frontend
npm ci
VITE_API_TARGET=http://127.0.0.1:9080 npm run dev
```

Mở **http://localhost:5173**. Với nhánh 2A (`mems_*`, gateway `8080`) bỏ biến
`VITE_API_TARGET` — mặc định của `vite.config.ts` là `http://127.0.0.1:8080`.

**(A) Sau khi nạp `db.sql` — schema `mems_*`, gateway 8080**

| Tài khoản | Mật khẩu | Vai trò |
|---|---|---|
| `platform_admin` | `123456` | Quản trị nền tảng (SUPER_ADMIN) |
| `sample_owner` | `Sample@123456` | OWNER tổ chức mẫu, toàn quyền |

**(B) Sau `bootstrap-e2e.sh` — schema `mems_e2e_*`, gateway 9080 — mật khẩu chung `Sample@123456`**

| Tài khoản | Vai trò |
|---|---|
| `e2e_owner` | OWNER org 1 (không vào được `/dao-tao`) |
| `e2e_owner2` | OWNER org 2, không thấy dữ liệu org 1 |
| `e2e_giao_vu` | Giáo vụ (STAFF), vào `/dao-tao` |
| `e2e2_staff` | STAFF org 2 |
| `e2e_teacher1` … `e2e_teacher4` | Giáo viên từng môn |
| `e2e_student` | Học sinh lớp 10A |

> Bảng cũ trong tài liệu liệt kê thêm `sample_hr`, `sample_academic`, `sample_head` — **các
tài khoản này không tồn tại** trong repo/dump, đã bỏ khỏi đây. Chi tiết dữ liệu e2e và
kịch bản test tay: [`docs/phase-1/e2e/TEST-DATA.md`](docs/phase-1/e2e/TEST-DATA.md).

> Dữ liệu mẫu ở nhánh 2A–2B chỉ dành cho **dev/test**. Không nạp `db.sql` hay seed
> `mems_e2e_*` lên database thật.
>
> Repo này **không có** `15_sprint4_sample.sql` (tài liệu cũ còn nhắc tới): tài khoản mẫu
> và dữ liệu auto-schedule nằm trong `db.sql`, dữ liệu D2–D5 nằm trong
> `docs/phase-1/e2e/seed-d2-d5.sql`. Chỉ chạy seed sau khi IdentityService đã khởi động
> lần đầu để role/permission tồn tại. Xem
> [`docs/huong-dan-test-d2-d5.md`](docs/huong-dan-test-d2-d5.md).

> Trên PowerShell, ký tự `<` không dùng để chuyển file được. Hãy chạy lệnh `mysql` trong
> **cmd** (`cmd /c "mysql -u root -p < 01_identity_db.sql"`), **Git Bash**, hoặc mở file
> bằng MySQL Workbench rồi Execute.

---

## 2. Kiến trúc và cổng

```
Trình duyệt (localhost:5173)
        │  gọi /api/..., /departments, /classes, ...
        ▼
Vite dev proxy  ──►  API Gateway (8080)
                          ├──►  IdentityService (8081) ──► mems_identity_db
                          ├──►  PeopleService (8082)   ──► mems_people_db
                          ├──►  ScheduleService (8083) ──► mems_schedule_db
                          └──►  FacilityService (8084) ──► mems_facility_db

Eureka Server (8761) — chỉ cần khi chạy Docker Compose
MySQL (3306) — mỗi service sở hữu database riêng
```

| Thành phần | Cổng | Vai trò |
|---|---|---|
| Frontend (Vite) | 5173 | React + TypeScript |
| API Gateway | 8080 | Điểm vào duy nhất cho frontend |
| IdentityService | 8081 | Xác thực, tổ chức, tài khoản, vai trò, quyền, module |
| PeopleService | 8082 | Phòng ban, chức vụ, nhân sự, giáo viên, chuyên môn, học sinh, lớp |
| ScheduleService | 8083 | Thời khoá biểu, nháp xếp lịch, cấu hình lịch (đã nối gateway) |
| FacilityService | 8084 | Phòng học, thiết bị, sự cố (đã nối gateway) |
| Eureka Server | 8761 | Service registry (chỉ dùng khi chạy Docker) |
| MySQL | 3306 | 4 database riêng: `mems_identity_db`, `mems_people_db`, `mems_schedule_db`, `mems_facility_db` |

### Route của API Gateway

| Đường dẫn | Service đích | Ghi chú |
|---|---|---|
| `/api/v1/auth/**` | IdentityService | Đăng nhập, refresh, đăng ký tổ chức |
| `/api/v1/organizations/**` | IdentityService | Duyệt/từ chối tổ chức, cấu hình module |
| `/api/v1/accounts/**`, `/api/v1/audit-logs/**`, `/api/v1/modules` | IdentityService | Console quản trị |
| `/departments/**`, `/positions/**`, `/permissions/**` | PeopleService | Không có tiền tố `/api` |
| `/students/**`, `/classes/**`, `/teachers/**`, `/specialties/**` | PeopleService | Đường dẫn gốc |
| `/api/teachers/**`, `/api/specialties/**`, `/api/subjects/**`, `/api/curricula/**`, `/api/classes/**`, `/api/notifications/**`, … | PeopleService | Alias có `/api`, gateway bỏ tiền tố (`StripPrefix=1`) |
| `/api/departments/*/schedules/**`, `/api/schedules/**`, `/api/schedule-config/**` | ScheduleService | Lịch, nháp xếp lịch, cấu hình; gateway bỏ `/api` |
| `/api/departments/*/facilities/**` | FacilityService | Phòng học/thiết bị; gateway bỏ `/api` |

> FE gọi chủ yếu qua `/api`. Nhiều controller People cũng phục vụ ở gốc
> (`/departments`, `/positions`, `/permissions`, `/students`, …). Danh sách route chính xác:
> `backend/APIGateway/src/main/resources/application.yml`.
>
> Khi chạy E2E bằng `docs/phase-1/e2e/run-services.sh`, gateway là **9080** (identity 9081,
> people 9082, schedule 9083, facility 9084) — FE cần
> `VITE_API_TARGET=http://127.0.0.1:9080`.

### Cấu trúc thư mục

```
Final_Project/
├── backend/
│   ├── IdentityService/     # 8081 — xác thực, tổ chức, tài khoản, quyền
│   ├── PeopleService/       # 8082 — phòng ban, nhân sự, giáo viên, lớp
│   ├── ScheduleService/     # 8083 — thời khoá biểu
│   ├── FacilityService/     # 8084 — phòng học, thiết bị
│   ├── APIGateway/          # 8080 — cổng vào duy nhất
│   └── EurekaServer/        # 8761 — service registry
├── frontend/                # React + TypeScript + Vite
├── docs/                    # tài liệu API, migration, Sprint 4
├── scripts/                 # mở Cloudflare Quick Tunnel
├── 01_…_10_*.sql            # schema gốc (có DROP TABLE — chỉ chạy trên DB mới)
├── db.sql                   # dump tổng hợp (chưa có bảng migration 51–59)
├── docs/phase-1/migrations/ # migration 51 → 59
├── docs/phase-1/e2e/        # script + seed cách ly mems_e2e_*
├── docker-compose.yml
└── .env.example
```

Mỗi service có `pom.xml` và Maven Wrapper riêng, build độc lập; không có POM cha chung.

---

## 3. Yêu cầu môi trường

| Phần mềm | Phiên bản | Bắt buộc? |
|---|---|---|
| JDK | 17 trở lên (CI và máy nhóm dùng 21) | Có |
| Maven | Không cần cài — dùng `mvnw` / `mvnw.cmd` trong từng service | — |
| MySQL | **8.0.16+** | Có |
| Node.js | 20+ (khuyến nghị 22 hoặc 24) | Có (frontend) |
| Git Bash + `perl` | — | Có, nếu dựng DB bằng `bootstrap-e2e.sh` (script dùng `perl` để đọc DDL) |
| `curl` | — | Có, `run-services.sh` dùng để chờ service lên (Windows 10+ có sẵn) |
| Docker Desktop | — | Không bắt buộc |

> MySQL phải từ **8.0.16** vì schema dùng `DEFAULT (UUID())`. Bản cũ hơn báo lỗi cú pháp.
>
> Docker Desktop nên cấp ≥ 8 GB RAM. Máy ít RAM dùng cách chạy native ở mục 6-B.

---

## 4. Chuẩn bị database

Dự án **không dùng** Flyway/Liquibase. Schema nằm trong các file SQL ở thư mục gốc
(`01`–`10`, chạy theo thứ tự số), các migration mới nằm ở `docs/phase-1/migrations`
(`51`–`59`). `db.sql` là dump tổng hợp để nạp nhanh DB dev/test.

### 4.1. Các file SQL

| File | Database | Nội dung |
|---|---|---|
| `01_identity_db.sql` | `mems_identity_db` | Tổ chức, tài khoản, vai trò, quyền, module, token |
| `02_people_db.sql` | `mems_people_db` | Bảng nền của People (học sinh, lớp cũ, …) |
| `03_schedule_db.sql` | `mems_schedule_db` | Bảng nền của Schedule |
| `04_facility_db.sql` | `mems_facility_db` | Bảng nền của Facility |
| `05_seed_admin.sql` | `mems_identity_db` | 6 vai trò hệ thống + 15 quyền nền + 6 module + tài khoản `platform_admin` |
| `06_identity_department_access.sql` | `mems_identity_db` | Thêm `must_change_password`, `provisioned_by` cho tài khoản |
| `07_people_department_access.sql` | `mems_people_db` | Phòng ban, chức vụ, thành viên phòng ban |
| `08_facility_department_access.sql` | `mems_facility_db` | Gắn phòng ban cho phòng học |
| `09_schedule_department_access.sql` | `mems_schedule_db` | Gắn phòng ban cho buổi học |
| `10_identity_permission_module.sql` | `mems_identity_db` | Gắn quyền với module, trạng thái module theo tổ chức |
| `docs/phase-1/migrations/51_…59_*.sql` | `mems_people_db`, `mems_schedule_db` | Chương trình đào tạo, môn học, chuyên môn, cấu hình lịch, nháp lịch |
| `docs/phase-1/e2e/seed-*.sql` | `mems_e2e_*` | **Chỉ dev/test**: auto-schedule + dữ liệu D2–D5 |

> Tài liệu cũ nhắc tới `11_…15_*.sql` / `15_sprint4_sample.sql` — **không có file nào như
> vậy trong repo**. Dùng `db.sql` hoặc các seed trong `docs/phase-1/e2e/`.

Các script `06`–`10` viết theo hướng idempotent; `01`–`05` có `DROP TABLE` nên **chỉ chạy
trên DB mới**. Tuyệt đối không tự ý `DROP TABLE` / `DROP DATABASE` trên DB có dữ liệu và
không đổi `spring.jpa.hibernate.ddl-auto` thành `create` / `create-drop`. `db.sql` chưa gồm
bảng của migration `51`–`59`.

### 4.2. Cài mới (database trống)

```bash
mysql -u root -p --default-character-set=utf8mb4 < db.sql
# Hoặc chạy 01 → 10 theo thứ tự rồi áp migration 51 → 59 trong docs/phase-1/migrations.
```

Có thể mở từng file bằng MySQL Workbench rồi bấm Execute.

### 4.3. Database đang có dữ liệu (nâng cấp)

Không chạy lại `01`–`05` (các file này tạo bảng và gieo dữ liệu nền). Chỉ chạy phần
bổ sung, theo thứ tự:

```bash
# Identity
mysql -u root -p < 06_identity_department_access.sql
mysql -u root -p < 10_identity_permission_module.sql

# People
mysql -u root -p < 07_people_department_access.sql

# Facility / Schedule
mysql -u root -p < 08_facility_department_access.sql
mysql -u root -p < 09_schedule_department_access.sql

# Migration mới 51 → 59: docs/phase-1/migrations (có 51_52_precheck.sql để kiểm tra trước)
```

> **Sao lưu trước khi chạy** ở môi trường dùng chung. Áp migration **trước khi** deploy bản
> backend mới. Hướng dẫn chạy test cách ly: `docs/huong-dan-test-d2-d5.md` (mục 1.2 tự áp
> migration 51–59 vào 4 schema `mems_e2e_*`), danh sách migration: `docs/phase-1/migrations/`.

### 4.4. Kiểm tra nhanh sau khi nạp

```sql
USE mems_identity_db;
SHOW TABLES LIKE 'account';
SHOW COLUMNS FROM account LIKE 'provisioned_by';
SELECT code FROM permission WHERE code LIKE 'CLASS_%';

USE mems_people_db;
SHOW TABLES LIKE 'staff_profile';
SHOW TABLES LIKE 'teacher_specialty';
SELECT COUNT(*) FROM position WHERE org_id = '11111111-1111-4111-8111-111111111111';
```

---

## 5. Cấu hình biến môi trường

```bash
cp .env.example .env      # Windows: copy .env.example .env
```

| Biến | Bắt buộc | Ý nghĩa / mặc định |
|---|---|---|
| `DB_USERNAME` | Có | Tài khoản MySQL |
| `DB_PASSWORD` | Có | Mật khẩu MySQL |
| `JWT_SECRET_BASE64` | Có | Khoá ký JWT: chuỗi **base64 của 32 byte** ngẫu nhiên |
| `INTERNAL_API_KEY` | Nên đặt | Khoá gọi nội bộ giữa Identity ↔ People, tối thiểu 32 ký tự |
| `EUREKA_URL` | Không | Mặc định `http://localhost:8761/eureka/` |
| `IDENTITY_SERVICE_URL` | Không | Mặc định `http://localhost:8081` |
| `PEOPLE_SERVICE_URL` | Không | Mặc định `http://localhost:8082` |
| `CORS_ALLOWED_ORIGINS` | Không | Mặc định `http://localhost:5173,http://127.0.0.1:5173,https://*.vercel.app` (service đọc biến này; gateway đọc cấu hình riêng) |
| `TEACHER_ASSIGNMENT_MODULE_CODE` | Không | Mặc định `TEACHER_ASSIGNMENT` (chỉ kiểm tra cờ module) |
| `OWNER_BOOTSTRAP_*` | Không | Tạo tài khoản OWNER đầu tiên cho một tổ chức đã tồn tại |
| `SUPER_ADMIN_BOOTSTRAP_*` | Không | Tạo một tài khoản SUPER_ADMIN khi chưa tồn tại (dev/staging; mật khẩu ≥ 12 ký tự, ≤ 72 byte UTF-8) |
| `ADMIN_BOOTSTRAP_PASSWORD` | Không | **Không còn được mã sử dụng**; xem ghi chú bên dưới |

Tạo khoá:

```bash
openssl rand -base64 32     # JWT_SECRET_BASE64
openssl rand -hex 32        # INTERNAL_API_KEY
```

> **Không commit `.env`.** Repo công khai; lộ `JWT_SECRET_BASE64` là ai cũng ký được
> token giả. `.gitignore` đã chặn `.env` ở gốc repo và `frontend/`.
>
> Mỗi service đọc biến môi trường của **tiến trình đang chạy**, không tự đọc file `.env`.
> Đặt biến trong terminal rồi chạy `java -jar` trong **cùng** cửa sổ đó.
>
> `ADMIN_BOOTSTRAP_PASSWORD` trong `.env.example` là biến cũ. Mã hiện tại **không** đọc
> biến này và **không** tự đặt lại mật khẩu tài khoản nào. Tài khoản cũ còn hash `123456`
> phải được đổi mật khẩu qua luồng `POST /api/v1/auth/change-password` (xem mục 13).

---

## 6. Chạy backend

Có hai cách. **Cách B (native) đã được kiểm chứng** và phù hợp máy ít RAM.

### Cách A — Docker Compose

```bash
docker compose up --build
```

- Dựng 6 container: Eureka, Identity, People, Schedule, Facility, Gateway.
- **MySQL không nằm trong compose** — container kết nối ra MySQL trên máy thật qua
  `host.docker.internal:3306`. Vẫn phải cài MySQL và nạp SQL ở mục 4 trước.
- Lần build đầu khá lâu vì tải toàn bộ thư viện Maven.
- Biến môi trường lấy từ `.env` ở thư mục gốc (`DB_USERNAME`, `DB_PASSWORD`,
  `JWT_SECRET_BASE64`, `INTERNAL_API_KEY`, …).
- Gateway tự trỏ tới `identity-org-service:8081` và `people-service:8082` trong mạng
  Docker; không cần đặt `IDENTITY_SERVICE_URL` / `PEOPLE_SERVICE_URL` thủ công.

### Cách B — Chạy native (khuyến nghị)

Chỉ cần 3 service cho luồng chính: **IdentityService → PeopleService → APIGateway**.
Không cần Docker, không cần Eureka.

Build (dùng Maven Wrapper, không cần cài Maven):

```bash
cd backend/IdentityService && ./mvnw package -DskipTests && cd ..
cd backend/PeopleService   && ./mvnw package -DskipTests && cd ..
cd backend/APIGateway      && ./mvnw package -DskipTests && cd ..
```

Kết quả:

```
backend/IdentityService/target/IdentityService-0.0.1-SNAPSHOT.jar
backend/PeopleService/target/PeopleService-0.0.1-SNAPSHOT.jar
backend/APIGateway/target/APIGateway-0.0.1-SNAPSHOT.jar
```

> Mọi `DB_URL` phải có `connectionTimeZone=%2B07:00&forceConnectionTimeZoneToSession=true`:
> driver sẽ đặt `time_zone` phiên MySQL về +07, nhờ đó cột do app ghi và cột
> `DEFAULT CURRENT_TIMESTAMP` cùng khung giờ kể cả khi MySQL chạy UTC. Dùng offset số, **không**
> dùng tên vùng `Asia/Ho_Chi_Minh` (server chưa nạp `mysql.time_zone_name` sẽ báo lỗi). Số đo và
> cách kiểm: `docs/phase-1/e2e-report.md` mục "Múi giờ".

**Cửa sổ 1 — IdentityService (8081):**

```powershell
$env:DB_URL            = "jdbc:mysql://localhost:3306/mems_identity_db?useSSL=false&allowPublicKeyRetrieval=true&characterEncoding=utf8&connectionTimeZone=%2B07:00&forceConnectionTimeZoneToSession=true"
$env:DB_USERNAME       = "<từ .env>"
$env:DB_PASSWORD       = "<từ .env>"
$env:JWT_SECRET_BASE64 = "<từ .env>"
$env:INTERNAL_API_KEY  = "<từ .env>"
$env:PEOPLE_SERVICE_URL = "http://localhost:8082"
java -jar backend\IdentityService\target\IdentityService-0.0.1-SNAPSHOT.jar --eureka.client.enabled=false
```

**Cửa sổ 2 — PeopleService (8082):**

```powershell
$env:DB_URL             = "jdbc:mysql://localhost:3306/mems_people_db?useSSL=false&allowPublicKeyRetrieval=true&characterEncoding=utf8&connectionTimeZone=%2B07:00&forceConnectionTimeZoneToSession=true"
$env:DB_USERNAME        = "<từ .env>"
$env:DB_PASSWORD        = "<từ .env>"
$env:JWT_SECRET_BASE64  = "<từ .env>"
$env:INTERNAL_API_KEY   = "<từ .env>"
$env:IDENTITY_SERVICE_URL = "http://localhost:8081"
java -jar backend\PeopleService\target\PeopleService-0.0.1-SNAPSHOT.jar --eureka.client.enabled=false
```

**Cửa sổ 3 — APIGateway (8080):**

```powershell
$env:IDENTITY_SERVICE_URL = "http://localhost:8081"
$env:PEOPLE_SERVICE_URL   = "http://localhost:8082"
java -jar backend\APIGateway\target\APIGateway-0.0.1-SNAPSHOT.jar --eureka.client.enabled=false
```

Trên macOS/Linux dùng `export TEN_BIEN=...` thay cho `$env:TEN_BIEN=...`.

> `--eureka.client.enabled=false` chỉ tắt việc đăng ký Eureka khi chạy native. Nếu bỏ
> tham số này, service vẫn chạy nhưng log sẽ liên tục báo không kết nối được Eureka
> (`localhost:8761`). Gateway vẫn định tuyến bình thường vì route dùng URL tĩnh từ
> `IDENTITY_SERVICE_URL` / `PEOPLE_SERVICE_URL`.
>
> Nếu muốn chạy cả Eureka: `cd backend/EurekaServer && ./mvnw spring-boot:run` trước,
> rồi bỏ cờ `--eureka.client.enabled=false`.

### Kiểm tra backend đã lên

```bash
curl http://localhost:8081/api/v1/auth/test
# → {"success":true,"message":"Identity Service is running","data":null}
```

Xem Swagger UI của từng service (gọi thẳng cổng service, gateway không định tuyến):

- IdentityService: http://localhost:8081/swagger-ui/index.html
- PeopleService: http://localhost:8082/swagger-ui/index.html
- OpenAPI JSON: `/v3/api-docs` trên cùng cổng

Đăng nhập qua gateway:

```bash
curl -s -X POST http://localhost:8080/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"username":"sample_owner","password":"Sample@123456"}'
```

> PowerShell: `curl` là alias của `Invoke-WebRequest` và rất dễ làm hỏng JSON. Dùng
> `curl.exe`, hoặc ghi body ra file rồi `curl.exe --data-binary "@body.json"`.

---

## 7. Chạy frontend

```bash
cd frontend
npm ci
npm run dev
```

Mở **http://localhost:5173** (đừng dùng `127.0.0.1:5173` — Vite lắng nghe IPv6).

`vite.config.ts` proxy 4 tiền tố `/api`, `/departments`, `/positions`, `/permissions`
sang gateway; mặc định `http://127.0.0.1:8080`. Nhờ vậy trình duyệt không vướng CORS khi
phát triển. Các nhóm lịch/cơ sở vật chất đi qua `/api` (xem route ở mục 2).

Muốn trỏ sang backend khác, đặt biến môi trường **`VITE_API_TARGET`** thay vì sửa file
(`VITE_API_PROXY_TARGET` trong tài liệu cũ là sai):

```bash
# E2E với 5 service qua docs/phase-1/e2e/run-services.sh
VITE_API_TARGET=http://127.0.0.1:9080 npm run dev

# Tunnel/remote
VITE_API_TARGET=https://xxx.trycloudflare.com npm run dev
```

### Lệnh frontend

| Lệnh | Việc nó làm |
|---|---|
| `npm run dev` | Dev server, tự cập nhật khi sửa code |
| `npm run build` | Kiểm tra type rồi build production |
| `npm test` | Unit test (Vitest) |
| `npm run test:watch` | Test ở chế độ theo dõi |
| `npm run test:e2e` | E2E Playwright (tự build + preview ở cổng 4173) |
| `npm run test:e2e:ui` | Mở Playwright UI |
| `npm run lint` | ESLint |
| `npm run format` | Prettier |
| `npm run preview` | Xem thử bản đã build |

---

## 8. Kiểm thử

### Backend

Chạy test từng module bằng Maven Wrapper:

```bash
(cd backend/PeopleService   && ./mvnw test)
(cd backend/IdentityService && ./mvnw test)
```

- `PeopleService`: 80 test (repository với H2 chế độ MySQL + controller với MockMvc),
  phủ trùng mã/email, tìm kiếm không dấu, phân trang, chuyển trạng thái lớp, job tự động,
  luồng đóng/duyệt/từ chối/mở lại, cách ly tổ chức, 401/403.
- `IdentityService`: 2 test.
- `ScheduleService`: test rules/solver/draft/config và `AutoScheduleControllerTest` (kiểm
  chứng `/auto-generate` mặc định `dryRun=true`). Chạy bằng
  `(cd backend/ScheduleService && ./mvnw test)`.
- `FacilityService` / `APIGateway`: build xanh, ít test nghiệp vụ.
- Test backend **không cần MySQL thật** (dùng H2 trong bộ nhớ).

### Frontend

```bash
cd frontend
npm run lint
npm test
npm run build
```

> Trên Windows, Vitest có thể timeout khi chạy song song mặc định; dùng
> `npm run test -- --maxWorkers=2` (đã kiểm chứng 589/589 test xanh).

### CI

`.github/workflows/ci.yml` chạy khi push lên `main` hoặc mở pull request:

- Build + test lần lượt 6 module backend (matrix).
- Frontend: `npm ci` → lint → test → build.

---

## 9. Dữ liệu mẫu và gọi thử API

`db.sql` (dump dev/test) chứa tổ chức **Trường THPT Mẫu MEMS**
(`11111111-1111-4111-8111-111111111111`) với các tài khoản:

| Tài khoản | Mật khẩu | Vai trò / chức vụ | Quyền chính |
|---|---|---|---|
| `sample_owner` | `Sample@123456` | OWNER | Tất cả |
| `sample_teacher` | `Sample@123456` | Giáo viên, `DANG_DAY` | Xem lớp, học sinh, lịch |
| `sample_teacher2` | `Sample@123456` | Giáo viên, `TAM_NGHI` | Không xuất hiện trong danh sách gán lớp |

> **Bảng trên không phải danh sách tài khoản đăng nhập được.** `bootstrap-e2e.sh` nạp
> `db.sql` vào `mems_people_db` (không phải `mems_identity_db`), nên bản ghi đăng nhập thật
> chỉ có `platform_admin` và `sample_owner` (nhánh 2A). `sample_hr` / `sample_academic` /
> `sample_head` đã bỏ khỏi bảng vì không tồn tại; `sample_teacher` / `sample_teacher2` cũng
> không có trong `mems_identity_db` — muốn đăng nhập thì dùng bảng (A)/(B) ở mục 1.

Kịch bản HTTP đầy đủ (đăng nhập → tạo chuyên môn → tạo giáo viên → tạo lớp → gán giáo
viên → huỷ lớp → yêu cầu đóng → duyệt → mở lại) nằm trong tài liệu nộp ngoài repo
(`D:\Đồ án tốt nghiệp\Tài liệu liên quan dự án\Sprint-van-hanh\`). Trong repo, kịch bản
thay thế là [`docs/huong-dan-test-d2-d5.md`](docs/huong-dan-test-d2-d5.md) và
[`docs/department-access.http`](docs/department-access.http).

Riêng backlog D2–D5 dùng seed riêng trên 4 schema `mems_e2e_*` với các tài khoản
`e2e_owner` / `e2e_teacher1` / `e2e_student` (mật khẩu `Sample@123456`), gateway `9080`.
Làm theo [`docs/huong-dan-test-d2-d5.md`](docs/huong-dan-test-d2-d5.md); không gọi
`/auto-generate` thiếu `dryRun=true` và không bấm “Xác nhận xếp lịch”.

Ví dụ gọi nhanh sau khi có token:

```bash
# Danh sách giáo viên (alias /api)
curl -s "http://localhost:8080/api/teachers?page=1&size=20" \
  -H "Authorization: Bearer <accessToken>"

# Danh mục chuyên môn
curl -s "http://localhost:8080/api/specialties" \
  -H "Authorization: Bearer <accessToken>"

# Danh sách lớp
curl -s "http://localhost:8080/api/classes?page=1&size=20" \
  -H "Authorization: Bearer <accessToken>"
```

---

## 10. Tài liệu

| File | Nội dung |
|---|---|
| [`docs/huong-dan-test-d2-d5.md`](docs/huong-dan-test-d2-d5.md) | **Bắt đầu từ đây**: hướng dẫn test D2–D5 bằng dữ liệu mẫu `mems_e2e_*` |
| [`docs/scope-backlog-2026-11-28.md`](docs/scope-backlog-2026-11-28.md) | Trạng thái D1–D6 và quyết định phase 1 |
| [`docs/phase-1/e2e/TEST-DATA.md`](docs/phase-1/e2e/TEST-DATA.md) | Tạo schema e2e, seed auto-schedule, chạy 5 service |
| [`docs/adr/0004-auto-schedule-khong-ghi-khi-chua-xac-nhan.md`](docs/adr/0004-auto-schedule-khong-ghi-khi-chua-xac-nhan.md) | Vì sao `/auto-generate` mặc định `dryRun=true` |
| [`AGENTS.md`](AGENTS.md) | Rule làm việc cho agent: chỉ sửa `frontend/`, stack, UI, verify |
| [`docs/trang-thai-hien-tai-2026-12-01.md`](docs/trang-thai-hien-tai-2026-12-01.md) | **Trạng thái hiện tại** (nhánh, số test, phần nào xong/còn thiếu) |
| [`docs/yeu-cau-be-con-thieu.md`](docs/yeu-cau-be-con-thieu.md) | Việc BE còn thiếu để FE hoàn thiện (kèm ưu tiên, bằng chứng) |
| [`docs/scope-can-chot-xep-lich.md`](docs/scope-can-chot-xep-lich.md) | Quyết định nghiệp vụ đã chốt cho xếp lịch tự động (D1, D7–D11, S1–S7) |
| [`docs/phase-1/api-contract.md`](docs/phase-1/api-contract.md) | Hợp đồng API theo phase 1 |
| [`docs/sprint4-fe-handoff.md`](docs/sprint4-fe-handoff.md) | Hợp đồng/bàn giao Sprint 4 cho frontend |
| [`docs/phase-1/e2e/TEST-DATA.md`](docs/phase-1/e2e/TEST-DATA.md) | Seed + kịch bản kiểm thử cách ly |
| [`docs/be-co-tren-nhanh-ma-chua-co-hien-tai-de-lam-fe.md`](docs/be-co-tren-nhanh-ma-chua-co-hien-tai-de-lam-fe.md) | Inventory endpoint BE dùng khi làm FE |
| [`docs/ui-conventions.md`](docs/ui-conventions.md) | Quy ước UI v2 (Astryx token, 5 state, BR-04/08, NFR-REL-001) |
| [`docs/phase-1/migrations/`](docs/phase-1/migrations/) | Migration 51–59 (không tự apply) |
| [`docs/api.md`](docs/api.md) | API auth, tổ chức, tài khoản, audit |
| [`docs/department-access.md`](docs/department-access.md) | Phân quyền theo phòng ban |
| [`docs/docker-postman-guide.md`](docs/docker-postman-guide.md) | Chạy bằng Docker và gọi Postman |
| `docs/MEMS_Backend_API_Documentation.docx` | Tài liệu API dạng Word |
| [`frontend/README.md`](frontend/README.md) | Hướng dẫn riêng cho frontend |

---

## 11. Triển khai (tuỳ chọn)

Mô hình nhóm đang dùng: **frontend trên Vercel** → **Cloudflare Quick Tunnel** →
**backend + MySQL chạy trên máy cá nhân**.

1. Chạy database và backend ở máy host (mục 4 và 6). Phải có gateway ở cổng 8080.
2. Cài `cloudflared`, chạy:

   ```powershell
   powershell -ExecutionPolicy Bypass -File scripts/start-tunnel.ps1
   ```

   Script mở tunnel tới `http://localhost:8080`, đọc URL công khai và tự cập nhật
   `frontend/vercel.json`. Sau đó commit + push để Vercel deploy lại.
3. Tunnel Quick của Cloudflare đổi URL mỗi lần khởi động lại → phải chạy lại script và
   commit `frontend/vercel.json` mỗi lần đổi.
4. Trước khi deploy backend mới: chạy các script bổ sung `06`, `10`, `07`, `08`, `09`
   rồi migration `51`–`59` trong `docs/phase-1/migrations` trên database đích.
5. Đặt biến môi trường trên máy chủ, không hardcode URL/secret trong source.

---

## 12. Lỗi thường gặp

| Hiện tượng | Nguyên nhân & cách xử lý |
|---|---|
| Không mở được `127.0.0.1:5173` | Vite lắng nghe IPv6. Dùng `localhost:5173`. |
| Frontend báo lỗi mạng | Gateway (8080) chưa chạy, hoặc gọi thẳng 8080 từ domain khác bị CORS chặn. Kiểm tra proxy/gateway. |
| Log backend báo không kết nối Eureka | Chạy native mà không tắt Eureka. Thêm `--eureka.client.enabled=false`. |
| `Unknown database 'mems_identity_db'` | Chưa nạp SQL mục 4. |
| Lỗi cú pháp ở `DEFAULT (UUID())` | MySQL cũ hơn 8.0.16. Nâng cấp MySQL. |
| `Access denied for user` | `DB_USERNAME` / `DB_PASSWORD` sai hoặc chưa đặt trong đúng cửa sổ terminal. |
| Đăng nhập `platform_admin` sai mật khẩu | Mã hiện tại không đặt lại mật khẩu. Đổi mật khẩu tài khoản cũ (xem mục 13) hoặc bật `SUPER_ADMIN_BOOTSTRAP_*` trên môi trường dev để tạo tài khoản mới. |
| Đăng nhập tài khoản mẫu trả 403 “no assigned roles” | Seed chạy trước khi IdentityService tạo role. Chạy lại seed (`db.sql` hoặc `docs/phase-1/e2e/seed-d2-d5.sql`) sau khi IdentityService đã khởi động. |
| FE gọi nhầm cổng / 404 khi test E2E | Dùng `VITE_API_TARGET` (không phải `VITE_API_PROXY_TARGET`); gateway E2E của `run-services.sh` là `9080`. |
| Gọi API trả 503 `IDENTITY_UNAVAILABLE` | IdentityService chưa chạy, thiếu `INTERNAL_API_KEY` khớp giữa hai service, hoặc chưa chạy `06_identity_department_access.sql` (thiếu cột `provisioned_by`). |
| Gọi API trả 403 `FORBIDDEN` | Tài khoản thiếu quyền, hoặc giáo viên nằm ngoài phòng ban của người gọi. |
| 409 `DATA_CHANGED` / `STATUS_CHANGED` | Gửi `version` cũ. Tải lại bản ghi rồi thao tác lại, không ghi đè. Lớp có `startDate` đã qua sẽ tự chuyển trạng thái và tăng `version` khi đọc danh sách. |
| 400 `MODULE_NOT_ENABLED` | Module `STUDENT_MANAGEMENT` chưa bật cho tổ chức. Bật trong `organization_module` hoặc qua console quản trị. |
| 409 `TEACHER_ASSIGNMENT_MODULE_ACTIVE` | Tổ chức đã bật module phân công giáo viên (Epic 12). Sprint 4 chỉ kiểm tra cờ, chưa triển khai luồng Epic 12. |
| Đăng nhập báo “Phiên đăng nhập đã hết hạn” | Token cũ không khớp `JWT_SECRET_BASE64` hiện tại. Đăng nhập lại. |

### Bẫy riêng của PowerShell

- `curl` là alias của `Invoke-WebRequest`; dùng `curl.exe` nếu cần curl thật.
- `Invoke-WebRequest` tự thêm `Expect: 100-continue`, có thể gây `502` giả qua proxy Vite.
- Truyền JSON có ngoặc kép rất dễ hỏng; ghi JSON ra file rồi dùng
  `curl.exe --data-binary "@body.json"`.
- `mysql ... < file.sql` không chạy trong PowerShell; dùng `cmd /c`, Git Bash hoặc Workbench.

---

## 13. Ghi chú bảo mật

- **Không commit `.env`.** Repo công khai; lộ khoá JWT là ai cũng ký được token.
- `IdentityDataInitializer` **không còn** đặt lại mật khẩu và `AuthService` **không còn**
  nhánh chấp nhận `123456`. Tài khoản cũ còn hash `123456` phải đăng nhập rồi gọi
  `POST /api/v1/auth/change-password` với `currentPassword` là mật khẩu hiện tại và
  `newPassword` ≥ 12 ký tự (≤ 72 byte UTF-8). Nếu không đăng nhập được, quản trị DB đặt
  hash mới bằng BCrypt rồi buộc người dùng đổi lại — **không** đặt lại mật khẩu production
  hàng loạt.
- Tạo tài khoản SUPER_ADMIN mới trên dev/staging bằng `SUPER_ADMIN_BOOTSTRAP_*`
  (`SUPER_ADMIN_BOOTSTRAP_ENABLED=true`): chỉ tạo khi email/username chưa tồn tại, cờ
  `must_change_password=1`, không ghi mật khẩu vào log. Tắt biến sau lần đăng nhập đầu.
- `INTERNAL_API_KEY` là khoá dùng chung giữa Identity và People. Đặt tối thiểu 32 ký tự,
  không gửi xuống frontend.
- Đổi `JWT_SECRET_BASE64` làm toàn bộ token cũ mất hiệu lực.
- CORS của service đọc từ `CORS_ALLOWED_ORIGINS`; CORS của gateway đang khai báo trực
  tiếp trong `backend/APIGateway/src/main/resources/application.yml` — đổi domain thì
  phải sửa file này.
- Đăng nhập sai bị giới hạn theo cặp **(username, IP)**: 5 lần/15 phút → khóa 15 phút;
  toàn bộ username đó sai 20 lần/15 phút → khóa 15 phút. Phản hồi luôn là 429 chung
  (`LOGIN_RATE_LIMITED`), không tiết lộ username có tồn tại; mỗi lần sai ghi `audit_log`
  (không ghi mật khẩu).

---

## 14. Hạn chế đã biết

- **Giao diện Sprint 4** (giáo viên, chuyên môn, gán giáo viên, đóng lớp) đã có trong
  frontend hiện tại; `docs/sprint4-fe-handoff.md` chỉ là tài liệu tra cứu.
- **ScheduleService và FacilityService** đã nối gateway, dùng được từ FE. Riêng luồng nháp
  `/schedules/drafts` mới có BE, chưa có UI hoàn chỉnh.
- **Auto-schedule**: `/auto-generate` đã deprecated và mặc định `dryRun=true` — chỉ ghi DB
  khi truyền rõ `dryRun=false` sau khi xác nhận nháp. Khi test không bấm “Xác nhận xếp lịch”.
- **Epic 12 (phân công giáo viên)** chưa triển khai. Sprint 4 chỉ kiểm tra module
  `TEACHER_ASSIGNMENT`; nếu module bật, API gán trực tiếp trả
  `409 TEACHER_ASSIGNMENT_MODULE_ACTIVE`.
- **Chưa gửi email** (quên/đặt lại mật khẩu, thông báo). Chưa có tự đăng ký giáo viên.
- **Trạng thái giảng dạy** đã có `PUT /teachers/{staffId}/teaching-status`
  (`DANG_DAY`, `TAM_NGHI`, `NGHI_VIEC`); đổi sang `NGHI_VIEC` vẫn cần xử lý lớp đang phụ
  trách theo quy trình phân công lại.
- **Không kiểm tra trùng lịch** khi gán giáo viên (ngoài phạm vi Sprint 4).
- **Xoá:** lớp và học sinh dùng xoá mềm (`deleted_at`); nhân sự, phòng ban, chức vụ bị
  xoá khỏi bảng (không có thùng rác/khôi phục).
- **OpenAPI/Swagger** chỉ có ở từng service (8081–8084), chưa gom qua gateway. Frontend
  đang viết tay DTO; có thể sinh type từ `/v3/api-docs` để tránh lệch.
- Các service đang để `spring.jpa.hibernate.ddl-auto=update`. **Luôn chạy script SQL
  trước**; không dựa vào Hibernate để tạo/sửa schema.

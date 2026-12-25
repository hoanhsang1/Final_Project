# MEMS — Hệ thống Quản lý Giáo dục theo Module (Single-Tenant / Self-Hosted)

Hệ thống quản lý giáo dục theo module triển khai **độc lập cho từng tổ chức (single-tenant / self-hosted)**. Mỗi trường hoặc trung tâm vận hành một bộ server và database riêng, tự động khởi tạo sạch tổ chức + tài khoản quản trị viên gốc (`OWNER`) khi khởi động lần đầu.

Repo gồm **backend microservices** (Java 17 / Spring Boot 3), **frontend** (React + TypeScript + Vite) và **Docker Compose**.

---

## 1. Kiến trúc & Cổng dịch vụ

```text
Trình duyệt (http://localhost:5173)
        │  /api/... (Vite dev proxy)
        ▼
API Gateway (8080)
  ├──► IdentityService (8081) ──► mems_identity_db  (Xác thực, RBAC, module, bootstrap)
  ├──► PeopleService   (8082) ──► mems_people_db    (Phòng ban, nhân sự, lớp, môn, CTĐT, duyệt)
  ├──► ScheduleService (8083) ──► mems_schedule_db  (Khung giờ, xếp lịch học, xếp lịch tự động)
  └──► FacilityService (8084) ──► mems_facility_db  (Phòng, thiết bị, sự cố, kho, sửa chữa)

EurekaServer (8761) — Service Discovery (dùng khi chạy Docker Compose)
MySQL 8.0+   (3306) — 4 database độc lập
```

| Thành phần | Cổng | Vai trò |
|---|---|---|
| Frontend (`frontend/`) | `5173` | React + TypeScript + Vite |
| `APIGateway` | `8080` | Cổng vào duy nhất cho frontend |
| `IdentityService` | `8081` | Xác thực JWT, tài khoản, phân quyền, module tổ chức, bootstrap |
| `PeopleService` | `8082` | Phòng ban, chức vụ, nhân sự, giáo viên, sinh viên, lớp, phê duyệt |
| `ScheduleService` | `8083` | Thời khóa biểu & xếp lịch tự động |
| `FacilityService` | `8084` | Cơ sở vật chất, thiết bị, sự cố & kho linh kiện |
| `EurekaServer` | `8761` | Service Registry |

---

## 2. Yêu cầu môi trường

- **MySQL 8.0.16+** (chạy trên máy host tại cổng `3306`, có đủ 4 database: `mems_identity_db`, `mems_people_db`, `mems_schedule_db`, `mems_facility_db`).
- **Docker & Docker Compose** *(khuyến nghị cho chạy toàn bộ hệ thống)*, **hoặc**:
  - **JDK 17+** (khuyến nghị 17 hoặc 21; dùng sẵn `mvnw` / `mvnw.cmd` trong từng service).
  - **Node.js 20+** (cho `frontend/`).

---

## 3. Chạy nhanh với Docker Compose (Khuyến nghị)

### Bước 1: Tạo file `.env` ở thư mục gốc
```bash
# Linux / macOS
cp .env.example .env

# Windows PowerShell
copy .env.example .env
```

Mở `.env` và điền các biến bắt buộc:
- `DB_USERNAME`, `DB_PASSWORD`: tài khoản MySQL trên máy host.
- `JWT_SECRET_BASE64`: chuỗi base64 của 32 byte ngẫu nhiên.
- `INTERNAL_API_KEY`: khóa bí mật giao tiếp nội bộ giữa các service (tối thiểu 32 ký tự).

Cách sinh khóa nhanh:
```bash
# Linux / macOS / Git Bash
openssl rand -base64 32    # -> JWT_SECRET_BASE64
openssl rand -hex 32       # -> INTERNAL_API_KEY
```
```powershell
# Windows PowerShell
[Convert]::ToBase64String((1..32 | ForEach-Object { Get-Random -Max 256 }))
```

### Bước 2: Chuẩn bị 4 database sạch trong MySQL
Tạo 4 database rỗng với bảng mã `utf8mb4`:
```sql
CREATE DATABASE IF NOT EXISTS mems_identity_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE DATABASE IF NOT EXISTS mems_people_db   CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE DATABASE IF NOT EXISTS mems_schedule_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE DATABASE IF NOT EXISTS mems_facility_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```
> **Lưu ý:** Không nạp dữ liệu mẫu khi triển khai sạch cho tổ chức mới. Các script nâng cấp schema nằm trong `docs/phase-1/migrations/`.

### Bước 3: Build và khởi chạy Backend
```bash
docker compose up -d --build
```
Khi `identity-org-service` khởi động trên database chưa có `OWNER`, `IdentityDataInitializer` sẽ tự động (idempotent):
1. Seed danh mục `role`, `permission`, `permission_bundle`, `module`.
2. Tạo 1 bản ghi `Organization` (mặc định `Default Organization` hoặc theo `BOOTSTRAP_ORG_NAME`).
3. Kích hoạt sẵn các module trong `BOOTSTRAP_MODULES` (mặc định `STUDENT_MANAGEMENT,SCHEDULE_MANAGEMENT,FACILITY_MANAGEMENT`).
4. Tạo tài khoản `OWNER` gốc (mặc định `admin` / `admin` hoặc theo `BOOTSTRAP_ADMIN_USERNAME` / `BOOTSTRAP_ADMIN_PASSWORD`, mã hóa bằng `BCryptPasswordEncoder`).

Kiểm tra trạng thái / log:
```bash
docker compose ps
docker logs -f mems-identity-org
```

### Bước 4: Chạy Frontend
```bash
cd frontend
npm ci
npm run dev
```
Mở **http://localhost:5173** và đăng nhập với tài khoản mặc định `admin` / `admin` (hoặc tài khoản bạn đã cấu hình trong `.env`).

---

## 4. Chạy Backend Native (Không dùng Docker)

Phù hợp khi debug từng service hoặc máy ít RAM. Mở các cửa sổ terminal riêng, đặt biến môi trường rồi chạy từng service (có thể tắt Eureka bằng `--eureka.client.enabled=false`).

Build JAR bằng Maven Wrapper trong thư mục từng service:
```powershell
# Windows (dùng .\mvnw.cmd; Linux/macOS dùng ./mvnw)
cd backend\IdentityService; .\mvnw.cmd package -DskipTests
cd ..\PeopleService; .\mvnw.cmd package -DskipTests
cd ..\ScheduleService; .\mvnw.cmd package -DskipTests
cd ..\FacilityService; .\mvnw.cmd package -DskipTests
cd ..\APIGateway; .\mvnw.cmd package -DskipTests
```

Chạy theo thứ tự (PowerShell):

**1) IdentityService (`8081`):**
```powershell
$env:DB_URL = "jdbc:mysql://localhost:3306/mems_identity_db"
$env:DB_USERNAME = "<từ .env>"
$env:DB_PASSWORD = "<từ .env>"
$env:JWT_SECRET_BASE64 = "<từ .env>"
$env:INTERNAL_API_KEY = "<từ .env>"
$env:PEOPLE_SERVICE_URL = "http://localhost:8082"
java -jar backend\IdentityService\target\IdentityService-0.0.1-SNAPSHOT.jar --eureka.client.enabled=false
```

**2) PeopleService (`8082`):**
```powershell
$env:DB_URL = "jdbc:mysql://localhost:3306/mems_people_db"
$env:DB_USERNAME = "<từ .env>"
$env:DB_PASSWORD = "<từ .env>"
$env:JWT_SECRET_BASE64 = "<từ .env>"
$env:INTERNAL_API_KEY = "<từ .env>"
$env:IDENTITY_SERVICE_URL = "http://localhost:8081"
$env:PEOPLE_SERVICE_URL = "http://localhost:8082"
java -jar backend\PeopleService\target\PeopleService-0.0.1-SNAPSHOT.jar --eureka.client.enabled=false
```

**3) ScheduleService (`8083`) & FacilityService (`8084`):**
Cấu hình tương tự với `DB_URL` trỏ vào `mems_schedule_db` / `mems_facility_db` và các biến `IDENTITY_SERVICE_URL`, `PEOPLE_SERVICE_URL`, `FACILITY_SERVICE_URL`, `SCHEDULE_SERVICE_URL`.

**4) APIGateway (`8080`):**
```powershell
$env:IDENTITY_SERVICE_URL = "http://localhost:8081"
$env:PEOPLE_SERVICE_URL = "http://localhost:8082"
$env:SCHEDULE_SERVICE_URL = "http://localhost:8083"
$env:FACILITY_SERVICE_URL = "http://localhost:8084"
java -jar backend\APIGateway\target\APIGateway-0.0.1-SNAPSHOT.jar --eureka.client.enabled=false
```

---

## 5. Biến môi trường cấu hình

| Biến | Mặc định | Mô tả |
|---|---|---|
| `DB_USERNAME` / `DB_PASSWORD` | *(bắt buộc)* | Tài khoản kết nối MySQL |
| `JWT_SECRET_BASE64` | *(bắt buộc)* | Khóa ký JWT HS256 (base64 của 32 byte) |
| `INTERNAL_API_KEY` | *(bắt buộc)* | Khóa xác thực gọi nội bộ `/internal/**` (≥ 32 ký tự) |
| `BOOTSTRAP_ENABLED` | `true` | Tự động bootstrap nếu DB chưa có `OWNER` |
| `BOOTSTRAP_ORG_NAME` | `Default Organization` | Tên tổ chức được tạo khi khởi động lần đầu |
| `BOOTSTRAP_ORG_TYPE` | `SCHOOL` | Loại tổ chức (`SCHOOL` hoặc `CENTER`) |
| `BOOTSTRAP_MODULES` | `STUDENT_MANAGEMENT,SCHEDULE_MANAGEMENT,FACILITY_MANAGEMENT` | Danh sách module kích hoạt sẵn |
| `BOOTSTRAP_ADMIN_USERNAME` | `admin` | Tên đăng nhập tài khoản `OWNER` gốc |
| `BOOTSTRAP_ADMIN_EMAIL` | `admin@local.mems` | Email tài khoản `OWNER` gốc |
| `BOOTSTRAP_ADMIN_PASSWORD` | `admin` | Mật khẩu tài khoản `OWNER` gốc (băm bằng BCrypt) |
| `BOOTSTRAP_FORCE_PASSWORD_CHANGE` | `false` | Đặt `true` để ép đổi mật khẩu ở lần đăng nhập đầu |
| `CORS_ALLOWED_ORIGINS` | `http://localhost:5173,http://127.0.0.1:5173,https://*.vercel.app` | Danh sách origin được phép gọi API |

### Frontend (`frontend/.env.example`)
- `VITE_DATA_SOURCE=api` (mặc định gọi backend thật qua Gateway; chỉ dùng `mock` khi test UI độc lập).
- `VITE_API_BASE_URL=/api/v1`
- `VITE_API_PROXY_TARGET=http://localhost:8080`

---

## 6. Kiểm thử (Build & Test)

**Backend:**
```bash
cd backend/IdentityService && ./mvnw test
cd backend/APIGateway      && ./mvnw test
cd backend/PeopleService   && ./mvnw test
cd backend/ScheduleService && ./mvnw test
cd backend/FacilityService && ./mvnw test
```
*(Trên Windows PowerShell dùng `.\mvnw.cmd test`.)*

**Frontend:**
```bash
cd frontend
npm run build    # tsc -b && vite build
npm test         # vitest run
```

---

## 7. Lưu ý bảo mật khi bàn giao server mới

1. **Đổi mật khẩu ngay sau lần đăng nhập đầu tiên** nếu khởi tạo bằng `admin` / `admin` (hoặc đặt sẵn `BOOTSTRAP_ADMIN_PASSWORD` mạnh và `BOOTSTRAP_FORCE_PASSWORD_CHANGE=true`).
2. **Sinh mới `JWT_SECRET_BASE64` và `INTERNAL_API_KEY` riêng** cho từng tổ chức, không dùng chung giữa các server.
3. **Không commit file `.env`** lên Git.
4. **Không bật `VITE_DATA_SOURCE=mock`** trên bản build production.

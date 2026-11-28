# Combine FE Astryx with BE test/all-in-one Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Tạo một repo chạy được gồm FE Astryx hiện tại + BE từ `origin/test/all-in-one`, verify được bằng FE test/build và smoke runtime không ghi DB.

**Architecture:** Tách nhánh mới từ `ec1ea98`, thay toàn bộ cây `backend/` và file hạ tầng BE bằng bản all-in-one, giữ nguyên `frontend/`. FE dùng `VITE_API_TARGET=http://127.0.0.1:9080` để proxy tới gateway; BE chạy 5 service trên 9080–9084 với 4 schema `mems_e2e_*` cách ly.

**Tech Stack:** React + TypeScript + Vite + Vitest (FE); Java/Spring Boot + Maven (BE); MySQL 8; PowerShell (Windows runtime script).

**Spec:** `docs/superpowers/specs/2026-11-28-combine-fe-be-design.md`

## Global Constraints

- Nhánh gộp: `feat/combine-fe-be-all-in-one-20261128`, tách từ `chore/role-page-gaps-20261127` @ `ec1ea98`.
- Không đẩy `origin/main`; chỉ push nhánh gộp khi user yêu cầu.
- Giữ nguyên tuyệt đối `frontend/src/**`, `frontend/package.json`, `frontend/vite.config.ts`, `frontend/tsconfig*.json` so với `ec1ea98`; nếu phải sửa các file này, dừng và hỏi lại user. (Vitest config nằm trong `vite.config.ts`, không có file `frontend/vitest.config.ts`.) Ngoại lệ duy nhất: `frontend/.env.example` được đồng bộ từ all-in-one theo design doc.
- Không copy FE từ `origin/main` hoặc `origin/test/all-in-one`.
- Tài khoản smoke: `e2e_owner` / `Sample@123456`, `e2e_teacher1`, `e2e_student`. Không dùng `demo_owner`, `vyvy`, `demo_student`.
- Không dùng departmentId `965f9d17-…` hay classId `9f05ed1c-…` của nhánh cũ.
- Auto-schedule trong mọi kiểm chứng chỉ `dryRun=true`; không bấm/nhận "Xác nhận xếp lịch"; không thao tác ghi DB từ UI.
- Cổng runtime: gateway `9080`, Identity `9081`, People `9082`, Schedule `9083`, Facility `9084`.
- FE chạy với `VITE_API_TARGET=http://127.0.0.1:9080`; không sửa `frontend/vite.config.ts`.
- Nếu smoke phát hiện lỗi BE, sửa trên nhánh gộp (không sửa nhánh cũ, không sửa `origin/main`).
- Đường dẫn script 25 case cũ: `C:\Users\night\AppData\Local\Temp\opencode\be-runtime\use-case-schedule-full.mjs`.
- Node portable: `C:\Users\night\AppData\Local\Temp\node-v22.20.0-win-x64` (`npx.cmd`, `npm.cmd`).

## Review Focus

- FE tree bị thay ngoài ý muốn khi checkout `backend/` → Task 1 buộc `git diff --exit-code ec1ea98 -- frontend/` trống trước commit.
- FE proxy dùng tên biến khác all-in-one (`VITE_API_TARGET` vs `VITE_API_PROXY_TARGET`) → Task 4 chạy FE với `VITE_API_TARGET` và curl qua 5173 phải ra response của gateway, không phải 404/CORS.
- Auto-schedule payload có 2 field thừa (`sessionsPerWeek`, `sessionMinutes`) → Task 4 có case gửi đủ field, expect HTTP 200/response `summary`, không 400.
- Quyền lowercase của all-in-one bị FE/BE hiểu sai (403) → Task 4 gọi `room-suggestions`, `impacts`, lịch department bằng `e2e_teacher1` và `e2e_student`, expect không 403 do thiếu alias.
- Gateway thiếu route facility → Task 4 gọi `GET /api/departments/{id}/facilities/rooms` qua 9080, expect 200 thay vì 404.
- Script `run-services.sh` là bash trên máy Windows → Task 3 tạo PowerShell script riêng và kiểm tra 5 port listening.

---

### Task 1: Tạo nhánh gộp và thay backend

**Files:**
- Thay toàn bộ: `backend/**`
- Thay/đồng bộ: `db.sql`, `.env.example`, `frontend/.env.example`, `README.md`, `docs/phase-1/**`
- Giữ nguyên: mọi file dưới `frontend/` trừ `frontend/.env.example` (được thay theo design doc)
- Test: kết quả `git diff`

**Interfaces:**
- Consumes: HEAD `ec1ea98`, ref `origin/test/all-in-one`.
- Produces: nhánh `feat/combine-fe-be-all-in-one-20261128` với backend all-in-one, sẵn sàng build.

- [ ] **Step 1: Tạo nhánh từ HEAD hiện tại**

```powershell
git switch chore/role-page-gaps-20261127
git pull --ff-only origin chore/role-page-gaps-20261127
git switch -c feat/combine-fe-be-all-in-one-20261128
```

Expected: HEAD = `ec1ea984a557437a5563e7324740c22cf8e638d7`, working tree sạch.

- [ ] **Step 2: Thay backend và file hạ tầng BE bằng all-in-one**

```powershell
git checkout origin/test/all-in-one -- backend db.sql .env.example frontend/.env.example README.md docs/phase-1
```

Expected: `git status --short` chỉ liệt kê file backend/hạ tầng; không có `frontend/src/**`.

- [ ] **Step 3: Kiểm tra FE không đổi và BE khớp nguồn**

```powershell
git diff --exit-code ec1ea98 -- frontend/src frontend/package.json frontend/vite.config.ts frontend/tsconfig.json frontend/tsconfig.node.json
git diff --exit-code origin/test/all-in-one -- backend
git diff --exit-code origin/test/all-in-one -- frontend/.env.example
```

Expected: cả 3 lệnh exit 0. Nếu lệnh đầu fail → dừng, revert, báo user.

- [ ] **Step 4: Commit**

```powershell
git add -A
git commit -m "feat: combine Astryx frontend with test/all-in-one backend"
```

Expected: commit mới trên nhánh gộp; nhánh cũ vẫn ở `ec1ea98`.

---

### Task 2: Verify tĩnh FE và build BE

**Files:** không đổi trừ khi phát hiện lỗi contract; mọi sửa_write phải nằm trên nhánh gộp.

**Interfaces:**
- Consumes: tree sau Task 1.
- Produces: bằng chứng FE xanh và 5 jar BE build được.

- [ ] **Step 1: Chạy FE test/lint/typecheck**

```powershell
$env:PATH = 'C:\Users\night\AppData\Local\Temp\node-v22.20.0-win-x64;' + $env:PATH
npx.cmd vitest run
npm.cmd run lint
npx.cmd tsc -b --pretty false
```

Expected: `63 files / 517 tests PASS`, lint exit 0, tsc exit 0. Nếu fail do contract BE mới, ghi lỗi cụ thể và sửa ở Task 2 Step 3.

- [ ] **Step 2: Build/package 5 service BE**

```powershell
$services = @('IdentityService','PeopleService','ScheduleService','FacilityService','APIGateway')
foreach ($s in $services) { Push-Location "backend/$s"; ./mvnw.cmd -o -DskipTests package; if ($LASTEXITCODE -ne 0) { throw "build failed: $s" }; Pop-Location }
```

Expected: 5 file `target/*-0.0.1-SNAPSHOT.jar` tồn tại. Nếu `mvnw.cmd` thiếu, dùng `mvn -o -DskipTests package`.

- [ ] **Step 3: Sửa lỗi build/contract nếu có, rồi commit**

Chỉ sửa trên nhánh gộp. Mỗi lỗi sửa kèm lệnh chạy lại đúng lệnh ở Step 1 hoặc Step 2 và output xanh.

```powershell
git add -A
git commit -m "fix: align combined project with all-in-one backend contract"
```

Nếu không có lỗi, ghi rõ "không có thay đổi" và bỏ qua commit này.

---

### Task 3: Chuẩn bị runtime Windows

**Files:**
- Create: `scripts/start-all-in-one.ps1`
- Create (local, không commit): `.env`

**Interfaces:**
- Consumes: 5 jar từ Task 2, `.env.example` từ Task 1.
- Produces: 5 service listening trên 9080–9084, sẵn cho Task 4.

- [ ] **Step 1: Tạo `.env` từ mẫu và kiểm tra biến bắt buộc**

```powershell
Copy-Item .env.example .env
Get-Content .env | Select-String 'DB_USERNAME|DB_PASSWORD|JWT_SECRET_BASE64|INTERNAL_API_KEY'
```

Expected: đủ 4 key có giá trị. Điền giá trị local nếu trống; không commit `.env`.

- [ ] **Step 2: Tạo script PowerShell khởi động 5 service**

Viết `scripts/start-all-in-one.ps1` dựa trên `docs/phase-1/e2e/run-services.sh`, với các giá trị cố định:

- `BASE_PORT=9080`, `SCHEMA_PREFIX=mems_e2e_`
- Mỗi service chạy `java -Duser.timezone=Asia/Ho_Chi_Minh -jar <jar> --server.port=<port> --eureka.client.register-with-eureka=false --eureka.client.fetch-registry=false`
- Truyền `DB_URL` theo từng schema `{identity,people,schedule,facility}_db`, `IDENTITY_SERVICE_URL`, `PEOPLE_SERVICE_URL`, `FACILITY_SERVICE_URL`, `SCHEDULE_SERVICE_URL`, `INTERNAL_API_KEY`, `JWT_SECRET_BASE64`
- `OWNER_BOOTSTRAP_ENABLED=false`, `SUPER_ADMIN_BOOTSTRAP_ENABLED=false`, `SCHEDULE_APPROVAL_ENABLED=false`, `SCHEDULE_OUTSIDE_BOOKING_ENABLED=false`
- Refuse start nếu port đã bị chiếm; in ra "All services are up" khi cả 5 port trả lời.

- [ ] **Step 3: Clone 4 schema cách ly và bật service**

```powershell
# Chạy SQL/seed từ docs/phase-1/e2e theo hướng dẫn TEST-DATA.md, cách A
powershell.exe -NoProfile -ExecutionPolicy Bypass -File 'scripts/start-all-in-one.ps1'
```

Expected: 5 port 9080–9084 listening. Kiểm tra:

```powershell
9080..9084 | ForEach-Object { Test-NetConnection 127.0.0.1 -Port $_ | Select-Object RemotePort,TcpTestSucceeded }
```

- [ ] **Step 4: Commit script**

```powershell
git add scripts/start-all-in-one.ps1
git commit -m "chore: add Windows runtime script for combined project"
```

Expected: script được commit; `.env` không nằm trong commit.

---

### Task 4: Smoke runtime và chạy lại 25 use-case

**Files:**
- Modify: `C:\Users\night\AppData\Local\Temp\opencode\be-runtime\use-case-schedule-full.mjs`
- Modify: `D:\Đồ án tốt nghiệp\Ảnh FE - Hệ thống lịch\README-ảnh.md`
- Create: ảnh PNG mới trong cùng thư mục

**Interfaces:**
- Consumes: gateway 9080, account `e2e_owner`, script Task 3.
- Produces: kết quả 0 FAIL + ảnh chứng minh.

- [ ] **Step 1: Smoke contract qua gateway**

```powershell
curl.exe -s -o NUL -w '%{http_code}' -X POST http://127.0.0.1:9080/api/v1/auth/login -H 'Content-Type: application/json' -d '{"username":"e2e_owner","password":"Sample@123456"}'
```

Expected: `200`. Nếu `404` → sai route gateway; nếu `401` → sai account/schema. Dừng và sửa trước khi chạy tiếp.

- [ ] **Step 2: Smoke 5 input rủi ro của Review Focus**

Với token từ Step 1, lấy departmentId/classId thật từ seed `docs/phase-1/e2e/TEST-DATA.md` hoặc API `/api/departments`, rồi gọi:

- `GET /api/departments/{id}/schedules` bằng `e2e_owner` → 200
- `GET /api/departments/{id}/schedules/room-suggestions` bằng `e2e_teacher1` → 200 (không 403)
- `GET /api/departments/{id}/schedules/impacts` bằng `e2e_owner` → 200 (không 403)
- `GET /api/departments/{id}/facilities/rooms` qua 9080 → 200 (không 404)
- `POST /api/departments/{id}/schedules/auto-generate?dryRun=true` với payload đủ `classIds/dateFrom/dateTo/slots/sessionDays/sessionsPerWeek/sessionMinutes` → 200 + `summary`

Expected: không có 403 do alias quyền, không 404 route, không 400 do field thừa. Ghi lại status từng case.

- [ ] **Step 3: Cập nhật script 25 case**

Trong `use-case-schedule-full.mjs`: đổi base URL sang `http://127.0.0.1:9080`, account sang `e2e_owner`/`e2e_teacher1`/`e2e_student` với `Sample@123456`, lấy departmentId/classId từ seed, đảm bảo mọi lời gọi auto-generate dùng `dryRun=true` và không có bước xác nhận. Chụp ảnh cả case blocked/fail như cũ.

- [ ] **Step 4: Chạy FE + bộ 25 case**

```powershell
# Terminal FE
$env:VITE_API_TARGET='http://127.0.0.1:9080'
npm.cmd run dev -- --host 127.0.0.1 --port 5173

# Terminal khác
$env:PATH = 'C:\Users\night\AppData\Local\Temp\node-v22.20.0-win-x64;' + $env:PATH
node.exe 'C:\Users\night\AppData\Local\Temp\opencode\be-runtime\use-case-schedule-full.mjs'
```

Expected: `0 FAIL`. Các case từng BLOCKED phải PASS hoặc có lý do rõ ràng; nếu vẫn lỗi, sửa BE trên nhánh gộp rồi chạy lại Step 2–4.

- [ ] **Step 5: Cập nhật index ảnh và commit**

Ghi rõ account/cổng mới, ngày chạy, bảng kết quả 25 case vào `README-ảnh.md`; sao chép PNG mới vào `D:\Đồ án tốt nghiệp\Ảnh FE - Hệ thống lịch`.

```powershell
git add docs scripts
git commit -m "docs: record combined project smoke results"
```

Expected: README phản ánh đúng kết quả thật; không tự ý đổi số liệu.

---

### Task 5: Bàn giao

**Files:** không bắt buộc; chỉ commit nếu có chỉnh sửa phát sinh ở Task 4.

**Interfaces:**
- Consumes: kết quả Task 1–4.
- Produces: cây sạch, service đã tắt, sẵn sàng push theo yêu cầu.

- [ ] **Step 1: Tắt hết service test**

```powershell
Get-NetTCPConnection -State Listen -LocalPort 9080,9081,9082,9083,9084,5173 -ErrorAction SilentlyContinue | Select-Object LocalPort,OwningProcess
```

Expected: không còn process nào listening sau khi dừng script/FE; không còn Java/Node/Chrome sót.

- [ ] **Step 2: Chạy lại verification cuối**

```powershell
git status --short
git diff --exit-code ec1ea98 -- frontend/src frontend/package.json frontend/vite.config.ts frontend/tsconfig.json frontend/tsconfig.node.json
git log --oneline -5
```

Expected: working tree sạch (trừ file ảnh ngoài repo), FE không đổi so với `ec1ea98`, log có các commit gộp.

- [ ] **Step 3: Báo cáo và chờ lệnh push**

Báo cho user: nhánh hiện tại, số commit mới, kết quả FE/BE/smoke, 5 input rủi ro, ảnh. **Không push** nếu user chưa yêu cầu; nếu user yêu cầu:

```powershell
git push -u origin feat/combine-fe-be-all-in-one-20261128
```

Expected: remote nhánh gộp khớp local; `origin/main` không bị đụng.

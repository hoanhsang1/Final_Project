# Phạm vi Quản lý thiết bị — chốt ngày 11/12/2026

> Tài liệu làm việc. Chốt với người phụ trách nghiệp vụ ngày 11/12/2026.
> Hiện trạng code: `frontend/src/features/facility`, `backend/FacilityService`.
> Bổ sung cho `docs/scope-cau-hoi-can-chot.md` §4 (đã đánh dấu quyết định).

## 1. Quyết định đã chốt

| # | Câu hỏi | Chốt |
|---|---|---|
| 1 | Mượn–trả thiết bị | **Không làm đợt này** (cần bảng phiếu mượn; để sau) |
| 2 | Bảo trì định kỳ | **Không làm đợt này** (cần lịch/chu kỳ/chi phí; để sau) |
| 3 | Điều chuyển thiết bị giữa phòng ban | **Không làm đợt này**; thiết bị vẫn gắn 1 phòng ban |
| 4 | Ai báo sự cố | **Nhân viên và học sinh** đều báo được |
| 5 | Ai xử lý sự cố | **Người được phân công**; người có quyền quản lý CSVC cũng xử lý được (tránh tắc khi người được phân công vắng) |
| 6 | Ảnh sự cố | **1 ảnh/sự cố**, lưu trên máy chủ, tải trực tiếp từ trình duyệt |
| 7 | Học sinh báo cho thiết bị nào | **Chỉ thiết bị trong phòng học của lớp mình** |

## 2. Định nghĩa nghiệp vụ dùng trong đợt này

- **Phòng học của lớp** = các phòng có buổi học (`session.room_id`) của lớp mà học sinh đang thuộc.
  Lớp chưa có buổi học → màn hình báo "Lớp của bạn chưa có lịch học nên chưa báo sự cố được".
- **Người được phân công** = nhân viên thuộc phòng ban của thiết bị **và** có quyền
  `facility.issue.resolve`. Không cho phân công người không xử lý được.
- **Đang chờ ai** = sự cố có `assigned_to` và trạng thái khác `resolved`.
- **Việc của tôi** = sự cố `assigned_to` là chính mình, chưa xử lý.
- Học sinh chỉ thấy sự cố **do chính mình báo**; không thấy sự cố của bạn khác.

## 3. Trong phạm vi đợt này

1. **Tìm/lọc thiết bị** theo tên, mã tài sản, phòng, trạng thái (thay vì tải hết danh sách).
2. **Xem lại thiết bị đã vô hiệu hoá** và **khôi phục** (hiện xoá mềm làm thiết bị biến mất vĩnh viễn).
3. **Lịch sử trạng thái thiết bị**: ai đổi, từ trạng thái nào sang trạng thái nào, khi nào, vì sao.
4. **Sự cố có phân công**: chọn người xử lý, hiện "đang chờ ai", hàng đợi "Việc của tôi",
   chỉ người được phân công (hoặc người quản lý CSVC) được bấm "Đã xử lý".
5. **Học sinh báo sự cố** cho thiết bị trong phòng của lớp mình + xem sự cố mình đã báo.
6. **Tải 1 ảnh** cho mỗi sự cố (JPG/PNG/WEBP ≤ 5 MB), lưu file trên máy chủ.
7. **Hiện tên người báo / người xử lý / ngày** trên bảng sự cố (không hiện mã người dùng).

## 4. Ngoài phạm vi (ghi để không trôi scope)

Mượn–trả, bảo trì định kỳ + chi phí, kiểm kê/QR/barcode, báo cáo–thống kê, điều chuyển
giữa phòng ban, nhiều kho/đa cơ sở, phân quyền chi tiết theo từng phòng.

## 5. Thay đổi dữ liệu

Migration mới `docs/phase-1/migrations/60_facility_issue_assignment.sql` (chỉ thêm cột, có
`IF NOT EXISTS` tương đương — MySQL 8 không hỗ trợ `ADD COLUMN IF NOT EXISTS` nên script
kiểm tra `information_schema` trước khi thêm):

```sql
-- incident_report: người được phân công + người xử lý
assigned_to   CHAR(36) NULL
assigned_at   DATETIME(3) NULL
resolved_by   CHAR(36) NULL
INDEX idx_incident_assignee (org_id, assigned_to, status)
```

Không đổi `equipment_status_log` (đã đủ `changed_by/old_status/new_status/reason/changed_at`).
Không đổi `equipment` (đã có `deleted_at` cho vô hiệu hoá/khôi phục).

## 6. API dự kiến

### FacilityService (qua gateway `/api/...`)

| Method | Đường dẫn | Quyền | Việc |
|---|---|---|---|
| GET | `/departments/{d}/facilities/equipment?q=&status=&roomId=&includeDeleted=` | `facility.equipment.view` | Danh sách + lọc + gồm cả đã vô hiệu hoá |
| POST | `/departments/{d}/facilities/equipment/{id}/restore` | `facility.equipment.update` | Khôi phục thiết bị đã vô hiệu hoá |
| GET | `/departments/{d}/facilities/equipment/{id}/history` | `facility.equipment.view` | Lịch sử trạng thái (kèm tên người đổi) |
| GET | `/departments/{d}/facilities/issues?status=&assignee=me` | `facility.issue.resolve`/`report` | Thêm lọc "việc của tôi" |
| GET | `/departments/{d}/facilities/issue-assignees` | `facility.issue.resolve` | Danh sách người có thể phân công |
| POST | `/departments/{d}/facilities/issues/{id}/assign` | `facility.issue.resolve` | Phân công người xử lý |
| POST | `/departments/{d}/facilities/issues/{id}/photo` | `facility.issue.report` | Tải 1 ảnh, trả `photoUrl` |
| GET | `/api/facility-files/{fileName}` | công khai (tên không đoán được) | Trả file ảnh để hiển thị |

### FacilityService — tự phục vụ cho học sinh (không cần mã phòng ban)

| Method | Đường dẫn | Việc |
|---|---|---|
| GET | `/my/facility-issues/rooms` | Phòng của lớp học sinh đang học |
| GET | `/my/facility-issues/equipment?roomId=` | Thiết bị trong các phòng đó |
| GET | `/my/facility-issues` | Sự cố do chính mình báo |
| POST | `/my/facility-issues` | Báo sự cố (server kiểm thiết bị thuộc phòng của lớp) |

Chặn bằng `role == STUDENT` lấy từ JWT; không thêm mã quyền mới.

### API nội bộ mới

- **PeopleService** `GET /internal/users/lookup?orgId=&ids=a,b` → `[{userId, fullName, departmentId}]`
  (tra `staff_profile` + `student`, thiếu thì trả tên rỗng).
- **PeopleService** `GET /internal/departments/{id}/facility-resolvers?orgId=` → nhân viên phòng ban
  có `facility.issue.resolve` (dùng cho danh sách phân công).
- **ScheduleService** `GET /internal/classes/rooms?orgId=&classIds=a,b` → tập `room_id` của các lớp
  (dùng để xác định "phòng học của lớp").
- **FacilityService** thêm `PeopleDirectoryClient`, `ScheduleLookupClient` (RestTemplate +
  `X-Internal-Api-Key`, cùng kiểu với `ScheduleService/PeopleClient`). People/Schedule lỗi →
  tên hiển thị "Không xác định", không chặn thao tác khác.

### Gateway

Thêm route (backend/APIGateway/application.yml):

- `/api/my/facility-issues/**` → FacilityService, `StripPrefix=1`
- `/api/facility-files/**` → FacilityService, `StripPrefix=1` (GET công khai trong SecurityConfig)

## 7. Thay đổi FE

| Màn | Việc |
|---|---|
| `/to-chuc/co-so-vat-chat` (CSVC) | Ô tìm + lọc trạng thái/phòng; tab "Đã vô hiệu hoá" + nút Khôi phục; nút "Lịch sử" mở panel; form sự cố có tải ảnh (1 ảnh, xem trước); cột "Người báo/Người xử lý"; nút "Phân công"; bộ lọc "Việc của tôi" |
| `/dao-tao/bao-su-co` (mới, cho học sinh) | Danh sách phòng của lớp → thiết bị trong phòng → báo sự cố + 1 ảnh → danh sách sự cố của tôi |
| Menu | Học sinh thấy "Báo sự cố thiết bị" trong `/dao-tao`; nhân viên giữ mục CSVC hiện có |
| Dùng chung | Ngày `dd/MM/yyyy`, giờ 24h; nhãn trạng thái đã có chữ + màu; 5 trạng thái màn hình |

## 8. Thứ tự thi công (lát cắt)

| # | Lát cắt | Kiểm chứng |
|---|---|---|
| 1 | Migration 60 + `GET history` + lọc/khôi phục thiết bị (BE) | `FacilityServiceTest` + `mvn test` |
| 2 | Phân công sự cố + danh sách người xử lý + siết quyền resolve (BE) | unit test quyền |
| 3 | API nội bộ People/Schedule + tự phục vụ học sinh (BE) | unit test + gọi thật qua gateway |
| 4 | Tải 1 ảnh + route file + gateway (BE) | upload thật, mở ảnh |
| 5 | FE CSVC: tìm/lọc, đã vô hiệu hoá/khôi phục, lịch sử, phân công, việc của tôi, ảnh | Vitest + Playwright mock |
| 6 | FE học sinh: `/dao-tao/bao-su-co` | Vitest + Playwright mock |
| 7 | E2E API thật + cập nhật `e2e-report.md`, `TEST-DATA.md`, `trang-thai` | T1–T14 không hồi quy + bộ real-api |

## 9. Điểm cần theo dõi

- `equipment` trên schema live có `department_id` nhờ bootstrap bù cột, không có trong
  `04_facility_db.sql` gốc → migration 60 phải chạy được trên cả hai trạng thái.
- `equipment.asset_code` duy nhất theo `(org_id, asset_code)` — lỗi trùng mã đang trả
  `SAVE_FAILED` chung; nên dịch riêng khi làm màn thêm/sửa.
- `reason` trong `equipment_status_log` hiện là tiếng Anh viết cứng trong service
  (`Updated by facility management`, `Issue reported`, `Issue resolved`) → phải đổi sang
  tiếng Việt trước khi hiện lịch sử cho người dùng.
- Tên người trong lịch sử lấy từ People; nếu dịch vụ People không sẵn sàng thì hiện
  "Không xác định" chứ không làm hỏng màn.
- Ảnh công khai theo tên file UUID; không dùng tên gốc để tránh đoán/duyệt thư mục.

---
name: mems-qa-workflow
description: Kỹ năng QA Engineer cho dự án MEMS. Kích hoạt khi viết test JUnit 5/Vitest, kiểm thử phân quyền RBAC/IDOR, kiểm thử Auto-Schedule (Hard/Soft Constraints, Room Schedule, available-rooms), hoặc lập báo cáo kiểm thử.
---

# QA & Verification Workflow – MEMS

## 1. Nguyên tắc kiểm thử bắt buộc
- **Không bịa kết quả:** Chỉ đánh dấu `PASS` khi đã chạy thực tế sau lần sửa code cuối cùng và thấy toàn bộ case pass. Chưa chạy thì ghi rõ `NOT TESTED`.
- **Bảo vệ dữ liệu thật:** Không reset database, không xóa dữ liệu thật hoặc lịch học `CONFIRMED`. Dữ liệu test tạo tạm phải dùng prefix riêng (ví dụ `TST_...`) và dọn sạch sau khi kiểm thử.
- **Không hạ chuẩn bảo mật để pass test:** Không tắt `OrganizationModuleGuard`, không nới lỏng `SecurityFilterChain`, không nới Hard Constraints của `AutoScheduleSolver`.

## 2. Kiểm thử RBAC & IDOR (5 Role + Phòng ban động)
Kiểm tra cả **Backend API trực tiếp** (qua `APIGateway :8080`) lẫn **Frontend UI**:
- **5 Role nền:** `OWNER`, `MANAGER`, `STAFF`, `TEACHER`, `STUDENT`.
- **Không giả định chức vụ cứng:** Các bộ quyền của `MANAGER`/`STAFF` phụ thuộc vào `position_permission` được cấu hình cho chức vụ; khi test phải đối chiếu quyền thực tế trong JWT/AccessProfile.
- **Các case bắt buộc:**
  - `TEACHER` chỉ xem/đăng ký lịch bận của chính mình (`schedule.availability.self`), không xem/duyệt lịch bận người khác (`403`), không tự duyệt yêu cầu của mình.
  - `TEACHER` / `STUDENT` gọi endpoint quản trị (`workload defaults`, `org settings`, `create member`, `approve transfer`) phải trả `403`.
  - `OWNER` chỉ xem License/Module chỉ đọc, không tự mở khóa module ngoài License.
  - Frontend phải ẩn menu/button không có quyền và hiển thị trang `403` nếu truy cập URL trái phép.

## 3. Regression Checklist cho Auto-Schedule & Đào tạo
- **Hard Constraints:** Không trùng lớp, không trùng giáo viên, không trùng phòng; không vượt sức chứa; đúng loại phòng (`room_requirement`); không vượt tiết tối đa ngày/tuần; không xếp vào ngày nghỉ tổ chức hoặc lịch bận `APPROVED`.
- **Soft Constraints (`CandidateOrder`):** Ưu tiên chuyên môn chính Priority 1, cân bằng tải giữa các giáo viên và cân bằng giữa các ngày trong tuần (`DAY_LOAD_WEIGHT`), hạn chế tiết trống.
- **Room & Draft:**
  - `/schedules/available-rooms` ẩn phòng kín 100% khung giờ và hiển thị đúng `AVAILABLE` / `PARTIAL`.
  - Môn 0 ứng viên được tách sang `unscheduled` kèm lý do, không làm fail các môn còn lại.
  - Sửa/xác nhận draft không ghi đè lịch chính thức; xung đột khi confirm phải rollback toàn phần (`409`).
  - Lịch hiển thị `classCode · className`, tuyệt đối không lộ UUID rút gọn (`6b300ad2`).
  - `curriculum_subject.stage_no` giữ nguyên hành vi song song khi áp dụng CTĐT vào lớp (`class_subject.stage_no`).

## 4. Lệnh chạy chuẩn
- Backend: `cd backend\<Service>; .\mvnw.cmd test`
- Frontend: `cd frontend; npx vitest run; npm run build`

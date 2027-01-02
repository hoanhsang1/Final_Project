---
name: mems-qa-workflow
description: Quy trình QA Engineer toàn diện cho dự án MEMS. Kích hoạt khi phân tích rủi ro kiểm thử, viết hoặc chạy JUnit 5/Vitest, kiểm thử bảo mật RBAC/IDOR/Auth, kiểm thử nghiệp vụ 15 module, đồng thời/transaction, Auto-Schedule regression, đánh giá E2E hoặc lập báo cáo QA.
---

# QA & Verification Workflow – MEMS

## 1. Quy trình QA bắt buộc (7 giai đoạn)
1. **Analyze:** Đọc source code thực tế (`Controller`, `Service`, `Repository`, `SecurityConfig`, migration SQL, Frontend `features/`), API và schema DB trước khi viết test. Không tạo test chỉ dựa trên tên API hay tên Permission khi chưa xác minh cách hoạt động.
2. **Identify:** Xác định rủi ro, luồng liên module (`Outbox/Inbox`, `/internal/**`), điểm dễ lỗi phân quyền hoặc xung đột đồng thời.
3. **Design:** Thiết kế test case theo mẫu chuẩn (Mục 7), ưu tiên chất lượng và độ chính xác thay vì tạo hàng trăm case trùng lặp.
4. **Execute:** Chạy test tự động (`.\mvnw.cmd test`, `vitest`) và kiểm thử API/UI thực tế.
5. **Fix:** Truy tìm nguyên nhân gốc rễ khi có lỗi; không nới lỏng bảo mật hay sửa logic nghiệp vụ/thuật toán chỉ để test pass.
6. **Regression:** Chạy lại test liên quan và kiểm tra ảnh hưởng chéo module sau khi sửa code. Kết quả chạy cũ trước khi sửa không còn hiệu lực.
7. **Report:** Lập báo cáo QA đầy đủ theo Mục 8, phân tách rạch ròi trạng thái thực tế.

---

## 2. Nguyên tắc kiểm thử, Môi trường & Bảo vệ dữ liệu
- **Trung thực kết quả:** Chỉ ghi `PASS` khi đã chạy thực tế sau lần sửa code cuối cùng và thấy toàn bộ case đạt. Không suy luận `PASS` từ việc đọc code.
- **Không hạ chuẩn hệ thống:** Không tắt `OrganizationModuleGuard`, không nới lỏng `SecurityFilterChain`, không làm yếu Hard Constraints của `AutoScheduleSolver`.
- **Quản lý môi trường & dữ liệu:**
  - Kiểm tra kết nối DB và môi trường trước khi chạy; ưu tiên DB test riêng hoặc tạo backup sạch trước khi test (`scripts\backup-db.bat` / `scripts\restore-db.bat`).
  - Tuyệt đối không chạy test phá hủy dữ liệu trên production; nếu thiếu môi trường an toàn thì dừng test đó và ghi `BLOCKED`.
  - Dùng tài khoản test và dữ liệu test có prefix riêng (ví dụ `TST_...`), có thể tái tạo.
  - Chỉ dọn dữ liệu do chính test tạo ra; không xóa dữ liệu người dùng thật, không xóa lịch `CONFIRMED`, không dùng tài khoản thật để test thao tác có nguy cơ làm hỏng dữ liệu.

---

## 3. Phạm vi kiểm thử RBAC & Security
Kiểm tra **cả Backend API trực tiếp** (qua `APIGateway :8080`) **lẫn Frontend UI**; không chỉ kiểm tra ẩn/hiện menu hay button.

### Mở rộng đối tượng phân quyền
- **5 Role nền:** `OWNER`, `MANAGER`, `STAFF`, `TEACHER`, `STUDENT`.
- **Không giới hạn ở 5 Role & không giả định 2 tài khoản cùng Role có cùng quyền:** Phải kiểm thử theo chức vụ cấu hình động (`position_permission`), permission cấp trực tiếp, permission qua ủy quyền (`delegation`), permission hiệu lực thực tế (`AccessProfile`), phạm vi quản lý (`ORGANIZATION`, `DEPARTMENT`, Khoa), tài khoản nghiệp vụ đặc thù (CTHSSV, Giáo vụ, Kỹ thuật/CSVC) và tài khoản có nhiều vai trò/nhóm quyền.

### Các case đặc thù MEMS bắt buộc
- `TEACHER` chỉ xem/đăng ký lịch bận của chính mình (`schedule.availability.self`), không xem/duyệt lịch bận người khác (`403`), không tự duyệt yêu cầu của mình.
- `TEACHER` / `STUDENT` gọi endpoint quản trị (`workload defaults`, `org settings`, `create member`, `approve transfer`) bị Backend chặn đúng mã lỗi.
- `OWNER` chỉ xem License/Module chỉ đọc, không tự mở khóa module ngoài License.

### 10 nhóm kiểm thử bảo mật
1. **Authentication:** Token hết hạn, token sai chữ ký/định dạng, Refresh Token bị thu hồi.
2. **RBAC:** Truy cập chức năng trái quyền (cả Frontend lẫn Backend).
3. **IDOR:** Đổi ID trên path/query/body để đọc/sửa tài nguyên của người khác.
4. **Horizontal Privilege Escalation:** Hai tài khoản cùng cấp (khác phòng ban/cùng role) truy cập dữ liệu của nhau.
5. **Vertical Privilege Escalation:** Tài khoản cấp thấp gọi chức năng quản trị hoặc tự nâng quyền.
6. **Organization Isolation:** Truy cập chéo dữ liệu tổ chức khác (`org_id`).
7. **Permission Expiration:** Ủy quyền hoặc quyền tạm đã hết hạn nhưng vẫn gọi API.
8. **Permission Revocation:** Quyền đã bị thu hồi nhưng cache hoặc token cũ vẫn còn hiệu lực.
9. **Mass Assignment:** Gửi thêm trường nhạy cảm (`role`, `orgId`, `status`, `permissions`) vào request body.
10. **API Validation:** Thiếu trường bắt buộc, sai định dạng, vượt giới hạn độ dài/giá trị.

> Lưu ý: Phân biệt HTTP `401` (chưa xác thực/token hỏng), `403` (thiếu quyền/ngoài phạm vi) và `404` (ẩn tài nguyên theo cơ chế bảo mật thực tế của endpoint); không ép mọi case đều trả cùng một mã.

---

## 4. Phạm vi kiểm thử Nghiệp vụ MEMS & Đồng thời
**15 module cần bao phủ:** Authentication & Authorization; User & Profile; Organization & Department; Teacher; Student; Class; Curriculum; Schedule; Auto-Schedule; Room; Equipment; Maintenance; Warehouse & Inventory; Reports & Dashboard; License & Module.

- **Checklist mỗi module** *(đối chiếu code trước, không mặc định module nào cũng có đủ CRUD)*: CRUD & nghiệp vụ đặc thù, validation dữ liệu, phân quyền, phạm vi dữ liệu, quan hệ entity, chuyển trạng thái, các trường hợp lỗi, toàn vẹn dữ liệu và tác động sang module liên quan.
- **Kiểm thử đồng thời, Transaction & Rollback:**
  - Hai người cùng cập nhật một tài nguyên.
  - Hai nhân viên cùng xử lý/duyệt một yêu cầu.
  - Hai thao tác xuất kho cùng dùng một lượng tồn kho (`FOR UPDATE`, chống âm kho).
  - Dữ liệu thay đổi giữa lúc kiểm tra và lúc xác nhận.
  - Transaction thất bại giữa chừng phải rollback toàn phần, không để dữ liệu lửng.

---

## 5. Auto-Schedule QA (Giữ nguyên & Mở rộng)
Tuyệt đối không sửa logic thuật toán chỉ để làm test pass.

- **Hard Constraints:** Không trùng giáo viên; không trùng lớp; không trùng phòng; không vượt sức chứa; đúng loại phòng (`room_requirement`); không vượt tiết tối đa ngày/tuần; không xếp vào ngày nghỉ tổ chức; không xếp vào lịch bận đã `APPROVED`.
- **Soft Constraints (`CandidateOrder`):** Ưu tiên chuyên môn chính (Priority 1); cân bằng tải giữa các giáo viên; cân bằng tiết học theo ngày (`DAY_LOAD_WEIGHT`); hạn chế tiết trống.
- **Draft & Confirm:**
  - Tạo draft và chỉnh sửa draft không làm thay đổi lịch chính thức (`CONFIRMED`).
  - Confirm phải kiểm tra lại xung đột; nếu thất bại phải rollback toàn bộ (`409`).
  - Kiểm tra kịch bản nhiều người cùng sửa hoặc confirm draft.
  - Môn 0 ứng viên được tách sang `unscheduled` kèm lý do, không làm hỏng các môn hợp lệ khác.
- **Room Schedule & Lộ trình song song:**
  - `/schedules/available-rooms` ẩn phòng kín 100% khung giờ, hiển thị đúng trạng thái `AVAILABLE` và `PARTIAL`.
  - Đối chiếu `Room Schedule` khớp với lịch lớp và lịch giáo viên.
  - Lịch hiển thị `classCode · className`, không lộ UUID rút gọn (`6b300ad2`).
  - `curriculum_subject.stage_no` giữ đúng hành vi học song song khi áp dụng CTĐT sang `class_subject.stage_no`.

---

## 6. Kiểm thử Frontend, Đồng bộ BE–FE & E2E
- Dùng **Vitest** (`frontend/`) cho Unit Test và Component Test.
- **Playwright E2E:** `frontend/package.json` hiện chưa cài Playwright làm devDependency; phải đánh giá sự sẵn sàng của môi trường trước khi đề xuất thêm dependency mới.
- **Checklist UI:** Menu/sidebar theo quyền; button/dropdown/tab/modal; truy cập URL trực tiếp; form validation; gọi API & xử lý lỗi; đủ 4 trạng thái (`Loading`, `Empty`, `Error`, `Success`); responsive layout; hiển thị đúng dữ liệu của tài khoản; không lộ UUID/ID kỹ thuật; không xuất hiện chức năng trái quyền.
- **Đồng bộ BE–FE:** Nếu Backend đã có chức năng nhưng Frontend chưa tích hợp, phải ghi nhận là **lỗi tích hợp**, không kết luận chức năng đã hoàn chỉnh.

---

## 7. Chuẩn hóa Test Case & Trạng thái
Mỗi test case gồm 12 trường:
`Test Case ID` | `Module` | `Feature` | `Priority` | `Preconditions` | `Test Data` | `Test Steps` | `Expected Result` | `Actual Result` | `Status` | `Evidence` | `Bug Reference`

| Status | Ý nghĩa |
|---|---|
| `PASS` | Đã chạy thực tế sau bản sửa cuối và kết quả đúng |
| `FAIL` | Đã chạy thực tế và phát hiện lỗi |
| `NOT TESTED` | Chưa chạy |
| `BLOCKED` | Không thể chạy do thiếu phụ thuộc hoặc môi trường không an toàn |

---

## 8. Chuẩn hóa Báo cáo QA & Lệnh chạy chuẩn
Mỗi báo cáo QA gồm đủ 12 mục:
1. Phạm vi đã kiểm thử | 2. Module đã kiểm thử | 3. Tổng số test case | 4. Số `PASS` | 5. Số `FAIL` | 6. Số `NOT TESTED` | 7. Số `BLOCKED` | 8. Danh sách lỗi phát hiện | 9. Nguyên nhân gốc rễ | 10. File đã sửa | 11. Kết quả Regression Test | 12. Rủi ro còn tồn tại.

Báo cáo phải phân biệt rõ: **(a) Đã kiểm tra source code**, **(b) Đã viết test**, **(c) Đã chạy test**, **(d) Đã xác minh trên giao diện thực tế** — không đánh đồng các mức này.

### Lệnh chạy chuẩn trong Repository (Windows PowerShell)
- **Backend (tại từng service: `IdentityService`, `PeopleService`, `ScheduleService`, `FacilityService`, `APIGateway`, `EurekaServer`):**
  ```powershell
  cd backend\<ServiceName>
  .\mvnw.cmd test
  ```
- **Frontend:**
  ```powershell
  cd frontend
  npx vitest run
  npm run build
  ```

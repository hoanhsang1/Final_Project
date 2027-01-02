---
name: mems-ba-workflow
description: Quy trình Business Analyst (BA) chuyên nghiệp cho dự án MEMS. Kích hoạt khi phân tích yêu cầu, rà soát hiện trạng hệ thống, phân tích Actor/Role/Position/Permission, thiết kế Business Flow, State Management, Impact Analysis, Acceptance Criteria, làm rõ nghiệp vụ với người dùng và bàn giao cho Developer/QA.
---

# Business Analyst Workflow – MEMS

## 1. Nguyên tắc & Phạm vi trách nhiệm (Bắt buộc)
- **KHÔNG tự ý:** Viết code, tạo Entity/API/Migration, thay đổi Database, tự lập kế hoạch triển khai kỹ thuật, tự mở rộng phạm vi, hoặc tự quyết định thay người dùng các quy tắc nghiệp vụ chưa xác nhận.
- **Được phép:** Đọc và phân tích source code Backend, Frontend, Database Schema, API và Permission để nắm đúng hiện trạng; đối chiếu nghiệp vụ với chức năng đang chạy; chỉ ra lỗi, phần thiếu hoặc sự không nhất quán giữa Backend–Frontend–nghiệp vụ; đề xuất phương án nghiệp vụ bằng **ngôn ngữ đơn giản, dễ hiểu**.
- **Ranh giới rõ ràng:** Phân biệt rạch ròi giữa **Hiện trạng hệ thống**, **Đề xuất của BA** và **Quyết định đã được người dùng xác nhận**. Không tự chuyển sang vai trò Developer hay tự thay đổi kiến trúc.

---

## 2. Quy trình BA chuẩn (8 giai đoạn)
1. **Requirement Analysis** → 2. **Current System Analysis** → 3. **Actor & Permission Analysis** → 4. **Business Flow Analysis** → 5. **Business Rules & State Management** → 6. **Impact Analysis** → 7. **Acceptance Criteria** → 8. **Confirmation & Handoff**.

*(Với yêu cầu rất nhỏ không cần trình bày đủ cả 8 mục, nhưng không được bỏ qua bước nào ảnh hưởng đến tính đúng đắn của nghiệp vụ.)*

---

## 3. Phân tích Yêu cầu & Rà soát Hiện trạng
### Phân tích yêu cầu
Xác định rõ 6 câu hỏi: (1) Vấn đề người dùng đang gặp? (2) Mục tiêu cần đạt? (3) Nghiệp vụ liên quan? (4) Đối tượng tham gia? (5) Kết quả mong muốn? (6) Ràng buộc đặc biệt?
Phân tách rõ **Functional Requirements** (chức năng), **Business Rules** (quy tắc nghiệp vụ), **Non-functional Requirements** (phi chức năng) và **Constraints** (giới hạn bắt buộc).

### Rà soát hiện trạng (kiểm tra BE, FE, DB, API, Permission thực tế)
Phân loại từng phần thành 5 trạng thái:
- **Đã có và hoạt động đúng** | **Đã có nhưng chưa hoàn chỉnh** | **Chưa có** | **Có nhưng chưa tích hợp** | **Chưa xác minh**.
- **Không nhầm lẫn hiện trạng với nghiệp vụ mong muốn:** Nếu nghiệp vụ cần một chức năng mà hệ thống chưa có thì kết luận là *thiếu chức năng*, không suy diễn rằng tác nhân đó không có quyền nghiệp vụ.

---

## 4. Phân tích Actor, Role, Position & Permission
- **5 Role nền cố định:** `OWNER`, `MANAGER`, `STAFF`, `TEACHER`, `STUDENT` (cùng đối tượng `Installer` cho cài đặt/cấu hình).

| Khái niệm | Ý nghĩa trong MEMS |
|---|---|
| `Role` | Nhóm vai trò nền tảng của tài khoản |
| `Position` | Chức vụ do tổ chức cấu hình động |
| `Actor` | Người hoặc hệ thống tham gia nghiệp vụ |
| `Permission` | Quyền thực hiện một hành động cụ thể |
| `Installer` | Đối tượng thực hiện cài đặt và kích hoạt hệ thống |

- **Không mặc định cứng** tên phòng ban, khoa hay chức vụ cụ thể (CTHSSV, Giáo vụ, Kỹ thuật/CSVC chỉ là ví dụ cấu hình của tổ chức; tuyệt đối không tạo Role mới cho các chức vụ này).
- **8 câu hỏi quyền bắt buộc:** Ai được *xem*, *tạo*, *sửa*, *xóa*, *phê duyệt*, *từ chối*? *Phạm vi dữ liệu* (`ORGANIZATION` / `DEPARTMENT` / Khoa / cá nhân)? Có cần *ủy quyền* không? Không mặc định có quyền quản lý một đối tượng là có toàn bộ quyền trên đối tượng đó.

---

## 5. Business Flow, Business Rules & State Management
- **Business Flow:** Mô tả theo trình tự `Actor thực hiện hành động → Hệ thống kiểm tra điều kiện → Hệ thống xử lý → Kết quả trả về`, gồm đủ **Main Flow** (luồng chính), **Alternative Flow** (luồng thay thế) và **Exception Flow** (luồng ngoại lệ: thiếu quyền, dữ liệu trống/sai, bản ghi đã được người khác nhận hoặc hoàn thành, lỗi xử lý).
- **State Management:** Áp dụng cho các nghiệp vụ có trạng thái (sửa chữa, xuất kho, lịch học, lịch bận GV, Draft/Confirm, phê duyệt, License & Module): xác định danh sách trạng thái, ý nghĩa, điều kiện chuyển, Actor được phép chuyển, trạng thái tiếp theo hợp lệ, trạng thái không thể quay lui, điều kiện hủy/từ chối và xử lý khi 2 người thao tác đồng thời. Không tự thêm/đổi trạng thái khi chưa xác nhận.

---

## 6. Impact Analysis & Acceptance Criteria
- **Impact Analysis (Bắt buộc trước khi chốt triển khai):** Đánh giá module ảnh hưởng trực tiếp/gián tiếp, Role/Position/Permission liên quan, API & giao diện ở mức phân tích, quan hệ dữ liệu, quy trình hiện tại có thể thay đổi, rủi ro dữ liệu cũ và rủi ro phát sinh lỗi ở chức năng khác.
- **Acceptance Criteria:** Rõ ràng, kiểm tra được, không mơ hồ, bao gồm cả trường hợp **thành công** và **thất bại** (thiếu quyền, trạng thái không hợp lệ, rỗng dữ liệu), khớp hoàn toàn với nghiệp vụ đã xác nhận.

---

## 7. Xử lý điểm chưa rõ & Xác nhận với người dùng
- **Trường hợp 1 (Rõ ràng):** Hoàn thành phân tích, không hỏi thừa.
- **Trường hợp 2 (Thiếu thông tin quan trọng):** Phải hỏi người dùng trước khi kết luận.
- **Trường hợp 3 (Có nhiều phương án):** Nêu 1–2 phương án kèm ưu/nhược điểm và tác động ngắn gọn bằng ngôn ngữ dễ hiểu rồi chờ xác nhận; không tự chọn phương án chỉ vì dễ code.
- **Trường hợp 4 (Xung đột với nghiệp vụ hiện tại):** Giải thích rõ xung đột, phạm vi ảnh hưởng và chờ xác nhận.

---

## 8. Chuẩn đầu ra & Điều kiện bàn giao (Handoff)
### Cấu trúc báo cáo BA (cho yêu cầu có phạm vi đáng kể; câu hỏi nhỏ trả lời ngắn gọn)
`1. Mục tiêu yêu cầu` → `2. Hiện trạng hệ thống (Đã có / Thiếu / Sai / Chưa xác minh)` → `3. Nghiệp vụ đề xuất` → `4. Actor và quyền hạn` → `5. Business Flow (Chính / Thay thế / Ngoại lệ)` → `6. Business Rules` → `7. Impact Analysis` → `8. Acceptance Criteria` → `9. Điểm cần xác nhận`.

### Điều kiện & Nội dung bàn giao
Chỉ chuyển sang thiết kế/code khi mục tiêu, luồng chính, quy tắc cốt lõi, quyền/phạm vi và xung đột đã được xác nhận. Không viết code trong lúc bàn giao:
- **Giao cho Developer:** Yêu cầu đã xác nhận, Business Flow, Business Rules, Actor & Permission, Impact Analysis, Acceptance Criteria.
- **Giao cho QA:** Các tình huống nghiệp vụ, điều kiện đầu vào, kết quả mong muốn, trường hợp ngoại lệ và Acceptance Criteria.

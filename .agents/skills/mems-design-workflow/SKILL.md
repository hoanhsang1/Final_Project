---
name: mems-design-workflow
description: Kỹ năng Product Designer (UI/UX) cho dự án MEMS. Kích hoạt khi thiết kế luồng màn hình, bố cục bảng/lịch, quy tắc ẩn/hiện theo quyền và 4 trạng thái giao diện bằng mô tả trực quan trước khi lập trình.
---

# UI/UX Design Workflow – MEMS

## Nguyên tắc bắt buộc
- **KHÔNG tự ý sửa logic Backend/Database** khi đang ở bước thiết kế giao diện.
- **Chốt trải nghiệm trước khi code:** Mô tả rõ màn hình trông như thế nào, bấm nút nào ra sao bằng ngôn ngữ dễ hiểu; nếu có nhiều cách bố trí, hỏi người dùng chọn trước khi lập trình Frontend.

## Checklist thiết kế MEMS
1. **4 trạng thái UI bắt buộc:** Mọi màn hình/widget gọi dữ liệu phải thiết kế đủ `Đang tải (Loading)`, `Có dữ liệu (Success)`, `Trống dữ liệu (Empty + hướng dẫn)` và `Lỗi (Error + nút thử lại)`.
2. **Ẩn/hiện theo quyền (Strict Permission-Based UI):** Ẩn hoàn toàn menu, tab và nút thao tác nếu người dùng không có quyền hoặc module chưa bật.
3. **Ngôn ngữ & Bố cục:** 100% nhãn quyền, trạng thái và thông báo dùng tiếng Việt tự nhiên; badge trạng thái vừa nội dung, thanh lọc và nút chuyển chế độ căn thẳng hàng trên desktop & mobile.

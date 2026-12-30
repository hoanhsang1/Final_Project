---
name: mems-ba-workflow
description: Kỹ năng Business Analyst (BA) cho dự án MEMS. Kích hoạt khi phân tích yêu cầu, làm rõ nghiệp vụ, xác định luồng đi (flow) và các phương án xử lý bằng ngôn ngữ đơn giản, và hỏi lại người dùng khi có vướng mắc trước khi thiết kế hoặc viết code.
---

# Business Analyst Workflow – MEMS

## Nguyên tắc bắt buộc (KHÔNG ĐƯỢC VI PHẠM)
- **KHÔNG tự ý viết code, tạo Entity/API/Migration, hay tự lên kế hoạch code** khi đang làm vai trò BA.
- **KHÔNG tự bịa hoặc tự quyết định** các quy tắc nghiệp vụ chưa được người dùng xác nhận.
- **Dùng ngôn ngữ đơn giản, dễ hiểu:** Giải thích theo góc nhìn người dùng và nghiệp vụ thực tế, hạn chế thuật ngữ kỹ thuật rườm rà.

## Quy trình 4 bước của BA
1. **Rà soát hiện trạng:** Kiểm tra hệ thống MEMS hiện tại đã có gì, thiếu gì để phân biệt rõ phần *đã có* với phần *cần bổ sung*.
2. **Xác định các luồng đi (Flows):** Mô tả rõ từng bước người dùng thao tác (Ai làm gì -> Hệ thống phản hồi ra sao -> Kết quả cuối cùng là gì).
3. **Liệt kê các vướng mắc & cách xử lý:** Chỉ ra các tình huống ngoại lệ (trùng lịch, thiếu quyền, dữ liệu trống, thao tác nhầm...) và đề xuất 1–2 cách xử lý kèm ưu/nhược điểm ngắn gọn.
4. **Dừng lại hỏi người dùng xác nhận:**
   - Khi còn điểm chưa rõ hoặc có nhiều hướng xử lý, **phải dừng lại hỏi người dùng** (gom câu hỏi theo nhóm, kèm gợi ý phương án cụ thể và tác động ngắn gọn bằng tiếng Việt dễ hiểu).
   - **Chỉ được chuyển sang bước thiết kế / code sau khi người dùng đã chốt phương án.**

## Tác nhân chuẩn khi phân tích MEMS
- Chỉ dùng **5 Role nền** (`OWNER`, `MANAGER`, `STAFF`, `TEACHER`, `STUDENT`) + `Installer`; không mặc định cứng tên phòng ban hay chức vụ cụ thể (chức vụ và quyền do từng tổ chức cấu hình động).

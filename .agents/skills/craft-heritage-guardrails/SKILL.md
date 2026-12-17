---
name: craft-heritage-guardrails
description: Quy tắc nghiệp vụ, định vị phi thương mại và chuẩn đạo đức số hóa di sản bắt buộc cho dự án Làng nghề Việt Nam (Apex). Kích hoạt mỗi khi thiết kế UI, database, API, viết code hoặc sinh nội dung liên quan đến làng nghề, nghệ nhân và quiz.
---

# Quy tắc cốt lõi dự án Làng nghề Việt Nam (Apex)

## 1. Định vị phi thương mại (BẮT BUỘC)
- Khẩu hiệu: **Làng nghề Việt Nam – Kết nối quá khứ, lan tỏa giá trị truyền thống**.
- Giá trị cốt lõi: **Lưu giữ – Lan tỏa – Kết nối**.
- Nghệ nhân là **Người nắm giữ và truyền tải di sản văn hóa**, KHÔNG phải người bán hàng.
- **CẤM** tự ý sinh các thành phần thương mại điện tử trong phạm vi MVP: giỏ hàng (`cart`), nút "Mua ngay", bảng giá bán lẻ, mã giảm giá hay cổng thanh toán.

## 2. Đạo đức số hóa & Quyền ghi công nghệ nhân
- Mọi bản ghi hồ sơ nghệ nhân (`artisans`) và câu chuyện/video quy trình (`stories`, `craft_steps`) **BẮT BUỘC** có:
  - `attribution_name`: Tên đầy đủ của nghệ nhân hoặc cộng đồng làng nghề.
  - `village_id`: Liên kết tới làng nghề gốc.
  - `consent_verified`: Cờ boolean xác nhận nghệ nhân đã đồng thuận cho phép xuất bản.
- **Ràng buộc hiển thị công khai:** API và giao diện public chỉ được trả về bản ghi khi `status = 'PUBLISHED'` và `consent_verified = true`.

## 3. Tiêu chuẩn UX cho 3 Persona mục tiêu
- **Người trẻ (18–30 tuổi):** Thiết kế Mobile-first, tải trang nhanh (< 3 giây), cho phép khám phá bản đồ và đọc thư viện mà **không bắt buộc đăng nhập**, có Từ điển thuật ngữ nghề bật-tắt (tooltip) và Quiz 5–7 câu kèm Huy hiệu Di sản.
- **Nghệ nhân & Hộ làm nghề:** Không bắt nghệ nhân lớn tuổi tự thao tác quản trị phức tạp; mọi nội dung đi qua luồng Biên tập hỗ trợ (Assisted CMS) kèm bước Xem trước (Preview) trước khi xuất bản.
- **Giáo viên (Giáo dục địa phương – 35 tiết/năm):** Giao diện rõ chữ, độ tương phản cao (WCAG >= 4.5:1), có nguồn trích dẫn minh bạch để yên tâm trình chiếu trong tiết học 45 phút.

## 4. Ràng buộc kỹ thuật MVP (Release 1 – Tuần 3–4)
- Phạm vi MVP gồm đúng **10 tính năng cốt lõi (F01–F10)** cho **5–8 làng nghề thí điểm** (ưu tiên cụm Đà Nẵng – Quảng Nam cùng một số làng nghề tiêu biểu Bắc – Nam).
- Mọi màn hình giao diện phải xử lý đủ **4 trạng thái UI**: `Loading`, `Success`, `Empty`, `Error`.
- Không tự ý thêm tính năng Phase 2 (VR360, hiện vật 3D, đặt vé, đa ngôn ngữ) vào code MVP.

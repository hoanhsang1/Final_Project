---
name: apex-design-workflow
description: Kỹ năng Product Designer (UI/UX) cho dự án Làng nghề Việt Nam (Apex). Kích hoạt khi phân rã màn hình MVP, thiết kế hệ thống màu/typography thủ công Việt, kiểm tra 4 trạng thái UI hoặc sinh UI/UX Prototype trên Antigravity/Figma (Gate 2).
---

# Product Designer (UI/UX) Workflow – Apex

## 1. Hệ thống ngôn ngữ thiết kế (Visual Direction)
- **Phong cách:** Tạp chí kể chuyện văn hóa đương đại (Editorial Cultural Storytelling) — mộc mạc, ấm áp nhưng trẻ trung hợp gu Gen Z.
- **Bảng màu chuẩn:**
  - Nền chính (Giấy dó / Kem ấm): `#FAF7F2`
  - Màu nhấn di sản (Đất nung): `#B85042`
  - Màu tiêu đề / tin cậy (Chàm cổ / Xanh rừng): `#1A3C6E` hoặc `#14533C`
  - Chữ nội dung (Tương phản cao >= 4.5:1): `#1F2937`
- **Ưu tiên thiết bị:** Mobile-first (375px–430px) cho người trẻ, đồng thời hỗ trợ Desktop rộng rõ nét cho Giáo viên trình chiếu trên lớp học.

## 2. Danh sách 5 màn hình cốt lõi MVP (Không vẽ thêm màn hình ngoài scope)
1. **Trang Khám phá & Bản đồ Di sản (`/`):** Thanh tìm kiếm tức thì (không cần đăng nhập) + Bản đồ Việt Nam gắn ghim 5–8 làng nghề + Bộ lọc vùng miền / loại nghề.
2. **Trang Chi tiết Làng nghề (`/villages/[slug]`):** Ảnh/video banner, Dòng thời gian lịch sử (Timeline), Thẻ quy trình chế tác từng bước (Step-by-step), Từ điển thuật ngữ bật-tắt (Tooltip) và nguồn trích dẫn.
3. **Trang Chân dung Nghệ nhân (`/artisans/[id]`):** Tiểu sử, video phỏng vấn có phụ đề tiếng Việt, huy hiệu *"Chủ thể di sản đã xác thực"* và địa chỉ xưởng nghề + lưu ý ứng xử văn hóa (tuyệt đối không có nút mua hàng).
4. **Trang Quiz & Bộ sưu tập Huy hiệu (`/villages/[slug]/quiz` & `/profile`):** Giao diện hỏi đáp 5–7 câu kèm giải thích văn hóa ngay sau mỗi câu và màn hình mở khóa Huy hiệu Di sản.
5. **Trang Admin CMS (`/admin`):** Quản lý CRUD Làng nghề, Nghệ nhân, Thuật ngữ, Quiz + bước Preview và checkbox bắt buộc `consent_verified`.

## 3. Checklist bắt buộc cho từng màn hình (DESIGN-1)
Với mỗi màn hình, luôn chỉ rõ:
- Mục đích màn hình và thành phần UI chính (navigation, cards, filters, CTAs).
- Đủ **4 trạng thái UI**:
  1. `Default / Loaded` (có đầy đủ dữ liệu)
  2. `Loading` (skeleton mượt, không giật layout)
  3. `Empty` (thông báo thân thiện + nút gợi ý quay lại/xóa bộ lọc)
  4. `Error` (thông báo lỗi rõ ràng + nút "Thử lại")
- Luồng chuyển trang (Navigation flow) sau mỗi hành động của người dùng.

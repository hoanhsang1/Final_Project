# Spec: UI ghi danh / chuyển lớp (D3)

## Objective
Giáo vụ/Owner ghi danh học sinh vào lớp, chuyển học sinh sang lớp khác, xoá khỏi lớp ngay trên web. Nguồn dữ liệu chuẩn là bảng `class_student`; BE đã có `PUT/DELETE /api/classes/{id}/students/{studentId}` (quyền `class.edit`). Không làm “duyệt ghi danh” (không tồn tại ở BE).

## Approaches
- **Chọn:** thêm wrapper trong `features/sprint4/sprint4Api.ts` + nhãn lỗi `STUDENT_ALREADY_IN_CLASS`; UI chính tại cột Thao tác của `StudentsPage` (dialog chọn lớp), bổ sung tab danh sách học sinh + nút ghi danh/xoá tại `ClassDetailPage`. Chuyển lớp = `DELETE` lớp cũ rồi `PUT` lớp mới; nếu `PUT` lỗi thì cố gắng `PUT` lại lớp cũ và báo lỗi rõ ràng (không có transaction BE).
- Bỏ: gọi `class_enrollment` (legacy, BE không đụng), thêm endpoint BE chuyển lớp (cần spec/schema riêng), đặt nút ghi ở trang self (`class.self_view` chỉ đọc).

## Commands / Structure / Style
Như `SPEC-academic-catalog.md`; chỉnh `sprint4Api.ts`, `sprint4Messages.ts`, 2 page + test. Giữ gate `class.edit`/OWNER và chặn khi lớp đã đóng/huỷ (quy tắc `ensureEditable` của BE).

## Testing strategy
Contract test wrapper (URL + 204 + rollback), page test dialog (chọn lớp, xác nhận, lỗi trùng lớp), full FE suite.

## Boundaries
- Always: invalidate query `['students']`, `['classes']`, `['class', id]`; xác nhận trước khi ghi.
- Ask first: schema `class_student`, endpoint duyệt ghi danh.
- Never: tự động ghi (không bấm hộ người dùng), dùng self page, đụng DB thật.

## Success criteria
Ghi danh/chuyển/xoá thao tác được từ UI, lỗi rõ, full suite xanh.

## Open questions
Không có.

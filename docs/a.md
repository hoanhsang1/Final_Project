1. Phòng học: bạn cần quyết định những gì

Chức năng làm gì (dựa trên các quyết định đã chốt):

Phòng là tài nguyên cấp tổ chức, do phòng ban Cơ sở vật chất quản lý. Các phòng ban có module lịch được xếp vào mọi phòng đang hoạt động. 
Người có quyền Cơ sở vật chất tạo, sửa, đổi trạng thái phòng (hoạt động / ngừng dùng).
Lịch học chỉ chọn được phòng đang hoạt động.
nếu lịch học được sếp trước rồi phòng mới báo ngừng dùng thì cần đánh dấu tiết học đó để xếp lịch thủ công qua phòng khác

Cách hoạt động, các điểm bạn phải tự chốt (AI không đoán thay được):

Phòng có những thuộc tính nào: mã, tên, sức chứa, loại phòng
Mã phòng được trùng giữa hai tổ chức
Phòng đã có lịch thì không xóa, chỉ chuyển sang "ngừng dùng".
Khi chuyển phòng sang "ngừng dùng" mà đã có buổi học tương lai: chặn lại, hay cho phép rồi đánh dấu các buổi đó "cần xếp lại" và báo người quản lý?
Ai được xem, ai được sửa (quyền FACILITY_*)? Phòng ban khác chỉ được xem danh sách để chọn phòng.
trong phòng sẽ có danh sách các trang thiết bị(quạt bàn, bảng, máy tính,...)-chỉ làm demo thôi để nào có chứ năng quản lý trang thiết bị mở rộng ra 
2. Hoàn thiện xếp lịch: bạn cần quyết định những gì

Với phần này, bạn nên tự liệt kê "danh sách luật" mà hệ thống phải kiểm tra, mỗi luật ghi rõ là chặn cứng hay chỉ cảnh báo:

Trùng phòng cùng khung giờ: chặn cứng (đã chốt).
Trùng giáo viên cùng khung giờ: chặn hay cảnh báo?
Sĩ số lớp lớn hơn sức chứa phòng: chặn hay cảnh báo?
Lớp đã đóng hoặc đã hủy thì có xếp được lịch không?
Phòng bị ngừng dùng, giáo viên nghỉ hoặc chuyển phòng thì buổi học bị ảnh hưởng thế nào?
Lịch nháp → xem trước → xác nhận: ai xác nhận, sau khi xác nhận có sửa được không?

Một mẹo là vẽ luồng bằng chữ: "Người dùng làm A → hệ thống kiểm tra B → nếu sai thì thông báo C → nếu đúng thì lưu D". Luồng này chính là thứ AI cần hiểu nhất.

3. Cách viết prompt để AI hiểu bạn

Mỗi prompt nên có đủ 6 phần: Bối cảnh, Mục tiêu, Luật nghiệp vụ, Phạm vi (làm/không làm), Việc cần AI làm, Tiêu chí hoàn thành. Làm theo 3 vòng:

Vòng khảo sát (AI không sửa gì): nhờ AI đọc code thật trên nhánh main và báo lại hiện có gì, thiếu gì.
Vòng đề xuất: AI đưa phương án thiết kế (bảng, API, luồng), bạn đọc, sửa, chốt rồi mới cho code.
Vòng code từng phần nhỏ: mỗi lần một việc (ví dụ chỉ CRUD phòng ở backend), xong test rồi mới sang việc tiếp theo.
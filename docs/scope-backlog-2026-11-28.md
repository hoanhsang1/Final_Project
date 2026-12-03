# Scope backlog 28/11/2026 — chốt hướng sau khi rà hệ thống

> Trạng thái: **Đã chốt 28/11/2026**. Người dùng uỷ quyền chọn các mặc định đề xuất; file này là nguồn duy nhất khi lập plan các mục dưới.
>
> Viết chốt này **không đổi code, route, permission, API hay DB**. Mỗi mục muốn triển khai cần một spec/plan riêng.
>
> Nguồn tham chiếu:
> - `../trang-thai-hien-tai-2026-12-03.md` — trạng thái hiện hành của dự án.
> - `../scope-can-chot-xep-lich.md` — các quyết định nghiệp vụ đã chốt cho xếp lịch.
> - Rà soát mã nguồn ngày 28/11/2026 (FE `frontend/src`, BE `backend/*/src/main`, `*.sql`, `docs/`).

## 1. Quyết định đã chốt

| Mã | Quyết định | Lý do ngắn | Trạng thái triển khai |
|---|---|---|---|
| D1 | **Không làm** trong phase này: điểm danh, điểm số, thi cử, phụ huynh/người giám hộ, báo cáo/dashboard/import-export. | Đã nằm trong Nhóm B/C của `scope-can-chot-xep-lich.md` và ngoài Phase 1; quy là "thiếu sót" sẽ sai phạm vi. | **Chốt defer**. Không mở spec. |
| D2 | Làm **UI môn học + chương trình đào tạo** ở phase sau, ưu tiên cao nhất trong backlog. | BE + schema đã có (`SubjectController`, `CurriculumController`, bảng `subject`/`curriculum`), nhưng chưa có màn hình; đây là đầu vào của xếp lịch tự động. | **Đã xong**: route `/dao-tao/mon-hoc`, `/dao-tao/chuong-trinh-dao-tao`; alias quyền dotted ↔ UPPERCASE. |
| D3 | Làm **UI ghi danh / chuyển lớp** ở phase sau. | Nguồn chuẩn là `class_student` (`class_enrollment` chỉ là legacy schema); API `GET/PUT/DELETE /classes/{id}/students/{studentId}` đã có trên `SchoolClassController`. | **Đã xong**: dialog ghi danh/chuyển lớp trên danh sách học sinh; danh sách + thêm/xoá trên chi tiết lớp; chuyển lớp rollback nếu thêm vào lớp mới lỗi. |
| D4 | Có **thông báo in-app tối thiểu** cho duyệt tổ chức và reset mật khẩu. Email chưa chốt. | `NotificationController` + bảng `notification` đã có nhưng chưa có hộp thông báo; FE gọi forgot/reset trong khi BE chưa có endpoint. | **Đã xong**: chuông thông báo trên console shell; `POST /internal/notifications`; IdentityService gửi fail-soft khi duyệt/từ chối tổ chức và reset mật khẩu. Không gửi email. |
| D5 | Chuẩn luồng mới là `/schedules/drafts` (nháp → xem trước → xác nhận). `/auto-generate` đã deprecated; nếu còn client cũ gọi thì mặc định `dryRun=true`. | `AutoScheduleController.java` trước đây để `defaultValue = "false"` dù docs ghi `true` — gọi thiếu tham số sẽ ghi DB. Xem `../adr/0004-auto-schedule-khong-ghi-khi-chua-xac-nhan.md`. | **Đã xong** tại commit `9c8dc7a`: đổi `defaultValue` thành `"true"`; `dryRun=false` rõ ràng vẫn ghi như cũ. |
| D6 | Menu desktop giữ nguyên thiết kế đã duyệt; không tách riêng "Quản lý phòng học" / "Quản lý thiết bị". | Phòng + thiết bị + sự cố cùng nằm ở mục `Cơ sở vật chất`; người dùng đã duyệt nhóm `Tổng quan / Tổ chức / Hệ thống`, `Tổ chức / Cơ sở vật chất`, `Cá nhân / Quản lý / Lịch`. | **Đã xong** ở các commit menu trên nhánh `feat/combine-fe-be-all-in-one-20261128`. |

## 2. Hiện trạng các năng lực đã rà

| Năng lực | Kết luận |
|---|---|
| Tổ chức / tài khoản / module / quyền | Một phần (forgot/reset là UI nhưng BE chưa có) |
| Lớp học + vòng đời (phân công GV, huỷ/đóng/mở lại, duyệt) | Có, khép kín FE–BE–DB |
| Lịch: `Lịch`, `Buổi bị ảnh hưởng`, `Tự động xếp lịch`, `Lịch cá nhân` | Có MVP; draft/config mới chỉ có BE |
| Phòng học + thiết bị + sự cố | Có, khép kín FE–BE–DB trong `/co-so-vat-chat` |
| Môn học / chương trình đào tạo | BE + DB có, UI chưa → D2 |
| Ghi danh / chuyển lớp | Schema + API có, UI chưa → D3 |
| Thông báo | BE + DB có, UI/email chưa → D4 |
| Điểm danh / điểm số / thi cử / phụ huynh / báo cáo | Không tìm thấy; defer có chủ đích → D1 |

## 3. Điều kiện để bắt đầu mục tiếp theo

- D2/D3/D4: đã có spec riêng (`docs/superpowers/specs/`) và triển khai xong; không đụng scope D1.
- D5: đã làm theo test RED→GREEN tại `9c8dc7a`; khi kiểm chứng vẫn **không gọi** `/auto-generate` thiếu `dryRun=true`, không bấm "Xác nhận xếp lịch", không đụng DB thật.
- Không push `origin/main`; mọi commit chỉ local cho đến khi người dùng yêu cầu rõ ràng.

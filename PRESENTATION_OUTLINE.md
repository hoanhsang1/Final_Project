# Dàn ý thuyết trình — MEMS: Hệ thống Quản lý Giáo dục theo Module

Tài liệu này đi kèm hai tệp:

- `PROJECT_PRESENTATION.pptx` — 20 slide, khổ 16:9 (13,33 × 7,5 in).
- `PRESENTATION_SCRIPT.docx` — kịch bản nói cho từng slide, kèm phụ lục hỏi đáp.
- `ASSETS/` — ảnh giao diện dùng trong slide.

Tổng thời lượng dự kiến: **18:50** (1.130 giây), chưa tính phần hỏi đáp.

Nguồn nội dung: mã nguồn trong repo (`backend/`, `frontend/`, `db.sql`, `db_noData.sql`) và báo cáo
`docs/MEMS_Bao_Cao_Do_An.md`, `docs/MEMS_Documentation_Traceability_Matrix.md`, `docs/MEMS_Full_Role_Test_Cases.md`.

---

## 1. Bảng dàn ý 20 slide

| # | Tiêu đề | Mục tiêu | Nội dung chính | Hình ảnh / thành phần | Thời lượng |
|---|---------|----------|----------------|------------------------|------------|
| 1 | Slide bìa | Giới thiệu đề tài | Tên đề tài, thông tin sinh viên và giảng viên hướng dẫn | Nền xanh đậm, dải vàng | 0:30 |
| 2 | Lý do chọn đề tài | Nêu vấn đề thực tế | Nghiệp vụ phân mảnh · phân quyền thiếu phạm vi · xếp lịch thủ công · phòng máy và bảo trì tách rời; yêu cầu On-Premise, cấp phép theo module | 4 thẻ + 1 dải kết luận | 1:10 |
| 3 | Mục tiêu và phạm vi | Chốt mục tiêu | 5 mục tiêu chính; 6 nhóm người dùng; 3 mục ngoài phạm vi (điểm danh, đổi lịch, khôi phục mật khẩu) | Cột gạch đầu dòng + 2 thẻ | 1:00 |
| 4 | Khảo sát hiện trạng và giải pháp | Đối chiếu vấn đề – giải pháp | Bảng 4 dòng: hạn chế hiện trạng · giải pháp trong MEMS · giá trị mang lại | Bảng 3 cột + ghi chú nguồn | 1:00 |
| 5 | Đối tượng sử dụng và chức năng chính | Xác định tác nhân | 6 vai trò: Installer, OWNER, MANAGER/DEPT_HEAD, STAFF, TEACHER, STUDENT; nguyên tắc kiểm 2 lớp | 6 thẻ + dải nguyên tắc | 1:00 |
| 6 | Sơ đồ chức năng — mỗi phân hệ làm được gì | Trả lời "module làm được gì" | 4 cột theo 4 module License: STUDENT_MANAGEMENT (danh mục · môn · CTĐT → lớp & ghi danh → hồ sơ SV & cấp tài khoản → cổng SV) · TEACHER_ASSIGNMENT (hồ sơ GV → môn đủ điều kiện D1 → định mức tiết → phân công & lịch bận) · SCHEDULE_MANAGEMENT (khung tiết → xếp/sửa/huỷ buổi → AutoScheduleSolver DRAFT → xác nhận vào session) · FACILITY_MANAGEMENT (phòng · thiết bị · linh kiện serial → sự cố & tự giao KTV → xuất kho & chi phí → đóng sự cố & 5 báo cáo); dải ghi chú phần lõi (tổ chức, nhân sự, 65 quyền) | 4 cột luồng dọc, mũi tên vàng | 1:00 |
| 7 | Kiến trúc tổng thể | Giải thích kiến trúc | Trình duyệt → API Gateway :8080 → 4 service (:8081–:8084) → 4 MySQL schema; Eureka :8761; giao tiếp /internal/** và Outbox/Inbox | Sơ đồ khối vẽ bằng shape | 1:30 |
| 8 | Công nghệ sử dụng | Liệt kê công nghệ thật | Backend (Java 17, Spring Boot 3.1.8, Spring Cloud 2022.0.5) · Frontend (React 19.3.1, TS 6.0.3, Vite 8.3.8) · Dữ liệu & hạ tầng · Kiểm thử; ghi chú ocr-service chưa nối | 4 thẻ | 0:40 |
| 9 | Thiết kế cơ sở dữ liệu | Trình bày CSDL | 4 schema: 13 · 30 · 11 · 13 bảng = 67 bảng, 627 cột; quan hệ chính; Outbox/Inbox và session_impact | 4 thẻ schema + 2 thẻ quan hệ | 1:10 |
| 10 | Chức năng 1 — Đăng nhập, phiên và bản quyền | Trình bày xác thực và License | Đăng nhập, JWT HS256 + Refresh Token, gọi /internal/authorizations, chặn /api/v1/installer/**, License Ed25519, 4 module | 6 gạch đầu dòng + ảnh `01-login.png` | 1:00 |
| 11 | Chức năng 2 — Phân quyền RBAC theo phạm vi | Trình bày phân quyền | 5 vai trò · 65 mã quyền · phạm vi ORGANIZATION/DEPARTMENT · quyền hiệu lực theo chức vụ và ủy quyền · chống IDOR · chặn tự nâng quyền | 6 gạch đầu dòng + ảnh `05-employee-profile.png` | 1:10 |
| 12 | Chức năng 3 — Tự động xếp thời khóa biểu | Trình bày thuật toán | 4 bước: cấu hình → tạo bản nháp DRAFT → AutoScheduleSolver (MRV + Backtracking, danh sách unscheduled) → xác nhận trong Transaction (409 khi trùng); 5 ràng buộc | 4 bước + dải ràng buộc + **ô chờ ảnh** | 1:20 |
| 13 | Chức năng 4 — Sự cố, sửa chữa và kho linh kiện | Trình bày quy trình CSVC | 5 bước: báo sự cố → tự giao kỹ thuật viên ít việc → sửa chữa, xuất kho serial, khai chi phí → duyệt và đóng sự cố → leo thang, 5 báo cáo; khóa FOR UPDATE | 5 bước + dải kỹ thuật + **ô chờ ảnh** | 1:10 |
| 14 | Điểm nổi bật về kỹ thuật | Chốt giá trị kỹ thuật | 6 điểm: Ed25519 · phân quyền 2 lớp · Outbox/Inbox · giao dịch và khóa · InternalApiFilter · khởi tạo idempotent và audit log | 6 thẻ + dải căn cứ mã nguồn | 1:10 |
| 15 | Kiểm thử hệ thống | Chứng minh đã kiểm thử | People 402/402 · Schedule 126/126 · Facility 46/46 · Gateway 3/3 · Frontend 36 tệp 251/251 · 316 test case → 314 PASS, 0 FAIL, 2 BLOCKED; ngày chạy 27/12/2026 | Bảng 7 dòng + 2 thẻ | 1:00 |
| 16 | Kết quả đạt được | Tổng hợp kết quả | Kiến trúc 6 thành phần, 67 bảng, 1 lệnh triển khai · phân quyền 5 vai trò, 65 quyền · 4 phân hệ, 52 controller, 268 endpoint · kiểm thử đạt | 4 thẻ + dải giá trị | 0:50 |
| 17 | Hạn chế | Nêu trung thực | Điểm danh và đổi lịch còn giữ chỗ · chưa có email khôi phục mật khẩu · ocr-service chưa tích hợp · License mẫu maxUsers = 100 làm 2 test case BLOCKED | 4 khối | 0:40 |
| 18 | Hướng phát triển | Kế hoạch, không phải việc đã làm | Hoàn thiện điểm danh/đổi lịch · tích hợp OCR · dịch vụ email · mở rộng License | 4 khối đánh số | 0:40 |
| 19 | Kết luận | Tóm tắt | 4 trụ cột: kiến trúc · phân quyền · nghiệp vụ · kiểm thử; giá trị chính | 4 thẻ + dải giá trị | 0:30 |
| 20 | Cảm ơn và hỏi đáp | Kết thúc | Lời cảm ơn, Q&A, thông tin bổ sung | Nền xanh đậm | 0:20 |

Kiểm tra tổng: 30+70+60+60+60+60+90+40+70+60+70+80+70+70+60+50+40+40+30+20 = **1.130 giây = 18:50**.

---

## 2. Hình ảnh đã dùng

| Tệp trong `ASSETS/screenshots/` | Slide | Nội dung |
|----------------------------------|-------|----------|
| `01-login.png` | 10 | Màn hình đăng nhập `/dang-nhap` |
| `05-employee-profile.png` | 11 | Hồ sơ nhân sự, quyền theo chức vụ và ủy quyền |
| `02-owner-dashboard.png` | — | Không dùng trong bản 20 slide (dự phòng) |
| `03-departments.png` | — | Dự phòng |
| `04-employees.png` | — | Dự phòng |
| `06-department-detail.png` | — | Dự phòng |

Tất cả ảnh là giao diện thật chụp từ `frontend/docs/screenshots/`, dùng **dữ liệu demo**, không phải dữ liệu của một đơn vị cụ thể. Chi tiết và danh sách ảnh cần bổ sung: `ASSETS/screenshots/README.md`.

---

## 3. Việc còn phải bổ sung `[CẦN BỔ SUNG]`

1. **Slide 1:** tên trường, khoa/bộ môn, họ tên sinh viên, giảng viên hướng dẫn, ngày bảo vệ.
2. **Slide 12:** ảnh màn hình `/dao-tao/tu-dong-xep-lich` (bản nháp, danh sách unscheduled, nút xác nhận) — đang là ô chờ nét đứt.
3. **Slide 13:** ảnh màn hình `/dao-tao/co-so-vat-chat` (chi tiết máy tính, linh kiện serial, phiếu sửa chữa) — đang là ô chờ nét đứt.
4. **Slide 3 và 5:** số liệu khảo sát thực địa tại một đơn vị cụ thể, nếu có. Hiện nội dung dựa trên yêu cầu nghiệp vụ mô hình hóa trong mã nguồn.

---

## 4. Chênh lệch giữa báo cáo và mã nguồn (đã xử lý theo mã nguồn)

| Nội dung | Báo cáo | Mã nguồn hiện tại | Cách xử lý trong slide |
|----------|---------|-------------------|------------------------|
| Mô hình tổ chức | Có phần mô tả đa tổ chức / mobile | Một tổ chức trên một bản cài (Single-Organization On-Premise) | Theo mã nguồn |
| Ảnh kiến trúc, ERD | Trỏ tới đường dẫn tuyệt đối không tồn tại (`C:/Users/.../.gemini/...`) | — | Vẽ lại bằng shape trong PowerPoint |
| Điểm danh, yêu cầu đổi lịch | Có nhắc trong phần chức năng | Chỉ là trang giữ chỗ, thiếu API | Ghi vào "Ngoài phạm vi" và "Hạn chế" |
| ocr-service | Có trong repo | Chưa nối vào Gateway và Frontend | Ghi rõ "chưa tính là thành phần đang chạy" |
| Ảnh dashboard đa tổ chức, mobile | Có trong `frontend/docs/screenshots/` | Không còn trong code hiện tại | Không dùng |

Nếu Hội đồng hỏi về các mục này, trả lời theo cột "Mã nguồn hiện tại" và nói rõ đây là phần chưa hoàn thành.

---

## 5. Ghi chú kỹ thuật khi chỉnh sửa

- Tạo lại slide: `python scripts/presentation/build_deck.py` → `PROJECT_PRESENTATION.pptx` (**tệp này đã mất**, xem ghi chú dưới).
- Slide 6 (sơ đồ chức năng) hiện được sinh bằng `python scripts/presentation/add_feature_flow_slide.py`, chạy trên chính tệp pptx hiện có: thay nội dung slide 2 (dàn ý cũ), chuyển thành slide 6 và đánh lại số trang.
- Cập nhật kịch bản: `python scripts/presentation/update_script_docx.py` (bỏ mục "Nội dung trình bày", thêm mục slide 6, đánh lại số slide 2–5).
- Cần `python-pptx`, `python-docx`.
- **Lưu ý:** thư mục `ASSETS/screenshots/` và `scripts/presentation/build_deck.py`, `build_script_docx.py` không còn trong máy. Ảnh giao diện vẫn nằm trong tệp pptx, nhưng muốn thay ảnh thì phải chụp lại và thêm bằng tay.
- Muốn thay ảnh: thay tệp cùng tên trong `ASSETS/screenshots/` rồi chạy lại lệnh tạo slide.

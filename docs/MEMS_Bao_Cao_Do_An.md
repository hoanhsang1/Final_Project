[CẦN BỔ SUNG THÔNG TIN: TÊN TRƯỜNG / ĐƠN VỊ ĐÀO TẠO]
[CẦN BỔ SUNG THÔNG TIN: TÊN KHOA / BỘ MÔN]
---o0o---
[CẦN BỔ SUNG THÔNG TIN: LOGO ĐƠN VỊ (NẾU CÓ)]
BÁO CÁO ĐỒ ÁN TỐT NGHIỆP
ĐỀ TÀI:
XÂY DỰNG HỆ THỐNG QUẢN LÝ GIÁO DỤC THEO MODULE (MEMS)
THEO KIẾN TRÚC MICROSERVICES TRIỂN KHAI ĐỘC LẬP TỪNG TỔ CHỨC
Giảng viên hướng dẫn    : [CẦN BỔ SUNG THÔNG TIN]
Ngành                   : [CẦN BỔ SUNG THÔNG TIN]
Lớp                     : [CẦN BỔ SUNG THÔNG TIN]
Sinh viên thực hiện     : [CẦN BỔ SUNG THÔNG TIN]
[CẦN BỔ SUNG ĐỊA ĐIỂM] – 2026

# LỜI CẢM ƠN

Để hoàn thành tốt đồ án này, lời đầu tiên chúng em xin chân thành cảm ơn Ban Giám hiệu [CẦN BỔ SUNG TÊN TRƯỜNG] và Quý Thầy Cô [CẦN BỔ SUNG TÊN KHOA] đã tạo điều kiện thuận lợi về môi trường học tập, nghiên cứu và trang bị nền tảng kiến thức chuyên môn vững chắc trong suốt thời gian qua.
Chúng em xin gửi lời cảm ơn sâu sắc đến [CẦN BỔ SUNG TÊN GIẢNG VIÊN HƯỚNG DẪN] đã tận tình hướng dẫn, góp ý về kiến trúc hệ thống, phân tích nghiệp vụ và kiểm thử trong quá trình thực hiện đề tài.
Mặc dù đã cố gắng hoàn thiện hệ thống và tài liệu báo cáo dựa trên mã nguồn thực tế, bài báo cáo vẫn khó tránh khỏi những thiếu sót. Chúng em rất mong nhận được sự đóng góp ý kiến từ Quý Thầy Cô và Hội đồng để hoàn thiện hơn.
[CẦN BỔ SUNG ĐỊA ĐIỂM], ngày … tháng … năm 2026
Nhóm sinh viên thực hiện
[CẦN BỔ SUNG HỌ TÊN CÁC THÀNH VIÊN]

# LỜI CAM ĐOAN

Chúng tôi xin cam đoan bài báo cáo đồ án về hệ thống MEMS (Modular Education Management System) là sản phẩm nghiên cứu, thiết kế và lập trình thực tế của nhóm. Mọi mô tả về kiến trúc, cơ sở dữ liệu, API, giao diện và kết quả kiểm thử trong tài liệu này đều được trích xuất và đối chiếu trực tiếp từ mã nguồn thực tế của dự án; các phần chưa triển khai hoặc chưa có thông tin đều được ghi nhận trung thực.
Xin chân thành cảm ơn!
[CẦN BỔ SUNG ĐỊA ĐIỂM], ngày … tháng … năm 2026
Nhóm sinh viên thực hiện
[CẦN BỔ SUNG HỌ TÊN CÁC THÀNH VIÊN]

# MỤC LỤC

(Trong Microsoft Word, nhấn chuột phải vào vùng mục lục bên dưới và chọn Update Field để cập nhật số trang tự động sau khi bổ sung thông tin bìa.)
LỜI CẢM ƠN
LỜI CAM ĐOAN
MỤC LỤC
DANH MỤC HÌNH ẢNH & BẢNG BIỂU
DANH MỤC CÁC TỪ VIẾT TẮT
CHƯƠNG 1: MỞ ĐẦU
   1. Tên đề tài
   2. Lí do chọn đề tài
   3. Mục tiêu đề tài
   4. Phạm vi dự án (Đã xác nhận & Chưa triển khai)
   5. Đối tượng sử dụng hệ thống
CHƯƠNG 2: CƠ SỞ LÝ THUYẾT VÀ CÔNG NGHỆ SỬ DỤNG
   1. Kiến trúc Microservices và Spring Cloud
   2. Bảo mật JWT, RBAC theo Phạm vi và Chữ ký số Ed25519
   3. Công nghệ Giao diện Frontend (React 19, TypeScript, Tailwind CSS v4)
   4. Cơ sở dữ liệu MySQL 8.0 và Mô hình Outbox / Inbox
   5. Đóng gói Docker Compose và Tự động hóa CI/CD
CHƯƠNG 3: KHẢO SÁT VÀ PHÂN TÍCH THIẾT KẾ HỆ THỐNG
   1. Khảo sát thực trạng và yêu cầu bài toán
   2. Phân tích hệ thống (Chức năng, Yêu cầu, Tác nhân, Đặc tả & Biểu đồ Use Case, Phân rã, DFD, Tuần tự, Hoạt động)
   3. Thiết kế kiến trúc, Cơ sở dữ liệu (4 Schemas MySQL) và API / RBAC
CHƯƠNG 4: XÂY DỰNG ỨNG DỤNG, KIỂM THỬ VÀ TRIỂN KHAI
   1. Chuẩn bị môi trường và cấu trúc mã nguồn
   2. Giao diện thực tế của hệ thống
   3. Kiểm thử hệ thống (Unit, Integration, API & 316 Test Cases)
   4. Hướng dẫn triển khai Docker Compose & CI/CD
CHƯƠNG 5: KẾT LUẬN VÀ HƯỚNG PHÁT TRIỂN
TÀI LIỆU THAM KHẢO

# DANH MỤC CÁC TỪ VIẾT TẮT

Bảng 1. Danh mục các từ viết tắt sử dụng trong tài liệu
| STT | Từ viết tắt | Tên đầy đủ | Giải thích |
|---|---|---|---|
| 1 | MEMS | Modular Education Management System | Hệ thống quản lý giáo dục theo module triển khai riêng từng tổ chức |
| 2 | JWT | JSON Web Token | Chuẩn mã hóa token xác thực không trạng thái giữa Client và Microservices |
| 3 | RBAC | Role-Based Access Control | Kiểm soát truy cập dựa trên vai trò, chức vụ và phạm vi phòng ban |
| 4 | API | Application Programming Interface | Giao diện lập trình ứng dụng giao tiếp qua giao thức HTTP/REST |
| 5 | Ed25519 | Edwards-curve Digital Signature Algorithm | Thuật toán chữ ký số bất đối xứng dùng xác thực License Key On-Premise |
| 6 | ERD | Entity Relationship Diagram | Sơ đồ quan hệ thực thể mô tả cấu trúc bảng cơ sở dữ liệu |
| 7 | DFD | Data Flow Diagram | Sơ đồ luồng dữ liệu mô tả dòng thông tin giữa tác nhân, tiến trình và kho dữ liệu |
| 8 | MRV | Minimum Remaining Values | Heuristic chọn biến có ít giá trị hợp lệ nhất trong thuật toán AutoScheduleSolver |
| 9 | SPA | Single Page Application | Ứng dụng web một trang xây dựng bằng React + Vite |
| 10 | CSVC | Cơ sở vật chất | Phòng học, phòng máy, thiết bị, linh kiện và kho vật tư sửa chữa |
| 11 | CTHSSV | Công tác Học sinh Sinh viên | Phòng ban quản lý hồ sơ và ghi danh sinh viên |
| 12 | CTĐT | Chương trình đào tạo | Lộ trình môn học theo học kỳ/giai đoạn áp dụng cho lớp học |
| 13 | CI/CD | Continuous Integration / Continuous Deployment | Quy trình tích hợp và đóng gói image Docker tự động trên GitHub Actions |
| 14 | OCR | Optical Character Recognition | Nhận diện ký tự quang học (dịch vụ phụ trợ độc lập ocr-service) |


# CHƯƠNG 1: MỞ ĐẦU


## 1. Tên đề tài

Xây dựng Hệ thống Quản lý Giáo dục theo Module (MEMS — Modular Education Management System) theo kiến trúc Microservices triển khai độc lập cho từng tổ chức.

## 2. Lí do chọn đề tài

Tại các cơ sở đào tạo nghề, trung tâm và trường cao đẳng, hoạt động vận hành hàng ngày bao gồm nhiều nghiệp vụ liên kết chặt chẽ nhưng thường bị phân mảnh: quản lý cơ cấu tổ chức và nhân sự, quản lý hồ sơ giáo viên và định mức giảng dạy, quản lý chương trình đào tạo – lớp học – sinh viên, xếp thời khóa biểu tránh trùng lặp tài nguyên, cũng như quản lý phòng máy, trang thiết bị và tiếp nhận sửa chữa sự cố.
Bên cạnh bài toán nghiệp vụ, các đơn vị giáo dục khi triển khai phần mềm nội bộ (On-Premise) đòi hỏi tính độc lập dữ liệu tuyệt đối và cơ chế cấp phép linh hoạt theo đúng các phân hệ mà tổ chức cần sử dụng. Xuất phát từ nhu cầu thực tế đó, hệ thống MEMS được thiết kế theo mô hình Single-Organization On-Premise: mỗi bản cài đặt phục vụ duy nhất một tổ chức, kích hoạt các module thương mại thông qua License Key có chữ ký số Ed25519 và áp dụng kiểm soát truy cập đa tầng từ giao diện đến từng dịch vụ Backend.

## 3. Mục tiêu đề tài

Dựa trên mã nguồn đã xây dựng và kiểm thử, hệ thống MEMS hướng tới các mục tiêu chính sau:
- **Chuẩn hóa mô hình triển khai Single-Organization & Bản quyền số: **Tự động khởi tạo tổ chức và tài khoản Chủ tổ chức (OWNER), xác thực bản quyền bằng chữ ký số Ed25519 (LICENSE_PUBLIC_KEY), giới hạn số tài khoản (maxUsers) và bật/tắt 4 module thương mại mà không để người dùng cuối tự ý sửa đổi.
- **Quản trị tổ chức, nhân sự và quy trình phê duyệt nội bộ: **Quản lý phòng ban, chức vụ (gắn 65 mã quyền tiếng Việt), quy trình nghỉ việc, điều chuyển phòng ban 4 bước, ủy quyền có thời hạn và nhật ký kiểm toán.
- **Số hóa công tác đào tạo và tự động xếp thời khóa biểu: **Quản lý danh mục môn học, chuyên môn, chương trình đào tạo có kiểm tra chu trình tiên quyết, hồ sơ giáo viên, sinh viên, lớp học; hỗ trợ xếp lịch thủ công, xem lịch theo phòng học (Room Schedule) và bộ giải tự động AutoScheduleSolver (MRV + Backtracking).
- **Quản lý cơ sở vật chất, kho linh kiện và sửa chữa thiết bị: **Theo dõi phòng học/phòng máy, thiết bị và 5 loại linh kiện máy tính có serial; tự động phân công kỹ thuật viên khi có báo cáo sự cố, quản lý xuất kho, duyệt chi phí và cảnh báo leo thang.

## 4. Phạm vi dự án (Đã xác nhận & Chưa triển khai)

Bảng 2. Bảng tổng hợp phạm vi đã xác nhận và chưa triển khai của hệ thống MEMS
| Phân hệ / Chức năng | Trạng thái | Căn cứ đối chiếu mã nguồn |
|---|---|---|
| Xác thực JWT, Refresh Token, Đổi mật khẩu, Single-Org & Ed25519 License | Đã xác nhận | AuthController, LicenseService, InstallerController, login-page.tsx |
| Quản lý Tổ chức, Phòng ban, Chức vụ (65 quyền), Nhân sự, Nghỉ việc, Điều chuyển, Ủy quyền, Nhật ký | Đã xác nhận | PeopleService controllers, org-audit-logs-page.tsx, transfers-page.tsx |
| Quản lý Đào tạo: Danh mục, Chuyên môn, Môn học, CTĐT, Lớp học, Giáo viên (định mức), Sinh viên | Đã xác nhận | SubjectController, CurriculumController, TeacherController, StudentController |
| Quản lý Thời khóa biểu, Lịch theo Phòng, Lịch bận GV & Tự động xếp lịch (Draft/Confirm) | Đã xác nhận | ScheduleService, AutoScheduleSolver.java, schedule-page.tsx, auto-schedule-page.tsx |
| Quản lý Phòng, Thiết bị, Linh kiện Serial, Kho, Sự cố, Sửa chữa, Chi phí, Leo thang & 5 Báo cáo | Đã xác nhận | FacilityService controllers, EscalationScheduler, facility-reports-page.tsx |
| Điểm danh buổi học & Báo cáo chuyên cần (/dao-tao/diem-danh) | Chưa triển khai | app.tsx render BackendDependencyPage (status: api-missing), thiếu API Backend |
| Yêu cầu đổi lịch buổi học (/dao-tao/yeu-cau-doi-lich) | Chưa triển khai | app.tsx render BackendDependencyPage (status: api-missing), thiếu API Backend |
| Quên mật khẩu / Đặt lại mật khẩu qua Email (/quen-mat-khau) | Chưa triển khai | app.tsx render PublicPlannedPage; hiện dùng cấp lại mật khẩu tạm bởi quản trị |
| Dịch vụ OCR nhận diện ký tự (ocr-service/) | Chưa đầy đủ | Có mã nguồn FastAPI + PaddleOCR độc lập nhưng chưa nối Gateway & Frontend |
| Quản lý điểm thi, lịch thi, thu học phí / thanh toán trực tuyến | Chưa triển khai | Không tồn tại trong mã nguồn và cơ sở dữ liệu |


## 5. Đối tượng sử dụng hệ thống

- **Kỹ sư triển khai (Company Engineer / System Installer): **Thao tác ngoài giao diện quản trị người dùng thông qua API provisioning (/api/v1/installer/** với X-Installer-Key) và công cụ ký số offline scripts/license-tool.mjs để kích hoạt License Ed25519.
- **Chủ tổ chức (OWNER): **Quản trị toàn bộ nghiệp vụ thuộc các module đã cấp phép, tạo tài khoản nhân sự, phân công chức vụ/quyền, ủy quyền và xem nhật ký tổ chức; chỉ được xem thông tin License/Module ở chế độ chỉ đọc.
- **Trưởng phòng ban (DEPT_HEAD / MANAGER): **Phê duyệt các quy trình thuộc phạm vi phòng ban (đơn nghỉ việc, điều chuyển 4 bước, đóng/hủy lớp học, điều phối kỹ thuật viên và duyệt chi phí sửa chữa tại Phòng CSVC).
- **Nhân viên nghiệp vụ (STAFF): **Nhân sự thuộc 4 phòng ban chuyên môn (Phòng CTHSSV, Phòng Giáo vụ, Phòng Kỹ thuật, Phòng Quản lý CSVC), chỉ nhìn thấy và thao tác đúng quyền được cấp trong phòng ban của mình.
- **Giáo viên (TEACHER): **Xem lớp học được phân công (/dao-tao/lop-cua-toi), lịch dạy cá nhân (/lich-cua-toi), tự đăng ký lịch bận chờ Phòng Giáo vụ duyệt và báo cáo sự cố thiết bị.
- **Sinh viên (STUDENT): **Truy cập Cổng sinh viên (/sinh-vien) để xem hồ sơ cá nhân, lớp đang theo học, thời khóa biểu cá nhân (/lich-cua-toi) và gửi báo cáo sự cố phòng máy (/bao-su-co).

# CHƯƠNG 2: CƠ SỞ LÝ THUYẾT VÀ CÔNG NGHỆ SỬ DỤNG


## 1. Kiến trúc Microservices và Spring Cloud

Hệ thống Backend của MEMS được chia tách thành các dịch vụ độc lập theo miền nghiệp vụ trên nền tảng Java 17 (đóng gói runtime Temurin JRE 21 trong Docker), Spring Boot 3.1.8 và Spring Cloud 2022.0.5:
- **EurekaServer (Cổng 8761): **Đóng vai trò Service Discovery Registry giúp các microservice đăng ký địa chỉ và định tuyến động khi triển khai qua Docker Compose.
- **APIGateway (Cổng 8080): **Sử dụng Spring Cloud Gateway làm điểm vào duy nhất (Single Entry Point) cho Frontend, xử lý cấu hình CORS và định tuyến các tiền tố đường dẫn (/api/v1/**, /departments/**, /api/schedules/**, /api/facility/**...) đến đúng dịch vụ đích.
- **Giao tiếp đồng bộ & OpenAPI: **Các microservice giao tiếp nội bộ qua RestTemplate trên nhánh /internal/** được bảo vệ bởi InternalApiFilter và khóa bí mật X-Internal-Api-Key; đồng thời tích hợp springdoc-openapi-starter-webmvc-ui 2.2.0 để sinh đặc tả API.

## 2. Bảo mật JWT, RBAC theo Phạm vi và Chữ ký số Ed25519

- **Xác thực JWT & Refresh Token: **IdentityService phát hành Access Token ký bằng thuật toán HMAC-SHA256 (khóa JWT_SECRET_BASE64) và lưu Refresh Token trong bảng refresh_token có hỗ trợ xoay vòng và thu hồi khi đăng xuất hoặc khóa tài khoản. Mật khẩu được băm bằng BCryptPasswordEncoder.
- **Phân quyền RBAC đa tầng theo Phạm vi (Scope): **AccessProfileService tổng hợp quyền hiệu lực của từng tài khoản từ 3 nguồn: role_permission, position_permission theo phòng ban và delegation_permission còn hiệu lực. Mỗi endpoint nghiệp vụ đều kiểm tra đồng thời 2 lớp: OrganizationModuleGuard (module có đang bật theo License không) và Actor.requirePermissionIn(permissionCode, departmentId) (kiểm tra phạm vi ORGANIZATION hoặc DEPARTMENT).
- **Xác thực License Key bằng chữ ký số Ed25519: **Công ty phát hành giữ Private Key nội bộ để ký payload JSON (licenseId, organizationId, orgName, allowedModules, issuedAt, expiresAt, maxUsers, licenseVersion). Backend khách hàng chỉ lưu Public Key (LICENSE_PUBLIC_KEY chuẩn X.509 SPKI Base64) để kiểm tra chữ ký, đảm bảo phía khách hàng không thể tự tạo hoặc chỉnh sửa payload để mở khóa module.

## 3. Công nghệ Giao diện Frontend

Theo kiểm tra trực tiếp tệp frontend/package.json, giao diện người dùng được xây dựng dưới dạng Single Page Application (SPA) với bộ công nghệ hiện đại:
Bảng 3. Danh sách công nghệ và thư viện thực tế của MEMS Frontend
| Nhóm công nghệ | Thư viện & Phiên bản thực tế | Vai trò trong MEMS Frontend |
|---|---|---|
| React & TypeScript | react 19.3.1, typescript 6.0.3 | Xây dựng giao diện hướng thành phần với kiểm tra kiểu tĩnh nghiêm ngặt |
| Build Tool & Routing | vite 8.3.8, react-router-dom 7.18.5 | Đóng gói nhanh, proxy /api trong dev và định tuyến 36 màn hình kèm Guard |
| Styling & UI Primitives | tailwindcss 4.3.5, @radix-ui/* | Hệ thống thiết kế nhất quán, hỗ trợ trợ năng và thành phần Dialog/Select/Tabs |
| Quản lý Trạng thái | @tanstack/react-query 5.107.1, zustand 5.1.0 | Cache dữ liệu máy chủ thông minh và lưu phiên đăng nhập / quyền hiệu lực |
| HTTP Client & Tiện ích | axios 1.21.1, date-fns 4.4.0, sonner, lucide-react | Tự động gắn Bearer JWT, tự động refresh token khi 401 và thông báo tiếng Việt |
| Kiểm thử giao diện | vitest 5.1.0, @testing-library/react 16.3.3 | Kiểm thử tự động component, luồng phân quyền và bảo vệ route |


## 4. Cơ sở dữ liệu MySQL 8.0 và Mô hình Outbox / Inbox

MEMS sử dụng MySQL 8.0 với kiến trúc Database-per-Service gồm 4 schema tách biệt hoàn toàn (mems_identity_db, mems_people_db, mems_schedule_db, mems_facility_db), không thực hiện JOIN chéo giữa các cơ sở dữ liệu.
Để đảm bảo tính nhất quán dữ liệu khi có thay đổi liên service (ví dụ thay đổi giáo viên phụ trách hoặc trạng thái lớp ở PeopleService ảnh hưởng tới lịch học ở ScheduleService), hệ thống triển khai mẫu Transactional Outbox / Inbox (bảng outbox_event tại PeopleService kết hợp OutboxPublisher, và bảng inbox_event, consumer_aggregate_state, session_impact tại ScheduleService) giúp xử lý sự kiện bất đồng bộ có cơ chế chống trùng lặp (idempotent) và cảnh báo tác động lịch học.

## 5. Đóng gói Docker Compose và Tự động hóa CI/CD

Toàn bộ 6 thành phần Backend (EurekaServer, APIGateway, IdentityService, PeopleService, ScheduleService, FacilityService) được container hóa bằng Dockerfile đa tầng (Maven build + Temurin JRE 21) và điều phối qua docker-compose.yml trên mạng mems-network. Quy trình GitHub Actions gồm .github/workflows/ci.yml (tự động build/test 6 module Java 21 và lint/test/build Frontend Node 22) và cd.yml (đóng gói và đẩy Docker image lên ghcr.io khi hợp nhất vào nhánh main).

# CHƯƠNG 3: KHẢO SÁT VÀ PHÂN TÍCH THIẾT KẾ HỆ THỐNG


## 1. Khảo sát thực trạng và yêu cầu bài toán


### a. Khảo sát thực trạng:

[CẦN BỔ SUNG THÔNG TIN: Tên đơn vị/trường học khảo sát thực tế nếu trình bày theo đơn vị cụ thể]. Ở góc độ bài toán tổng quát được mô hình hóa trong mã nguồn MEMS, quy trình quản lý truyền thống tại các cơ sở đào tạo thường gặp các vấn đề sau:
- **Phân tán dữ liệu tổ chức và phân quyền thiếu chặt chẽ: **Thông tin nhân sự, chức vụ và quyền thao tác không gắn với phạm vi phòng ban cụ thể dẫn đến nguy cơ truy cập chéo dữ liệu giữa các đơn vị (như Giáo vụ, CTHSSV, Kỹ thuật, Quản lý CSVC).
- **Xếp thời khóa biểu thủ công dễ xung đột: **Việc đối chiếu đồng thời phòng học (thường/phòng máy), sức chứa lớp, chuyên môn giảng dạy, định mức tiết của giáo viên cơ hữu/thỉnh giảng và lịch bận đột xuất mất nhiều thời gian và dễ phát sinh trùng lịch.
- **Thiếu liên thông giữa quản lý phòng máy và bảo trì thiết bị: **Khi thiết bị hoặc linh kiện máy tính gặp sự cố, việc giao việc thủ công, xuất kho linh kiện serial và theo dõi chi phí sửa chữa rời rạc làm chậm tiến độ khắc phục và ảnh hưởng đến phòng khả dụng khi xếp lịch.

### b. Yêu cầu bài toán:

Xây dựng một hệ thống quản lý giáo dục triển khai độc lập cho từng tổ chức (Single-Organization On-Premise), bảo vệ bản quyền các phân hệ bằng License Key Ed25519, phân quyền chi tiết đến từng chức vụ/phạm vi phòng ban, hỗ trợ xếp thời khóa biểu tự động thông minh và khép kín quy trình báo sự cố – sửa chữa – kho linh kiện.

## 2. Phân tích hệ thống


### a. Chức năng hệ thống

➢ Nhóm chức năng Xác thực, Bản quyền & Tổ chức:
- Kích hoạt & kiểm tra License Key Ed25519 (Installer), xem trạng thái bản quyền & 4 module (OWNER - chỉ đọc).
- Đăng nhập JWT, làm mới phiên, đổi mật khẩu, xem hồ sơ cá nhân (loại bỏ hoàn toàn chức năng tự đăng ký tài khoản/tổ chức).
- Quản lý phòng ban, chức vụ (65 quyền hiển thị tiếng Việt, 4 gói quyền), nhân sự, nghỉ việc, điều chuyển 4 bước, ủy quyền và nhật ký tổ chức.
➢ Nhóm chức năng Đào tạo, Giáo viên, Sinh viên & Thời khóa biểu:
- Quản lý danh mục môn, chuyên môn, môn học, chương trình đào tạo (kiểm tra chu trình tiên quyết), lớp học và sinh viên.
- Quản lý hồ sơ giáo viên, môn đủ điều kiện dạy (quy tắc D1) và định mức tiết dạy (CO_HUU / THINH_GIANG).
- Cấu hình khung tiết, ngày/giờ học tổ chức, duyệt lịch bận giáo viên, xếp lịch thủ công, xem lịch theo phòng học (Room Schedule) và tự động xếp lịch (AutoScheduleSolver).
➢ Nhóm chức năng Cơ sở vật chất, Kho & Sửa chữa:
- Quản lý phòng học/phòng máy, thiết bị và 5 loại linh kiện máy tính có serial.
- Báo sự cố thiết bị, tự động phân công kỹ thuật viên, xử lý phiếu sửa chữa, quản lý kho & xuất kho linh kiện, duyệt chi phí, cảnh báo leo thang và 5 báo cáo thống kê.
➢ Chức năng chưa triển khai trong mã nguồn hiện tại (hiển thị trang giữ chỗ):
- Điểm danh buổi học (/dao-tao/diem-danh), Yêu cầu đổi lịch (/dao-tao/yeu-cau-doi-lich) và Quên mật khẩu qua Email (/quen-mat-khau).

### b. Yêu cầu chức năng

- Tất cả API nghiệp vụ phải kiểm tra trạng thái kích hoạt của module tương ứng trong License trước khi cho phép đọc hoặc ghi dữ liệu (trả về 400 MODULE_NOT_ENABLED / 403 nếu vi phạm).
- Tách biệt rạch ròi quyền quản trị tổ chức của OWNER với quyền cài đặt/gia hạn License của Kỹ sư triển khai; OWNER không được vượt quá giới hạn maxUsers.
- Ngăn chặn triệt để truy cập trái phép xuyên phòng ban và lỗ hổng IDOR (ví dụ Sinh viên A không thể đọc/sửa hồ sơ Sinh viên B; Giáo viên A không thể đọc/duyệt lịch bận Giáo viên B).

### c. Yêu cầu phi chức năng

- **Bảo mật & Toàn vẹn dữ liệu: **Mật khẩu băm BCrypt; Private Key ký License tuyệt đối không nằm trong repo triển khai; giao dịch kho vật tư và xác nhận bản nháp lịch học sử dụng khóa bi quan (FOR UPDATE) / Transaction rollback toàn phần khi xung đột.
- **Tính khả dụng & Giao diện tiếng Việt: **100% nhãn quyền hạn, thông báo lỗi nghiệp vụ (translateError) và trạng thái UI (Loading, Success, Empty, Error, Forbidden 403) hiển thị bằng tiếng Việt dễ hiểu.
- **Khả năng mở rộng & Tương thích: **Kiến trúc Microservices tách biệt 4 DB giúp nâng cấp hoặc mở rộng từng dịch vụ độc lập; Frontend responsive tương thích các trình duyệt web hiện đại.

### d. Các tác nhân và Đặc tả Ca sử dụng (Use Case)

*Tác nhân hệ thống:
- **Kỹ sư triển khai (System Installer): **Thực hiện kích hoạt License Key Ed25519 và kiểm tra trạng thái cài đặt qua endpoint bảo mật /api/v1/installer/**.
- **Chủ tổ chức (OWNER): **Quản trị toàn tổ chức trong phạm vi 4 module đã mua, quản lý nhân sự, chức vụ, đào tạo, lịch học và cơ sở vật chất.
- **Trưởng phòng ban (DEPT_HEAD / MANAGER): **Phê duyệt yêu cầu nghỉ việc, điều chuyển, đóng/hủy lớp và điều phối/duyệt chi phí CSVC.
- **Nhân viên nghiệp vụ (STAFF): **Thực hiện nghiệp vụ chuyên môn theo đúng phòng ban và bộ quyền được cấp (Giáo vụ, CTHSSV, Kỹ thuật, CSVC).
- **Giáo viên (TEACHER) & Sinh viên (STUDENT): **Sử dụng các chức năng tự phục vụ cá nhân (lớp học, thời khóa biểu, lịch bận GV, báo sự cố).
*Bảng đặc tả một số Ca sử dụng tiêu biểu:
- Kích hoạt License Key Ed25519 (System Installer):
| Hành động của tác nhân | Hành động của hệ thống |
|---|---|
| 1. Kỹ sư triển khai gửi License Key (payload + chữ ký Ed25519) kèm header X-Installer-Key tới POST /api/v1/installer/license/activate. | 2. IdentityService giải mã payload, xác thực chữ ký bằng LICENSE_PUBLIC_KEY, kiểm tra organizationId và expiresAt. |
| 3. Nếu thành công, kỹ sư bàn giao thông tin đăng nhập OWNER cho khách hàng. | 4. Lưu organization_license, kích hoạt các module trong allowedModules, ghi audit_log LICENSE_ACTIVATED và trả HTTP 200. |

- Đăng nhập hệ thống & Tổng hợp quyền (Tất cả người dùng):
| Hành động của tác nhân | Hành động của hệ thống |
|---|---|
| 1. Người dùng truy cập /dang-nhap, nhập tên đăng nhập và mật khẩu. | 3. IdentityService kiểm tra BCrypt hash, trạng thái tài khoản và trạng thái License tổ chức. |
| 2. Người dùng nhấn nút Đăng nhập. | 4. Gọi PeopleService (/internal/authorizations/{userId}) tổng hợp quyền theo chức vụ, phòng ban và ủy quyền. |
|  | 5. Cấp JWT Access Token + Refresh Token, điều hướng về Workspace phù hợp (OWNER -> /to-chuc, STUDENT -> /sinh-vien...). |

- Chạy Tự động xếp lịch (Auto-Schedule) & Xác nhận Bản nháp:
| Hành động của tác nhân | Hành động của hệ thống |
|---|---|
| 1. Nhân viên Giáo vụ chọn danh sách lớp học, khoảng ngày xếp lịch trên /dao-tao/tu-dong-xep-lich và bấm Tạo bản nháp. | 2. AutoScheduleSolver tách các môn có 0 ứng viên ra unscheduled, áp dụng MRV + Backtracking + Soft Constraints để xếp các môn còn lại. |
| 4. Giáo vụ xem danh sách buổi xếp được, danh sách unscheduled (nếu có), chỉnh sửa buổi nháp (nếu cần) và bấm Xác nhận. | 3. Lưu bản nháp trạng thái DRAFT vào schedule_draft và trả kết quả hiển thị trên giao diện. |
|  | 5. Kiểm tra xung đột cuối cùng trong Transaction: nếu hợp lệ thì ghi chính thức vào bảng session; nếu trùng lịch thì rollback (409). |

- Báo sự cố thiết bị, Tự động giao Kỹ thuật viên & Hoàn tất sửa chữa:
| Hành động của tác nhân | Hành động của hệ thống |
|---|---|
| 1. Giáo viên/Sinh viên/Nhân sự mở /bao-su-co, chọn phòng máy, chọn thiết bị và gửi mô tả sự cố. | 2. FacilityService ghi nhận sự cố, gọi PeopleService (/internal/facility/repairers) tìm kỹ thuật viên ít việc nhất (có fallback toàn tổ chức) và giao việc tự động. |
| 3. Kỹ thuật viên tiếp nhận, tạo yêu cầu xuất kho linh kiện (nếu cần thay thế) và hoàn tất sửa chữa. | 4. Hệ thống cập nhật trạng thái máy (broken -> in_use), gắn serial linh kiện mới và trừ tồn kho an toàn (FOR UPDATE). |
| 5. Trưởng phòng CSVC/OWNER duyệt xuất kho và duyệt chi phí sửa chữa. | 6. Đóng sự cố (RESOLVED) và tổng hợp số liệu lên 5 Báo cáo CSVC. |


### e. Biểu đồ Use Case

Hình ảnh 1. Biểu đồ Use Case tổng quát hệ thống MEMS

![Hình ảnh 1. Biểu đồ Use Case tổng quát hệ thống MEMS](file:///C:/Users/Anh Sang/.gemini/antigravity/brain/8acdf709-f093-4e8e-819a-29a9d4edb023/scratch/diagrams/diag_02_usecase_overall.png)
*Hình ảnh 1. Biểu đồ Use Case tổng quát hệ thống MEMS*

Hình ảnh 2. Biểu đồ Use Case phân rã: Quản trị Tổ chức, Nhân sự & Bản quyền License

![Hình ảnh 2. Biểu đồ Use Case phân rã: Quản trị Tổ chức, Nhân sự & Bản quyền License](file:///C:/Users/Anh Sang/.gemini/antigravity/brain/8acdf709-f093-4e8e-819a-29a9d4edb023/scratch/diagrams/diag_03_usecase_org_rbac.png)
*Hình ảnh 2. Biểu đồ Use Case phân rã: Quản trị Tổ chức, Nhân sự & Bản quyền License*

Điều kiện trước: Kỹ sư triển khai nắm giữ X-Installer-Key (đối với kích hoạt License) hoặc Chủ tổ chức (OWNER) / Trưởng phòng đã đăng nhập hợp lệ.
Dòng sự kiện chính: OWNER quản lý cơ cấu phòng ban, cấp phát module cho phòng ban, thiết lập chức vụ gắn với 65 mã quyền tiếng Việt, tạo tài khoản nhân sự (kiểm tra giới hạn maxUsers), thực hiện ủy quyền và phê duyệt quy trình điều chuyển/nghỉ việc. Dòng sự kiện ngoại lệ: Nếu vượt trần maxUsers hoặc tự nâng quyền vượt phạm vi, hệ thống từ chối (409 USER_LIMIT_EXCEEDED / 403 SELF_ESCALATION_NOT_ALLOWED).
Hình ảnh 3. Biểu đồ Use Case phân rã: Quản lý Đào tạo & Tự động xếp thời khóa biểu

![Hình ảnh 3. Biểu đồ Use Case phân rã: Quản lý Đào tạo & Tự động xếp thời khóa biểu](file:///C:/Users/Anh Sang/.gemini/antigravity/brain/8acdf709-f093-4e8e-819a-29a9d4edb023/scratch/diagrams/diag_04_usecase_academic_schedule.png)
*Hình ảnh 3. Biểu đồ Use Case phân rã: Quản lý Đào tạo & Tự động xếp thời khóa biểu*

Điều kiện trước: Module STUDENT_MANAGEMENT, SCHEDULE_MANAGEMENT (và TEACHER_ASSIGNMENT) đang ở trạng thái ENABLED trong License.
Dòng sự kiện chính: Giáo vụ thiết lập môn học, chương trình đào tạo, lớp học, khung tiết, duyệt lịch bận và vận hành Auto-Schedule; Phòng CTHSSV quản lý hồ sơ và ghi danh sinh viên; Giáo viên tự đăng ký lịch bận và xem lớp dạy; Sinh viên xem hồ sơ và lịch học cá nhân. Dòng sự kiện ngoại lệ: Nếu môn tiên quyết tạo chu trình hoặc buổi học trùng phòng/giáo viên/lớp, hệ thống chặn và trả mã lỗi 400/409.
Hình ảnh 4. Biểu đồ Use Case phân rã: Quản lý Cơ sở vật chất, Kho linh kiện & Sửa chữa

![Hình ảnh 4. Biểu đồ Use Case phân rã: Quản lý Cơ sở vật chất, Kho linh kiện & Sửa chữa](file:///C:/Users/Anh Sang/.gemini/antigravity/brain/8acdf709-f093-4e8e-819a-29a9d4edb023/scratch/diagrams/diag_05_usecase_facility_repair.png)
*Hình ảnh 4. Biểu đồ Use Case phân rã: Quản lý Cơ sở vật chất, Kho linh kiện & Sửa chữa*

Điều kiện trước: Module FACILITY_MANAGEMENT đang ở trạng thái ENABLED.
Dòng sự kiện chính: Phòng CSVC quản lý 28+ phòng và báo sự cố; mọi người dùng báo sự cố phòng máy; Kỹ thuật viên sửa chữa, yêu cầu xuất kho và khai báo chi phí; Trưởng phòng CSVC/Thủ kho duyệt xuất kho, duyệt chi phí và xem 5 báo cáo thống kê.

### f. Sơ đồ phân rã chức năng hệ thống

Hình ảnh 5. Sơ đồ phân rã chức năng hệ thống MEMS (5 nhóm chức năng cốt lõi)

![Hình ảnh 5. Sơ đồ phân rã chức năng hệ thống MEMS (5 nhóm chức năng cốt lõi)](file:///C:/Users/Anh Sang/.gemini/antigravity/brain/8acdf709-f093-4e8e-819a-29a9d4edb023/scratch/diagrams/diag_06_context_decomposition.png)
*Hình ảnh 5. Sơ đồ phân rã chức năng hệ thống MEMS (5 nhóm chức năng cốt lõi)*


### g. Sơ đồ luồng dữ liệu (DFD), Tuần tự (Sequence) và Hoạt động (Activity)

Hình ảnh 6. Sơ đồ luồng dữ liệu (DFD mức đỉnh) của hệ thống MEMS

![Hình ảnh 6. Sơ đồ luồng dữ liệu (DFD mức đỉnh) của hệ thống MEMS](file:///C:/Users/Anh Sang/.gemini/antigravity/brain/8acdf709-f093-4e8e-819a-29a9d4edb023/scratch/diagrams/diag_07_dfd_top.png)
*Hình ảnh 6. Sơ đồ luồng dữ liệu (DFD mức đỉnh) của hệ thống MEMS*

Hình ảnh 7. Biểu đồ Tuần tự: Đăng nhập JWT, Kiểm tra License & Tổng hợp quyền truy cập

![Hình ảnh 7. Biểu đồ Tuần tự: Đăng nhập JWT, Kiểm tra License & Tổng hợp quyền truy cập](file:///C:/Users/Anh Sang/.gemini/antigravity/brain/8acdf709-f093-4e8e-819a-29a9d4edb023/scratch/diagrams/diag_08_seq_auth_license.png)
*Hình ảnh 7. Biểu đồ Tuần tự: Đăng nhập JWT, Kiểm tra License & Tổng hợp quyền truy cập*

Hình ảnh 8. Biểu đồ Hoạt động: Quy trình và thuật toán Tự động xếp lịch (AutoScheduleSolver)

![Hình ảnh 8. Biểu đồ Hoạt động: Quy trình và thuật toán Tự động xếp lịch (AutoScheduleSolver)](file:///C:/Users/Anh Sang/.gemini/antigravity/brain/8acdf709-f093-4e8e-819a-29a9d4edb023/scratch/diagrams/diag_09_activity_autoschedule.png)
*Hình ảnh 8. Biểu đồ Hoạt động: Quy trình và thuật toán Tự động xếp lịch (AutoScheduleSolver)*

Hình ảnh 9. Biểu đồ Tuần tự: Báo sự cố, Tự động phân công kỹ thuật viên, Xuất kho & Duyệt chi phí

![Hình ảnh 9. Biểu đồ Tuần tự: Báo sự cố, Tự động phân công kỹ thuật viên, Xuất kho & Duyệt chi phí](file:///C:/Users/Anh Sang/.gemini/antigravity/brain/8acdf709-f093-4e8e-819a-29a9d4edb023/scratch/diagrams/diag_10_seq_incident_repair.png)
*Hình ảnh 9. Biểu đồ Tuần tự: Báo sự cố, Tự động phân công kỹ thuật viên, Xuất kho & Duyệt chi phí*


## 3. Thiết kế kiến trúc, Cơ sở dữ liệu và API


### a. Kiến trúc tổng thể & Triển khai Microservices

Hình ảnh 10. Sơ đồ Kiến trúc tổng thể & Triển khai Microservices MEMS

![Hình ảnh 10. Sơ đồ Kiến trúc tổng thể & Triển khai Microservices MEMS](file:///C:/Users/Anh Sang/.gemini/antigravity/brain/8acdf709-f093-4e8e-819a-29a9d4edb023/scratch/diagrams/diag_01_architecture.png)
*Hình ảnh 10. Sơ đồ Kiến trúc tổng thể & Triển khai Microservices MEMS*

Bảng 4. Bảng tổng hợp các thành phần kiến trúc trong dự án MEMS
| Thành phần | Cổng | Công nghệ | Trách nhiệm chính (Đã xác nhận trong mã nguồn) |
|---|---|---|---|
| Frontend SPA | 5173 | React 19 + Vite + Tailwind v4 | Giao diện người dùng (36 routes), proxy /api -> Gateway |
| APIGateway | 8080 | Spring Cloud Gateway | Định tuyến tập trung, xử lý CORS và StripPrefix |
| EurekaServer | 8761 | Netflix Eureka Server | Đăng ký và khám phá dịch vụ trong mạng Docker |
| IdentityService | 8081 | Spring Boot + mems_identity_db | JWT, Refresh Token, Tài khoản, 65 Quyền, Ed25519 License |
| PeopleService | 8082 | Spring Boot + mems_people_db | Tổ chức, Phòng ban, Chức vụ, Nhân sự, GV, SV, Lớp, Môn, CTĐT, Duyệt |
| ScheduleService | 8083 | Spring Boot + mems_schedule_db | Khung tiết, Lịch học, Room Schedule, Lịch bận GV, AutoScheduleSolver |
| FacilityService | 8084 | Spring Boot + mems_facility_db | Phòng, Thiết bị, Linh kiện Serial, Kho, Sự cố, Sửa chữa, Báo cáo |
| ocr-service (Phụ trợ) | 8000 | Python + FastAPI + PaddleOCR | Dịch vụ OCR độc lập trong repo, chưa nối vào Gateway và Frontend |


### b. Thiết kế Cơ sở dữ liệu (4 Schemas MySQL 8.0)

Qua trích xuất trực tiếp từ information_schema của 4 cơ sở dữ liệu MySQL đang vận hành, hệ thống gồm 67 bảng nghiệp vụ cốt lõi (627 cột dữ liệu) phân tách theo từng dịch vụ:
Hình ảnh 11. Sơ đồ quan hệ dữ liệu (ERD) trên 4 schema MySQL 8.0 của MEMS

![Hình ảnh 11. Sơ đồ quan hệ dữ liệu (ERD) trên 4 schema MySQL 8.0 của MEMS](file:///C:/Users/Anh Sang/.gemini/antigravity/brain/8acdf709-f093-4e8e-819a-29a9d4edb023/scratch/diagrams/diag_11_erd_4schemas.png)
*Hình ảnh 11. Sơ đồ quan hệ dữ liệu (ERD) trên 4 schema MySQL 8.0 của MEMS*

Bảng 5. Tổng hợp cấu trúc 4 schema cơ sở dữ liệu MySQL 8.0
| Schema MySQL | Số bảng cốt lõi | Danh sách bảng đã xác nhận |
|---|---|---|
| mems_identity_db | 13 bảng cốt lõi | organization, organization_license, organization_module, module, account, role, account_role, permission, role_permission, permission_bundle, permission_bundle_item, refresh_token, audit_log |
| mems_people_db | 30 bảng cốt lõi | department, department_module, department_member, position, position_permission, member_position, staff_profile, teacher_profile, teacher_specialty, teacher_subject, teacher_constraint, teacher_workload_default, specialty, subject_category, subject, curriculum, curriculum_subject, curriculum_subject_prerequisite, school_class, class_subject, class_student, student, resignation_request, transfer_request, transfer_approval, delegation, delegation_permission, notification, people_audit_log, outbox_event |
| mems_schedule_db | 11 bảng cốt lõi | org_schedule_setting, time_slot, class, session, session_impact, teacher_unavailable_time, schedule_draft, schedule_draft_item, schedule_draft_unscheduled, inbox_event, consumer_aggregate_state |
| mems_facility_db | 13 bảng cốt lõi | classroom, equipment, computer_component, stock_item, stock_movement, stock_issue_request, stock_issue_request_item, incident_report, incident_event_log, repair_record, repair_replacement, repair_cost, repair_escalation_rule |


### c. Thiết kế API & Ma trận phân quyền RBAC

Qua quét toàn bộ mã nguồn Backend, hệ thống có 52 Controller công bố 268 phương thức ánh xạ REST endpoint (bao gồm API qua APIGateway và API nội bộ /internal/**). Hệ thống vận hành 5 vai trò thực tế (OWNER, MANAGER, STAFF, TEACHER, STUDENT) cùng 65 mã quyền chuẩn hiển thị tiếng Việt, kiểm soát chặt chẽ phạm vi phòng ban và 4 module License.
Bảng 6. Tóm tắt phân quyền 5 vai trò vận hành của hệ thống MEMS
| Vai trò (Role) | Phạm vi dữ liệu | Quyền hạn thực tế được xác nhận trong AccessProfileService |
|---|---|---|
| OWNER | Toàn tổ chức (4 module) | Toàn quyền nghiệp vụ trong 4 module; xem License/Module chỉ đọc; bị chặn /api/v1/installer/** |
| MANAGER / DEPT_HEAD | Theo phòng ban & chức vụ | Quyền theo chức vụ giữ; phê duyệt nghỉ việc, điều chuyển, hủy lớp, điều phối CSVC nếu giữ chức vụ DEPT_HEAD |
| STAFF | Theo phòng ban (4 đơn vị) | Giáo vụ (lịch/môn/CTĐT/lớp), CTHSSV (sinh viên/lớp), Kỹ thuật (thiết bị/máy/sửa chữa/kho), CSVC (phòng/sự cố) |
| TEACHER | Cá nhân + Lớp phụ trách | Xem lớp của tôi (/classes/my), lịch dạy (/schedules/me), tự đăng ký/xóa lịch bận chờ duyệt (/unavailable-times) |
| STUDENT | Chỉ Cổng cá nhân (SELF) | Xem hồ sơ cá nhân (/students/me), lớp đang học (/students/me/classes), lịch học (/schedules/me), báo sự cố |


# CHƯƠNG 4: XÂY DỰNG ỨNG DỤNG, KIỂM THỬ VÀ TRIỂN KHAI


## 1. Chuẩn bị môi trường và cấu trúc mã nguồn

- **Môi trường Backend: **JDK 17+ (khuyến nghị 17 hoặc 21), Maven Wrapper (mvnw / mvnw.cmd), MySQL 8.0.16+ (cổng 3306) và Docker / Docker Compose.
- **Môi trường Frontend: **Node.js 20+ (CI sử dụng Node 22), npm và Vite dev server tại cổng 5173.
- **Cấu trúc thư mục chính: **backend/ (6 module Spring), frontend/ (kiến trúc feature-based: auth, organization, academic, schedule, facility, workflows), docs/ (tài liệu và migration SQL), scripts/ (license-tool.mjs, seed demo, reset DB test) và ocr-service/ (dịch vụ phụ trợ độc lập).

## 2. Giao diện thực tế của hệ thống

Dưới đây là các hình ảnh giao diện thực tế được chụp trực tiếp trên hệ thống MEMS đang vận hành (http://localhost:5173) qua nhiều vai trò khác nhau:
Hình ảnh 12. Giao diện Bảng điều khiển Tổng quan Tổ chức của OWNER (/to-chuc)

![Hình ảnh 12. Giao diện Bảng điều khiển Tổng quan Tổ chức của OWNER (/to-chuc)](file:///C:/Users/Anh Sang/.gemini/antigravity/brain/8acdf709-f093-4e8e-819a-29a9d4edb023/browser_evidence/01aee097-6d9d-4869-91d1-7f5544786e8a/final_step_120.png)
*Hình ảnh 12. Giao diện Bảng điều khiển Tổng quan Tổ chức của OWNER (/to-chuc)*

Hình ảnh 13. Giao diện Bản quyền & Module chỉ đọc (MEMS-2026-ALL, 100/100 tài khoản, 4 module kích hoạt)

![Hình ảnh 13. Giao diện Bản quyền & Module chỉ đọc (MEMS-2026-ALL, 100/100 tài khoản, 4 module kích hoạt)](file:///C:/Users/Anh Sang/.gemini/antigravity/brain/8acdf709-f093-4e8e-819a-29a9d4edb023/browser_evidence/1a72cf3c-19a2-4683-9157-730b8a61faf4/final_step_131.png)
*Hình ảnh 13. Giao diện Bản quyền & Module chỉ đọc (MEMS-2026-ALL, 100/100 tài khoản, 4 module kích hoạt)*

Hình ảnh 14. Giao diện Quản lý Phòng ban (/to-chuc/phong-ban)

![Hình ảnh 14. Giao diện Quản lý Phòng ban (/to-chuc/phong-ban)](file:///C:/Users/Anh Sang/.gemini/antigravity/brain/8acdf709-f093-4e8e-819a-29a9d4edb023/browser_evidence/01aee097-6d9d-4869-91d1-7f5544786e8a/final_step_22.png)
*Hình ảnh 14. Giao diện Quản lý Phòng ban (/to-chuc/phong-ban)*

Hình ảnh 15. Giao diện Danh bạ Nhân sự & Tìm kiếm (/to-chuc/nhan-su)

![Hình ảnh 15. Giao diện Danh bạ Nhân sự & Tìm kiếm (/to-chuc/nhan-su)](file:///C:/Users/Anh Sang/.gemini/antigravity/brain/8acdf709-f093-4e8e-819a-29a9d4edb023/browser_evidence/01aee097-6d9d-4869-91d1-7f5544786e8a/final_step_71.png)
*Hình ảnh 15. Giao diện Danh bạ Nhân sự & Tìm kiếm (/to-chuc/nhan-su)*

Hình ảnh 16. Giao diện Quản lý 18 Lớp học gắn Chương trình đào tạo (/dao-tao/lop-hoc)

![Hình ảnh 16. Giao diện Quản lý 18 Lớp học gắn Chương trình đào tạo (/dao-tao/lop-hoc)](file:///C:/Users/Anh Sang/.gemini/antigravity/brain/8acdf709-f093-4e8e-819a-29a9d4edb023/browser_evidence/7c4894ff-b8b3-4202-9cc1-eccda83e2ec1/final_step_36.png)
*Hình ảnh 16. Giao diện Quản lý 18 Lớp học gắn Chương trình đào tạo (/dao-tao/lop-hoc)*

Hình ảnh 17. Giao diện Cấu hình lịch & Duyệt lịch bận giáo viên (/dao-tao/cau-hinh-lich)

![Hình ảnh 17. Giao diện Cấu hình lịch & Duyệt lịch bận giáo viên (/dao-tao/cau-hinh-lich)](file:///C:/Users/Anh Sang/.gemini/antigravity/brain/8acdf709-f093-4e8e-819a-29a9d4edb023/browser_evidence/01aee097-6d9d-4869-91d1-7f5544786e8a/final_step_137.png)
*Hình ảnh 17. Giao diện Cấu hình lịch & Duyệt lịch bận giáo viên (/dao-tao/cau-hinh-lich)*

Hình ảnh 18. Giao diện Lịch học chính thức & Bộ lọc theo Phòng học (/dao-tao/lich-hoc)

![Hình ảnh 18. Giao diện Lịch học chính thức & Bộ lọc theo Phòng học (/dao-tao/lich-hoc)](file:///C:/Users/Anh Sang/.gemini/antigravity/brain/8acdf709-f093-4e8e-819a-29a9d4edb023/browser_evidence/01aee097-6d9d-4869-91d1-7f5544786e8a/final_step_161.png)
*Hình ảnh 18. Giao diện Lịch học chính thức & Bộ lọc theo Phòng học (/dao-tao/lich-hoc)*

Hình ảnh 19. Giao diện Chi tiết Máy tính & 5 Linh kiện có Serial (/dao-tao/co-so-vat-chat/may-tinh/:id)

![Hình ảnh 19. Giao diện Chi tiết Máy tính & 5 Linh kiện có Serial (/dao-tao/co-so-vat-chat/may-tinh/:id)](file:///C:/Users/Anh Sang/.gemini/antigravity/brain/8acdf709-f093-4e8e-819a-29a9d4edb023/browser_evidence/01aee097-6d9d-4869-91d1-7f5544786e8a/final_step_184.png)
*Hình ảnh 19. Giao diện Chi tiết Máy tính & 5 Linh kiện có Serial (/dao-tao/co-so-vat-chat/may-tinh/:id)*

Hình ảnh 20. Giao diện Thiết bị của Kỹ thuật viên (kythuat02) ẩn bảng Phòng học đúng phân quyền

![Hình ảnh 20. Giao diện Thiết bị của Kỹ thuật viên (kythuat02) ẩn bảng Phòng học đúng phân quyền](file:///C:/Users/Anh Sang/.gemini/antigravity/brain/8acdf709-f093-4e8e-819a-29a9d4edb023/browser_evidence/1a72cf3c-19a2-4683-9157-730b8a61faf4/final_step_125.png)
*Hình ảnh 20. Giao diện Thiết bị của Kỹ thuật viên (kythuat02) ẩn bảng Phòng học đúng phân quyền*

Hình ảnh 21. Giao diện Từ chối truy cập (403) khi Giáo viên truy cập URL quản trị trái quyền

![Hình ảnh 21. Giao diện Từ chối truy cập (403) khi Giáo viên truy cập URL quản trị trái quyền](file:///C:/Users/Anh Sang/.gemini/antigravity/brain/8acdf709-f093-4e8e-819a-29a9d4edb023/browser_evidence/1a72cf3c-19a2-4683-9157-730b8a61faf4/final_step_78.png)
*Hình ảnh 21. Giao diện Từ chối truy cập (403) khi Giáo viên truy cập URL quản trị trái quyền*


## 3. Kiểm thử hệ thống

Hệ thống đã được kiểm thử toàn diện trên cả tầng Unit/Integration Test tự động và kiểm thử tích hợp API/UI thực tế (ngày thực thi 27/12/2026):
Bảng 7. Kết quả kiểm thử tự động và kiểm thử toàn diện hệ thống MEMS
| Hạng mục kiểm thử | Phương thức / Lệnh thực thi | Kết quả xác nhận thực tế |
|---|---|---|
| Backend — PeopleService | .\mvnw.cmd test (gồm StudentControllerSecurityTest) | 402 / 402 PASS (0 lỗi) |
| Backend — ScheduleService | .\mvnw.cmd test (gồm AutoScheduleSolverTest & RoomTest) | 126 / 126 PASS (0 lỗi) |
| Backend — FacilityService | .\mvnw.cmd test (gồm IncidentRepairWorkflowTest & Security) | 46 / 46 PASS (0 lỗi) |
| Backend — IdentityService & APIGateway | .\mvnw.cmd test | BUILD SUCCESS (Gateway 3/3 PASS, 0 lỗi) |
| Frontend — Vitest & Build | npx vitest run & npm run build (tsc -b && vite build) | 36/36 file (251/251 test PASS), build sạch |
| Bộ kiểm thử toàn diện 316 Test Cases | Live API (localhost:8080) + Live Browser (localhost:5173) + MockMvc/Vitest | 314 PASS, 0 FAIL, 2 BLOCKED (TC-STU-001/002 do trần License 100/100) |


## 4. Hướng dẫn triển khai Docker Compose & CI/CD

Quy trình triển khai sạch cho một tổ chức mới gồm 4 bước chính đã được kiểm chứng trong README.md và docker-compose.yml:
```text
# 1. Tạo cấu hình môi trường từ mẫu và điền khóa bí mật + LICENSE_PUBLIC_KEY
copy .env.example .env

# 2. Tạo 4 database rỗng utf8mb4 trong MySQL 8.0
CREATE DATABASE mems_identity_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE DATABASE mems_people_db   CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE DATABASE mems_schedule_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE DATABASE mems_facility_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

# 3. Build và khởi chạy toàn bộ cụm Microservices Backend
docker compose up -d --build

# 4. Chạy giao diện Frontend
cd frontend && npm ci && npm run dev
```

# CHƯƠNG 5: KẾT LUẬN VÀ HƯỚNG PHÁT TRIỂN


## 1. Kết quả đạt được

- **Hoàn thành kiến trúc Microservices Single-Organization On-Premise: **6 thành phần Spring Boot/Cloud vận hành ổn định qua APIGateway và 4 database MySQL tách biệt, bảo vệ bản quyền thương mại bằng chữ ký số Ed25519.
- **Hoàn thiện phân quyền RBAC đa tầng chặt chẽ: **Phân biệt rõ vai trò vận hành, 65 quyền hiển thị tiếng Việt, kiểm tra đồng bộ cả trên Frontend (ẩn menu/nút, chặn URL) và Backend (ModuleGuard + Actor scope).
- **Hoàn thiện các phân hệ nghiệp vụ trọng tâm: **Quản lý tổ chức/nhân sự, quy trình duyệt nội bộ, quản lý đào tạo/giáo viên/sinh viên, tự động xếp thời khóa biểu (MRV + Backtracking) kèm Room Schedule, và quy trình quản lý phòng máy – sự cố – kho linh kiện – sửa chữa.
- **Vượt qua toàn bộ kiểm thử tự động và kiểm thử 316 tình huống: **Đạt 100% pass trên toàn bộ unit/integration test Backend & Frontend; 314/316 test case toàn diện PASS (2 test case đăng nhập live STUDENT được ghi nhận BLOCKED trung thực do giới hạn License mẫu 100/100).

## 2. Hạn chế và các phần chưa triển khai trong hệ thống hiện tại

- **Hai màn hình học vụ còn ở trạng thái giữ chỗ (api-missing): **Điểm danh buổi học (/dao-tao/diem-danh) và Yêu cầu đổi lịch (/dao-tao/yeu-cau-doi-lich) chưa có API Backend tương ứng.
- **Chức năng quên/đặt lại mật khẩu tự động qua Email: **Chưa triển khai gửi email khôi phục; hiện thực hiện cấp lại mật khẩu tạm thông qua quản trị viên.
- **Dịch vụ ocr-service chưa tích hợp vào luồng chính: **Thư mục ocr-service (Python + FastAPI + PaddleOCR) hoạt động độc lập nhưng chưa nối qua APIGateway và chưa gắn vào giao diện MEMS.

## 3. Hướng phát triển

- Hoàn thiện API Backend cho Điểm danh chuyên cần và Yêu cầu đổi lịch buổi học, thay thế 2 trang giữ chỗ trên Frontend.
- Tích hợp dịch vụ ocr-service vào luồng nhập hồ sơ sinh viên/nhân sự hoặc hóa đơn sửa chữa thiết bị qua APIGateway.
- Bổ sung dịch vụ gửi Email thông báo (lịch học, duyệt đơn, đặt lại mật khẩu) và mở rộng gói License có số lượng maxUsers lớn hơn khi triển khai cho các cơ sở đông sinh viên.

# TÀI LIỆU THAM KHẢO

1. Spring Boot 3.1.8 Reference Documentation. https://docs.spring.io/spring-boot/docs/3.1.8/reference/html/
2. Spring Cloud 2022.0.5 & Spring Cloud Gateway Documentation. https://spring.io/projects/spring-cloud-gateway
3. React 19 & TypeScript Official Documentation. https://react.dev/
4. Tailwind CSS v4 & Radix UI Primitives Documentation. https://tailwindcss.com/docs
5. TanStack Query v5 & Zustand State Management Documentation. https://tanstack.com/query/latest
6. RFC 8032 — Edwards-Curve Digital Signature Algorithm (EdDSA / Ed25519). https://datatracker.ietf.org/doc/html/rfc8032
7. MySQL 8.0 Reference Manual (InnoDB, Transactions & Locking). https://dev.mysql.com/doc/refman/8.0/en/
8. Docker Compose & GitHub Actions Documentation. https://docs.docker.com/compose/
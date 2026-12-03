# Kịch bản demo MEMS — 12 phút (cập nhật 03/12/2026)

Dùng khi bảo vệ hoặc họp tiến độ. Mỗi bước ghi rõ **tài khoản**, **màn**, **câu nói**
và **kết quả phải thấy**. Nếu một bước không ra đúng kết quả thì dừng lại sửa, đừng
nói tiếp — hội đồng sẽ hỏi đúng chỗ đó.

Chuẩn bị: `docker compose up -d` (MySQL + 6 service), FE `bun run dev` (hoặc
`npm run dev`) ở `http://127.0.0.1:5173`, seed `db.sql` mới nhất. Mở sẵn 2 tab:
tab A = trình duyệt thường, tab B = cửa sổ riêng (để đăng nhập 2 vai trò cùng lúc).

## 0. Mở đầu (1 phút)

> "MEMS là hệ thống quản lý đào tạo **đa tổ chức**: một bản triển khai phục vụ nhiều
> trường/trung tâm, mỗi tổ chức có dữ liệu và bật-tắt module riêng. Hôm nay tôi đi
> theo đúng một vòng nghiệp vụ: tạo dữ liệu đào tạo → xếp lịch tự động → giáo viên và
> sinh viên nhìn thấy lịch của mình."

## 1. Admin hệ thống: tổ chức & module (2 phút)

1. Đăng nhập admin hệ thống (tab A) → `/quan-tri/to-chuc` (tổ chức chờ duyệt) và
   `/quan-tri/to-chuc/tat-ca` (tất cả tổ chức). **Thấy**: danh sách tổ chức, trạng thái.
   Lần đăng nhập đầu bằng mật khẩu tạm sẽ bị chặn bởi modal **Đổi mật khẩu tạm** — đổi xong
   đăng nhập lại.
2. Mở một tổ chức → tab **Module** (`/quan-tri/to-chuc/:id/module`), tắt `FACILITY_MANAGEMENT`, lưu.
   **Thấy**: banner/tổ chức mất module, và mục Cơ sở vật chất biến mất khỏi menu của tổ chức đó.
3. Bật lại module. **Nói**: "Bật/tắt module là ranh giới tính năng theo hợp đồng, BE
   chặn bằng `MODULE_NOT_ENABLED` chứ không chỉ ẩn menu."

## 2. Cán bộ quản lý: dữ liệu đào tạo (3 phút)

Đăng nhập `gv@mems.vn` (Giáo vụ) ở tab A.

1. `/mon-hoc` → tạo môn "Trí tuệ nhân tạo" (45 phút/tiết, cần phòng máy nếu là môn thực hành).
2. `/chuong-trinh-dao-tao` → mở khung "CNTT K18" → thêm môn vừa tạo vào học kỳ.
   **Nói**: "Chương trình là khung; lớp là nơi khung được *áp* thành kế hoạch thật."
3. `/lop-hoc` → mở lớp `CNTT-K18-A` → nút **Môn học của lớp** (`/lop-hoc/:id/mon-hoc`).
4. Bấm **Áp chương trình** → chọn "CNTT K18" → **Áp dụng cho lớp**.
   **Thấy**: bảng môn của lớp xuất hiện, cột *Nguồn* = "Từ chương trình", cột
   *Số buổi/tuần* có giá trị.
5. Sửa một dòng: đổi **Số buổi/tuần** 2 → 3, lưu. **Nói**: "PUT gửi kèm version của
   lớp, nên hai người sửa cùng lúc thì người sau nhận `VERSION_CONFLICT` chứ không ghi đè."

## 3. Cấu hình tiết & xếp lịch tự động (3 phút)

1. `/cau-hinh-lich` → **Thấy** lưới tiết 1..n. Sửa giờ tiết 1 thành `07:30–08:15`,
   bỏ tick "Nối tiết sau" ở tiết có giờ nghỉ, **Lưu cấu hình**.
2. Thử nhập `7h30` rồi lưu → **Thấy**: "Giờ phải theo dạng HH:mm" và **không** có request nào đi.
3. `/tu-dong-xep-lich` → chọn **nhiều lớp** (multi-select) + nhiều môn, chạy xếp lịch.
   **Thấy**: bảng kết quả theo lớp, số buổi khớp *Số buổi/tuần* đã đặt ở bước 2.5.
4. Nếu có lớp không xếp được: bảng lý do hiện rõ (thiếu phòng máy / quá tải giáo viên).
   **Nói**: "Xung đột không bị 'ăn' thành công — mỗi buổi không xếp được đều có lý do."

## 4. Giáo viên & sinh viên (2 phút)

1. Tab B: đăng nhập tài khoản giáo viên → `/lich-cua-toi`. **Thấy**: đúng các buổi
   vừa xếp, kèm lớp/phòng.
2. `/lop-hoc-cua-toi` → lớp của mình → danh sách học sinh.
3. Tab B (hoặc tab A sau khi đăng xuất): đăng nhập học sinh → `/hoc-sinh/lop-cua-toi`
   và `/lich-cua-toi`. **Thấy**: chỉ dữ liệu của chính mình; gõ URL của lớp khác bị chặn.

## 5. Truy vết & vận hành (1 phút)

1. Admin: `/quan-tri/nhat-ky` — thấy các thao tác vừa làm (tạo môn, sửa lịch).
2. Mở `docs/truy-vet-srs-fe-test.md`: "mỗi yêu cầu trong SRS ánh xạ tới route và file
   test; màn nào chưa có test thì bảng ghi thẳng là chưa có."

## Câu chốt (30 giây)

> "Phần đã chạy end-to-end: đăng nhập đa tổ chức, module, nhân sự, môn/chương trình,
> môn của lớp, cấu hình tiết, xếp lịch tự động và ba khối tự phục vụ.
> Phần còn nợ, đã ghi trong `docs/truy-vet-srs-fe-test.md` và
> `docs/yeu-cau-be-con-thieu.md`: hai API quên/đặt lại mật khẩu, `gender`/`version` của
> học sinh, lịch sử trạng thái thiết bị, và yêu cầu đổi lịch (dời buổi/dạy thay) chưa có
> endpoint ở BE."

## Nếu bị hỏi khó

| Câu hỏi | Trả lời ngắn |
| --- | --- |
| Sao không dùng Ant Design? | Design system nội bộ Astryx: token màu/chữ/nhịp cố định, đã port 43 màn; lý do ở `docs/ui-conventions.md` mục 0. |
| Vì sao FE không tự tính lịch? | Xếp lịch là ràng buộc tổ hợp, phải chạy trên toàn bộ dữ liệu tổ chức; FE chỉ hiển thị kết quả và lý do từ chối. |
| Test tới đâu? | `vitest`: 78 file, 690 test (unit/component, **mock** — chưa phải integration); `tsc` và `eslint` sạch. Số liệu + kết quả kiểm thử hộp đen ở `docs/trang-thai-hien-tai-2026-12-03.md`. |
| Bảo mật đa tổ chức? | Mọi truy vấn BE lọc theo `org_id` lấy từ JWT; FE không gửi `orgId` trong tham số nghiệp vụ. |

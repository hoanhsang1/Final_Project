# Design: Nhóm menu bên trái + trạng thái active rõ hơn

- Ngày: 2026-11-28
- Trạng thái: **Chờ duyệt**
- Phạm vi: chỉ frontend (`frontend/src/**`), không đụng backend/DB.

## 1. Bối cảnh & vấn đề

Menu console hiện tại dùng chung `ConsoleMenu` cho cột bên desktop (≥1024px) và
`Drawer` mobile. `ConsoleMenu.tsx` render một danh sách phẳng, mọi mục cùng kiểu;
`ConsoleMenu.css` đánh dấu mục đang mở bằng nền nhạt + vạch trái 3px.

Ba nguồn menu (`admin/consoleMenu.ts`, `owner/ownerMenu.ts`,
`sprint4/academicMenu.ts`) đều trả về `ConsoleMenuItem[]` nhưng **không có khái
niệm nhóm**. Hệ quả:

- Menu Đào tạo trộn mục *cá nhân* (`Trang cá nhân`, `Hồ sơ`, `Lớp của tôi`) với
  mục *quản lý* (`Giáo viên`, `Lớp học`, `Học sinh`) và *lịch* trong cùng một dãy.
- Với 8–11 mục (tuỳ quyền), người dùng phải đọc từng dòng để tìm mục mình cần.
- Active state quá nhẹ, dễ lướt qua khi đang ở màn chi tiết hoặc màn con.
- Các icon `Lịch`, `Buổi bị ảnh hưởng`, `Tự động xếp lịch`, `Lịch của tôi`
  gần như giống nhau (đều là khung lịch + ký hiệu nhỏ).

## 2. Tham khảo đã tra cứu

| Nguồn | Điểm áp dụng |
| --- | --- |
| [Ant Design — Navigation](https://ant.design/docs/spec/research-navigation/) | Sidebar hợp khi >6 mục; nên xếp 1–3 cấp và gom mục liên quan. |
| [Material 3 — Navigation drawer](https://m3.material.io/components/navigation-drawer/guidelines) | Mục đích đến hiện tại cần state rõ; drawer modal có scrim/Escape (đã có qua `Drawer`). |
| [shadcn/ui — Sidebar](https://ui.shadcn.com/docs/components/base/sidebar) | `SidebarGroup` + nhãn nhóm; nhãn ẩn khi thu gọn (không làm collapse trong lần này). |
| [UX Guides — How to design navigation](https://uxguides.com/guides/how-to-design-navigation) / [Sidebar patterns](https://girardmedia.com/blog/sidebar-navigation-design-web-applications) | Sidebar cố định + section là mẫu chuẩn của Linear/Notion/Figma cho app nhiều mục. |

Quyết định: **giữ sidebar cố định 248px, thêm nhóm, làm active rõ hơn**. Không
làm icon rail collapse, không chuyển sang top nav (xem §7).

## 3. Mục tiêu

1. Người dùng quét menu theo nhóm trong 1–2 giây thay vì đọc từng dòng.
2. Mục đang mở nhìn thấy rõ ở cả desktop và mobile.
3. Icon của 4 mục lịch đọc được khác biệt khi liếc nhanh.
4. Giữ nguyên 100% hành vi điều hướng, quyền, route và API.

## 4. Không làm (non-goals)

- Không đổi route, `active*MenuKey`, landing redirect hay permission helper.
- Không thêm collapse/icon rail, command palette (`Cmd+K`) hay top navigation.
- Không đổi `ConsoleShell` header/skip link/logout, `vite.config.ts`, env, backend, DB.
- Không thêm dependency; không push git.

## 5. Thiết kế chi tiết

### 5.1. Mở rộng `ConsoleMenuItem`

Thêm field tuỳ chọn:

```ts
/** Nhãn nhóm hiển thị trên menu; cùng nhóm → đứng cạnh nhau. */
group?: string;
```

Vì là optional, mọi test/ caller hiện tại (kể cả fixture trong
`ConsoleMenu.test.tsx`) vẫn biên dịch. Thứ tự nhóm được suy từ **lần xuất hiện
đầu tiên** trong mảng `items`, nên lọc theo module status (`filterMenuByModuleStatus`)
không làm xáo trộn thứ tự.

Mỗi module menu định nghĩa hằng nhóm riêng để tránh hardcode rải rác:

- `admin/consoleMenu.ts`: `Tổng quan`, `Tổ chức`, `Hệ thống`.
- `owner/ownerMenu.ts`: `Tổ chức`, `Cơ sở vật chất`.
- `sprint4/academicMenu.ts`: `Cá nhân`, `Quản lý`, `Lịch`.

### 5.2. Gán nhóm cụ thể

| Console | Nhóm | Mục |
| --- | --- | --- |
| Admin | Tổng quan | Tổng quan |
| Admin | Tổ chức | Tổ chức chờ duyệt, Tất cả tổ chức |
| Admin | Hệ thống | Danh mục module, Quản lý tài khoản, Nhật ký hệ thống |
| Owner | Tổ chức | Phòng ban, Chức vụ, Module |
| Owner | Cơ sở vật chất | Cơ sở vật chất |
| Cơ sở vật chất | *(không nhóm)* | Cơ sở vật chất, Sự cố |
| Đào tạo | Cá nhân | Trang cá nhân, Hồ sơ của tôi, Lớp của tôi |
| Đào tạo | Quản lý | Giáo viên, Lớp học, Học sinh |
| Đào tạo | Lịch | Lịch, Buổi bị ảnh hưởng, Tự động xếp lịch, Lịch của tôi |

Thứ tự tương đối của liên kết **giữ nguyên ở Admin và Đào tạo** (chỉ chèn nhãn
nhóm; `Lịch của tôi` vốn đã đứng cuối nên gom vào nhóm Lịch không dịch chuyển).
Riêng `OWNER_MENU` đổi thứ tự: đưa `Module` lên **trước** `Cơ sở vật chất` để
nhóm “Tổ chức” không bị tách đôi thành hai đoạn. Kỳ vọng trong
`ownerMenu.test.ts` được cập nhật theo; `activeOwnerMenuKey` không đổi.

Quy tắc chống nhãn thừa: nếu sau khi gom chỉ còn **1 nhóm** (hoặc không mục nào
khai báo `group`), `ConsoleMenu` render danh sách phẳng như cũ — không hiện
tiêu đề nhóm đơn lẻ.

### 5.3. Render trong `ConsoleMenu.tsx`

Tách helper `groupMenuItems(items)` (export để test): trả về mảng
`{ label, items }` theo thứ tự first-seen; trả `[]` khi chỉ có 1 nhóm.

Cấu trúc đề xuất:

```tsx
<nav aria-label={menuAriaLabel} className="mems-console-menu">
  {groups.length === 0 ? (
    <ul className="mems-console-menu__list">{renderLinks(items)}</ul>
  ) : (
    groups.map((group) => (
      <div key={group.label} role="group" aria-label={group.label}
           className="mems-console-menu__group">
        <p className="mems-console-menu__group-label" aria-hidden="true">
          {group.label}
        </p>
        <ul className="mems-console-menu__list">{renderLinks(group.items)}</ul>
      </div>
    ))
  )}
</nav>
```

- `role="group"` + `aria-label` giúp đọc phần tử theo nhóm; nhãn `aria-hidden`
  tránh bị đọc trùng.
- Mỗi mục vẫn là `AppLink` thật với `aria-current="page"` như hiện tại.
- `onSelect` vẫn được truyền từ Drawer để đóng sau khi bấm.

### 5.4. CSS (`ConsoleMenu.css`)

- Giữ padding/list gap hiện tại; thêm `.mems-console-menu__group` với
  `margin-block-start: var(--spacing-4)` (nhóm đầu bỏ margin).
- `.mems-console-menu__group-label`: chữ thường trong code + `text-transform: uppercase`,
  `font-weight: semibold`, `color: var(--color-text-secondary)`, tracking nhẹ,
  `padding-inline: var(--spacing-3)`. Dùng token có sẵn, fallback khi thiếu.
- Active: giữ nền `--color-accent-muted` nhưng vạch trái kéo gần hết chiều cao
  item, `color/accent` do `AppLink` giữ; thêm rule `:hover` để mục active không
  bị nền hover thường lấn át. Không đổi cấu trúc `aria-current` (BR-08).
- Không đụngCSS của `.astryx-*`; class vẫn nằm ngoài layer như comment hiện tại.

### 5.5. Icon

Trong `academicMenu.ts`:

- `ImpactsIcon`: thêm tam giác cảnh báo thay cho dấu `!` nhỏ.
- `AutoScheduleIcon`: giữ ngôi sao nhưng phóng to, chỉ khác `ScheduleIcon`.
- `MyScheduleIcon`: đổi sang biểu tượng **người + đồng hồ** để không còn là
  biến thể của lịch phòng ban.

Các icon Admin/Owner giữ nguyên.

## 6. Kiểm chứng

1. `ConsoleMenu.test.tsx`: bổ sung test (a) 3 nhóm → `getAllByRole('group')`
   theo đúng thứ tự, (b) items không có `group` → không có `role="group"`,
   (c) `aria-current` vẫn chỉ đúng 1 mục. Các test cũ giữ nguyên.
2. `ownerMenu.test.ts`: assert `OWNER_MENU` có nhóm `Tổ chức` / `Cơ sở vật chất`
   như bảng §5.2.
3. Chạy `npm test`, `npm run lint`, `npm run build` (tsc + vite); kỳ vọng全套
   517 test hiện tại vẫn pass.
4. Tuỳ chọn: bật dev server, xem desktop 1280px + mobile 390px (Drawer) bằng
   Playwright; không login DB thật, không ghi dữ liệu.

## 7. Rủi ro & giảm thiểu

| Rủi ro | Giảm thiểu |
| --- | --- |
| Test/selector kỳ vọng `nav > ul > li > a` | Giữ liên kết là `a` và `aria-current`; chỉ bọc thêm `div[role=group]` + `ul` lồng nhau. Chạy full test suite. |
| Nhóm làm đổi thứ tự mục và landing redirect | Admin/Đào tạo chỉ gán `group`, không đổi thứ tự; riêng Owner đưa `Module` lên trước CSVC như đã ghi ở §5.2. `active*MenuKey` và landing không đọc thứ tự menu. |
| Nhãn nhóm bị đọc trùng hoặc gây nhiễu | `role=group` có `aria-label`; nhãn可视 `aria-hidden=true`. |
| Token CSS không tồn tại | Dùng biến đã có trong codebase kèm fallback; không thêm dependency. |
| Người dùng vẫn thấy active mờ | So sánh trực quan desktop/mobile trước khi bàn giao. |

## 8. Tiêu chí chấp nhận

- Sidebar desktop và Drawer mobile cùng hiển thị nhóm; active item có nền accent
  + vạch trái rõ, `aria-current="page"` đúng.
- Menu 1 nhóm (Cơ sở vật chất, fixture test) vẫn render phẳng, không tiêu đề thừa.
- Không có thay đổi route/permission/API/DB; diff chỉ nằm trong các file liệt kê ở §5.
- `npm test`, `npm run lint`, `npm run build` đều xanh.
- Chưa push git; chờ user yêu cầu rõ ràng.

## 9. File dự kiến thay đổi

- `frontend/src/features/admin/consoleMenu.ts`
- `frontend/src/features/owner/ownerMenu.ts`
- `frontend/src/features/owner/ownerMenu.test.ts`
- `frontend/src/features/sprint4/academicMenu.ts`
- `frontend/src/components/ConsoleMenu/ConsoleMenu.tsx`
- `frontend/src/components/ConsoleMenu/ConsoleMenu.css`
- `frontend/src/components/ConsoleMenu/ConsoleMenu.test.tsx`

Không đổi `ConsoleShell.tsx/.css`, `vite.config.ts`, `package.json`, backend hay scripts.

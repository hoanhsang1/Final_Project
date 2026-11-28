# Sidebar Menu Groups Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Nhóm các mục menu bên trái theo ngữ nghĩa và làm mục đang chọn dễ thấy, mà không đổi điều hướng hay quyền.

**Architecture:** `ConsoleMenuItem` nhận field `group?` tuỳ chọn; `ConsoleMenu` gom item theo lần xuất hiện đầu tiên, render `div[role=group]` + `ul` lồng nhau, và rơi về danh sách phẳng khi chỉ có 1 nhóm. Ba module menu gán nhóm riêng; phần còn lại của `ConsoleShell` (header, skip link, Drawer, logout) giữ nguyên.

**Tech Stack:** React 19, TypeScript 6, Vitest 5, Testing Library, CSS variables của `@astryxdesign/core` 0.7.16; chạy bằng npm trên Windows/PowerShell.

**Spec:** `docs/superpowers/specs/2026-11-28-sidebar-menu-groups-design.md`

## Global Constraints

- Chỉ sửa `frontend/src/**`; không đụng backend, DB, scripts runtime, `frontend/vite.config.ts`, `package.json`.
- Không đổi route, `active*MenuKey`, landing redirect, permission helper hay logic module status.
- Không thêm dependency; không thêm collapse/icon rail, command palette hay top navigation.
- Không tạo worktree; làm trên branch hiện tại (`feat/combine-fe-be-all-in-one-20261128`).
- Không push git. Commit local được phép theo từng task.
- Kỳ vọng全套 517 test hiện tại vẫn pass; `npm run lint` exit 0; `npm run build` thành công.
- `OWNER_MENU` được phép đổi thứ tự: `Module` đứng trước `Cơ sở vật chất` để nhóm không bị tách (đã ghi trong spec §5.2).

## Review Focus

- **Menu chỉ có 1 nhóm hoặc không có `group`** → không được render tiêu đề/`role=group` thừa; pinned ở Task 1 test “không tạo group cho danh sách phẳng / chỉ 1 nhóm”.
- **Lọc module status làm mất mục giữa dãy** → thứ tự nhóm còn lại vẫn theo first-seen, không đảo; pinned ở Task 2 test `consoleMenu` với 3 module `not_registered`.
- **`selectedKey = null` ở màn chi tiết** → không mục nào mang `aria-current`; pinned ở Task 1 test cũ “không đánh dấu mục nào”.
- **`onSelect` của Drawer mobile** → vẫn gọi đúng 1 lần sau khi bấm link nằm trong group; pinned ở Task 1 test “vẫn gọi onSelect”.
- **Quyền Academic khác nhau (student / teacher / owner)** → thứ tự link giữ nguyên, chỉ có nhóm tương ứng với quyền; pinned ở Task 2 test `getAcademicMenu`.

---

### Task 1: `ConsoleMenu` gom nhóm + active state

**Files:**
- Modify: `frontend/src/features/admin/consoleMenu.ts:83-104` (chỉ thêm field `group?` vào interface)
- Modify: `frontend/src/components/ConsoleMenu/ConsoleMenu.tsx`
- Modify: `frontend/src/components/ConsoleMenu/ConsoleMenu.css`
- Test: `frontend/src/components/ConsoleMenu/ConsoleMenu.test.tsx`

**Interfaces:**
- Consumes: `ConsoleMenuItem` từ `../../features/admin/consoleMenu` (chưa có giá trị `group` ở task này).
- Produces:
  - `export interface ConsoleMenuGroup { label: string; items: readonly ConsoleMenuItem[]; }`
  - `export function groupMenuItems(items: readonly ConsoleMenuItem[]): ConsoleMenuGroup[]` — trả nhóm theo thứ tự first-seen; trả `[]` khi số nhóm ≤ 1.
  - `ConsoleMenuItem.group?: string` — dùng ở Task 2.

- [ ] **Step 1: Viết test fail cho hành vi nhóm**

Trong `ConsoleMenu.test.tsx`, bổ sung import và fixture:

```ts
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import type { ConsoleMenuItem } from '../../features/admin/consoleMenu';
import ConsoleMenu, { groupMenuItems } from './ConsoleMenu';

const groupedItems: ConsoleMenuItem[] = [
  { key: 'trang-ca-nhan', label: 'Trang cá nhân', path: '/dao-tao/trang-ca-nhan', group: 'Cá nhân' },
  { key: 'ho-so', label: 'Hồ sơ', path: '/dao-tao/giao-vien/cua-toi', group: 'Cá nhân' },
  { key: 'giao-vien', label: 'Giáo viên', path: '/dao-tao/giao-vien', group: 'Quản lý' },
  { key: 'lich', label: 'Lịch', path: '/dao-tao/lich', group: 'Lịch' },
];
```

Thêm 4 test:

```ts
it('gom theo group theo thứ tự first-seen, giữ thứ tự link và aria-current', () => {
  expect(groupMenuItems(groupedItems).map((g) => g.label)).toEqual([
    'Cá nhân', 'Quản lý', 'Lịch',
  ]);

  render(
    <MemoryRouter>
      <ConsoleMenu items={groupedItems} menuAriaLabel="Menu Đào tạo" selectedKey="lich" />
    </MemoryRouter>,
  );

  expect(screen.getAllByRole('group').map((g) => g.getAttribute('aria-label'))).toEqual([
    'Cá nhân', 'Quản lý', 'Lịch',
  ]);
  expect(screen.getAllByRole('link').map((l) => l.textContent)).toEqual([
    'Trang cá nhân', 'Hồ sơ', 'Giáo viên', 'Lịch',
  ]);
  expect(screen.getByRole('link', { name: 'Lịch' })).toHaveAttribute('aria-current', 'page');
});

it('không tạo group cho danh sách phẳng', () => {
  renderMenu('phong-ban');
  expect(screen.queryByRole('group')).not.toBeInTheDocument();
});

it('không tạo group khi chỉ có 1 nhóm', () => {
  render(
    <MemoryRouter>
      <ConsoleMenu
        items={[{ key: 'only', label: 'Một mục', path: '/mot', group: 'Đơn' }]}
        menuAriaLabel="Menu một nhóm"
        selectedKey={null}
      />
    </MemoryRouter>,
  );

  expect(screen.queryByRole('group')).not.toBeInTheDocument();
  expect(screen.getByRole('link', { name: 'Một mục' })).toBeInTheDocument();
});

it('vẫn gọi onSelect khi bấm link trong group', async () => {
  const onSelect = vi.fn();
  const user = userEvent.setup();
  render(
    <MemoryRouter>
      <ConsoleMenu
        items={groupedItems}
        menuAriaLabel="Menu Đào tạo"
        selectedKey={null}
        onSelect={onSelect}
      />
    </MemoryRouter>,
  );

  await user.click(screen.getByRole('link', { name: 'Lịch' }));
  expect(onSelect).toHaveBeenCalledTimes(1);
});
```

Giữ nguyên 3 test cũ của file; không xoá/sửa assertion `aria-current` hiện có.

- [ ] **Step 2: Chạy test để xác nhận fail**

Run (từ `D:\Final_Project\frontend`):

```powershell
npm test -- src/components/ConsoleMenu/ConsoleMenu.test.tsx
```

Expected: FAIL — TypeScript/Vitest báo `group` không tồn tại trong `ConsoleMenuItem` và `groupMenuItems` chưa được export.

- [ ] **Step 3: Thêm field `group?` vào `ConsoleMenuItem`**

Trong `frontend/src/features/admin/consoleMenu.ts`, thêm vào interface ngay sau `icon?`:

```ts
/** Nhãn nhóm hiển thị trên menu; cùng nhóm → đứng cạnh nhau. */
group?: string;
```

Không đổi thứ tự field khác, không gán giá trị ở task này.

- [ ] **Step 4: Implement `groupMenuItems` và render theo nhóm trong `ConsoleMenu.tsx`**

Định nghĩa và export:

```ts
export interface ConsoleMenuGroup {
  label: string;
  items: readonly ConsoleMenuItem[];
}

export function groupMenuItems(items: readonly ConsoleMenuItem[]): ConsoleMenuGroup[]
```

Thuật toán: dùng `Map<string, ConsoleMenuItem[]>` theo thứ tự `items`; bỏ qua item không có `group`; nếu map có ≤ 1 key thì trả `[]`; ngược lại trả mảng `{ label, items }` theo thứ tự key đầu tiên.

Render: khi `groupMenuItems(items).length === 0`, giữ nguyên `<ul className="mems-console-menu__list">` như hiện tại. Khi có nhóm, mỗi nhóm là:

```tsx
<div key={group.label} role="group" aria-label={group.label}
     className="mems-console-menu__group">
  <p className="mems-console-menu__group-label" aria-hidden="true">{group.label}</p>
  <ul className="mems-console-menu__list">{/* các AppLink như cũ */}</ul>
</div>
```

Tách phần render 1 link thành hàm nội bộ `renderLink(item)` để cả hai nhánh dùng chung; truyền `selectedKey` và `onSelect` y hệt hiện tại (`color`, `weight`, `aria-current`, `hasUnderline={false}`).

- [ ] **Step 5: Cập nhật `ConsoleMenu.css`**

Giữ nguyên layout sidebar/header; chỉ thêm/đổi trong file menu:

- Thêm `.mems-console-menu__group { margin-block-start: var(--spacing-4); }` và `.mems-console-menu__group:first-child { margin-block-start: 0; }`.
- Thêm `.mems-console-menu__group-label`: `text-transform: uppercase`, `font-weight: var(--font-weight-semibold)`, `color: var(--color-text-secondary)`, `letter-spacing: 0.06em`, `padding-inline: var(--spacing-3)`, `margin-block: 0 var(--spacing-1)`, font chữ nhỏ hơn body (dùng token có sẵn kèm fallback).
- Ở `.mems-console-menu__link[aria-current='page']::before`, đổi `height: 18px` thành `height: calc(100% - 16px)` để vạch trái kéo dài gần hết item; giữ `width: 3px`, `left: 0`, `transform: translateY(-50%)`.
- Thêm `.mems-console-menu__link[aria-current='page']:hover { background: var(--color-accent-muted); }` để hover không lấn nền active.

Không đụng selector `.astryx-*`.

- [ ] **Step 6: Chạy test Task 1**

Run:

```powershell
npm test -- src/components/ConsoleMenu/ConsoleMenu.test.tsx
```

Expected: PASS (7 test: 3 cũ + 4 mới).

- [ ] **Step 7: Commit kèm design doc và plan doc**

```bash
git add docs/superpowers/specs/2026-11-28-sidebar-menu-groups-design.md docs/superpowers/plans/2026-11-28-sidebar-menu-groups.md frontend/src/features/admin/consoleMenu.ts frontend/src/components/ConsoleMenu/ConsoleMenu.tsx frontend/src/components/ConsoleMenu/ConsoleMenu.css frontend/src/components/ConsoleMenu/ConsoleMenu.test.tsx
git commit -m "feat(ui): group console menu and strengthen active state"
```

Không push.

---

### Task 2: Gán nhóm cho 3 menu + làm khác biệt icon lịch

**Files:**
- Modify: `frontend/src/features/admin/consoleMenu.ts` (thêm hằng nhóm + gán `group`)
- Modify: `frontend/src/features/owner/ownerMenu.ts` (thêm hằng nhóm + đổi thứ tự `OWNER_MENU`)
- Modify: `frontend/src/features/sprint4/academicMenu.ts` (gán `group` + đổi 3 icon)
- Modify: `frontend/src/features/owner/ownerMenu.test.ts`
- Create: `frontend/src/features/admin/consoleMenu.test.ts`
- Create: `frontend/src/features/sprint4/academicMenu.test.ts`

**Interfaces:**
- Consumes: `ConsoleMenuItem.group?: string` và `groupMenuItems` từ Task 1.
- Produces:
  - `CONSOLE_MENU_GROUPS`, `OWNER_MENU_GROUPS`, `ACADEMIC_MENU_GROUPS` — object `as const`, giá trị đúng bảng spec §5.2.
  - `OWNER_MENU` thứ tự mới: `phong-ban`, `chuc-vu`, `module`, `co-so-vat-chat`.

- [ ] **Step 1: Viết test fail cho dữ liệu nhóm**

Tạo `frontend/src/features/admin/consoleMenu.test.ts`:

```ts
import { describe, expect, it } from 'vitest';
import { consoleMenu } from './consoleMenu';

describe('CONSOLE_MENU groups', () => {
  it('gán đúng nhóm theo spec và giữ thứ tự mục', () => {
    expect(consoleMenu().map((item) => [item.key, item.group])).toEqual([
      ['tong-quan', 'Tổng quan'],
      ['to-chuc', 'Tổ chức'],
      ['to-chuc-tat-ca', 'Tổ chức'],
      ['module', 'Hệ thống'],
      ['tai-khoan', 'Hệ thống'],
      ['nhat-ky', 'Hệ thống'],
    ]);
  });

  it('lọc module không làm đổi thứ tự nhóm còn lại', () => {
    const items = consoleMenu({
      ORGANIZATION_MANAGEMENT: 'not_registered',
      MODULE_MANAGEMENT: 'not_registered',
      ACCOUNT_MANAGEMENT: 'not_registered',
    });

    expect(items.map((item) => item.key)).toEqual(['tong-quan', 'to-chuc', 'nhat-ky']);
    expect([...new Set(items.map((item) => item.group))]).toEqual([
      'Tổng quan', 'Tổ chức', 'Hệ thống',
    ]);
  });
});
```

Trong `ownerMenu.test.ts`, đổi kỳ vọng thứ tự keys/paths hiện tại thành thứ tự mới và thêm test:

```ts
it('gán nhóm Tổ chức / Cơ sở vật chất; FACILITY_MENU vẫn phẳng', () => {
  expect(OWNER_MENU.map((item) => [item.key, item.group])).toEqual([
    ['phong-ban', 'Tổ chức'],
    ['chuc-vu', 'Tổ chức'],
    ['module', 'Tổ chức'],
    ['co-so-vat-chat', 'Cơ sở vật chất'],
  ]);
  expect(FACILITY_MENU.every((item) => item.group === undefined)).toBe(true);
});
```

Cập nhật 2 assertion cũ trong test “có đúng 4 mục…” thành:

```ts
expect(OWNER_MENU.map((item) => item.key)).toEqual([
  'phong-ban', 'chuc-vu', 'module', 'co-so-vat-chat',
]);
expect(OWNER_MENU.map((item) => item.path)).toEqual([
  '/to-chuc', '/to-chuc/chuc-vu', '/to-chuc/module', '/co-so-vat-chat',
]);
```

Tạo `frontend/src/features/sprint4/academicMenu.test.ts`:

```ts
import { describe, expect, it } from 'vitest';
import { getAcademicMenu } from './academicMenu';

describe('getAcademicMenu groups', () => {
  it('OWNER có nhóm Quản lý rồi Lịch, thứ tự link giữ nguyên', () => {
    const menu = getAcademicMenu([], true, []);

    expect([...new Set(menu.map((item) => item.group))]).toEqual(['Quản lý', 'Lịch']);
    expect(menu.map((item) => item.key)).toEqual([
      'giao-vien', 'lop-hoc', 'hoc-sinh', 'lich', 'impacts',
      'tu-dong-xep-lich', 'lich-cua-toi',
    ]);
  });

  it('TEACHER có class.self_view + schedule.view/self_view → Cá nhân rồi Lịch', () => {
    const menu = getAcademicMenu(
      ['class.self_view', 'schedule.view', 'schedule.self_view'],
      false,
      ['TEACHER'],
    );

    expect([...new Set(menu.map((item) => item.group))]).toEqual(['Cá nhân', 'Lịch']);
    expect(menu.map((item) => item.key)).toEqual([
      'trang-ca-nhan', 'ho-so-cua-toi', 'lop-cua-toi', 'lich', 'impacts', 'lich-cua-toi',
    ]);
  });

  it('STUDENT có student.self_view nhưng không có lịch phòng ban → chỉ nhóm Cá nhân', () => {
    const menu = getAcademicMenu(['student.self_view'], false, ['STUDENT']);

    expect([...new Set(menu.map((item) => item.group))]).toEqual(['Cá nhân']);
    expect(menu.map((item) => item.key)).toEqual([
      'trang-ca-nhan', 'ho-so-cua-toi', 'lop-cua-toi',
    ]);
  });
});
```

- [ ] **Step 2: Chạy test để xác nhận fail**

Run:

```powershell
npm test -- src/features/admin/consoleMenu.test.ts src/features/owner/ownerMenu.test.ts src/features/sprint4/academicMenu.test.ts
```

Expected: FAIL — `group` chưa được gán, `OWNER_MENU` thứ tự cũ, `consoleMenu.test.ts` / `academicMenu.test.ts` chưa tồn tại hoặc assertion không khớp.

- [ ] **Step 3: Gán nhóm trong 3 module menu**

Dùng hằng object `as const` khai báo ngay trước mảng menu trong mỗi file:

- `consoleMenu.ts`: `CONSOLE_MENU_GROUPS = { overview: 'Tổng quan', org: 'Tổ chức', system: 'Hệ thống' }`.
- `ownerMenu.ts`: `OWNER_MENU_GROUPS = { org: 'Tổ chức', facility: 'Cơ sở vật chất' }`.
- `academicMenu.ts`: `ACADEMIC_MENU_GROUPS = { self: 'Cá nhân', manage: 'Quản lý', schedule: 'Lịch' }`.

Gán `group` theo đúng bảng spec §5.2. Với `OWNER_MENU`, sắp xếp lại thành `phong-ban`, `chuc-vu`, `module`, `co-so-vat-chat`; giữ nguyên `exact`, `path`, `icon`. `FACILITY_MENU` không thêm `group`.

Không đụng `filterMenuByModuleStatus`, `activeMenuKey`, `activeOwnerMenuKey`, `activeFacilityMenuKey`, `activeAcademicMenuKey`.

- [ ] **Step 4: Đổi 3 icon lịch trong `academicMenu.ts`**

- `ImpactsIcon`: thay dấu `!` nhỏ bằng tam giác cảnh báo có `!` ở giữa.
- `AutoScheduleIcon`: giữ ngôi sao nhưng tăng kích thước/path để khác rõ `ScheduleIcon`.
- `MyScheduleIcon`: giữ nguyên tên hàm và cách dùng, chỉ đổi nội dung SVG sang biểu tượng **người + đồng hồ**.

Không đổi `key`, `label`, `path` hay điều kiện quyền của 4 mục lịch.

- [ ] **Step 5: Chạy lại test Task 2**

Run:

```powershell
npm test -- src/features/admin/consoleMenu.test.ts src/features/owner/ownerMenu.test.ts src/features/sprint4/academicMenu.test.ts
```

Expected: PASS.

- [ ] **Step 6: Kiểm chứng toàn bộ frontend**

Run lần lượt từ `D:\Final_Project\frontend`:

```powershell
npm test
npm run lint
npm run build
```

Expected: `npm test` pass全套 (kể cả 517 test cũ + test mới), `npm run lint` exit 0, `npm run build` in `built in ...` và không lỗi TypeScript.

- [ ] **Step 7: Commit**

```bash
git add frontend/src/features/admin/consoleMenu.ts frontend/src/features/admin/consoleMenu.test.ts frontend/src/features/owner/ownerMenu.ts frontend/src/features/owner/ownerMenu.test.ts frontend/src/features/sprint4/academicMenu.ts frontend/src/features/sprint4/academicMenu.test.ts
git commit -m "feat(ui): assign sidebar menu groups and refresh schedule icons"
```

Không push. Sau commit, báo kết quả full suite/lint/build cho user; giữ nguyên trạng thái không chạy BE/DB.

import type { ConsoleMenuItem } from '../../features/admin/consoleMenu';
import { AppLink } from '../AppLink/AppLink';
import './ConsoleMenu.css';

interface ConsoleMenuProps {
  /** Mục menu do từng console khai báo (`CONSOLE_MENU`, `OWNER_MENU`, …). */
  items: readonly ConsoleMenuItem[];
  /** `aria-label` của `nav` — mỗi khu vực có tên menu riêng. */
  menuAriaLabel: string;
  /** Khóa mục đang được chọn — `null` khi không khớp mục nào (màn chi tiết). */
  selectedKey: string | null;
  /** Gọi khi bấm 1 mục — dùng để đóng Drawer ở màn hình nhỏ. */
  onSelect?: () => void;
}

/** Một nhóm liên kết trong menu, theo thứ tự xuất hiện đầu tiên. */
export interface ConsoleMenuGroup {
  label: string;
  items: readonly ConsoleMenuItem[];
}

/**
 * Gom item theo `group`, giữ thứ tự first-seen.
 *
 * Trả `[]` khi không có nhóm, chỉ có 1 nhóm, hoặc có bất kỳ item nào không
 * khai báo `group` — `ConsoleMenu` khi đó render toàn bộ `items` dạng phẳng,
 * không mục nào bị rớt.
 */
export function groupMenuItems(items: readonly ConsoleMenuItem[]): ConsoleMenuGroup[] {
  if (items.some((item) => !item.group)) return [];

  const groups = new Map<string, ConsoleMenuItem[]>();
  for (const item of items) {
    if (!item.group) continue;
    const bucket = groups.get(item.group);
    if (bucket) {
      bucket.push(item);
    } else {
      groups.set(item.group, [item]);
    }
  }
  if (groups.size <= 1) return [];
  return Array.from(groups, ([label, groupItems]) => ({ label, items: groupItems }));
}

/**
 * Menu điều hướng của khung console.
 *
 * Dùng CHUNG cho cả cột bên (>=1024px) và `Drawer` (<1024px) để hai chỗ không
 * bao giờ lệch nhau — cả hai đều nhận cùng một mảng `items`.
 *
 * Mỗi mục vẫn là liên kết thật (`a`) với `aria-current="page"`. Khi có từ 2
 * nhóm trở lên, liên kết được bọc trong `div[role=group]` có nhãn, còn nhãn
 * hiển thị thì `aria-hidden` để không bị đọc trùng.
 *
 * Màu/kích thước lấy từ CSS variable của theme — xem `ConsoleMenu.css`.
 */
export default function ConsoleMenu({
  items,
  menuAriaLabel,
  selectedKey,
  onSelect,
}: ConsoleMenuProps) {
  const grouped = groupMenuItems(items);

  const renderLink = (item: ConsoleMenuItem) => {
    const isSelected = selectedKey === item.key;
    return (
      <li key={item.key}>
        <AppLink
          to={item.path}
          className="mems-console-menu__link"
          hasUnderline={false}
          // Màu/độ đậm do Link tự đặt; CSS lo nền, nhấn và khoảng cách.
          color={isSelected ? 'accent' : 'primary'}
          weight={isSelected ? 'semibold' : 'medium'}
          aria-current={isSelected ? 'page' : undefined}
          onClick={onSelect}
        >
          {item.icon ? (
            <span className="mems-console-menu__icon" aria-hidden="true">
              {item.icon}
            </span>
          ) : null}
          <span className="mems-console-menu__label">{item.label}</span>
        </AppLink>
      </li>
    );
  };

  return (
    <nav aria-label={menuAriaLabel} className="mems-console-menu">
      {grouped.length === 0 ? (
        <ul className="mems-console-menu__list">{items.map(renderLink)}</ul>
      ) : (
        grouped.map((group) => (
          <div
            key={group.label}
            role="group"
            aria-label={group.label}
            className="mems-console-menu__group"
          >
            <p className="mems-console-menu__group-label" aria-hidden="true">
              {group.label}
            </p>
            <ul className="mems-console-menu__list">{group.items.map(renderLink)}</ul>
          </div>
        ))
      )}
    </nav>
  );
}

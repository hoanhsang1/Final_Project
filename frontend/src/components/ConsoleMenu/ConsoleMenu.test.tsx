import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import type { ConsoleMenuItem } from '../../features/admin/consoleMenu';
import ConsoleMenu, { groupMenuItems } from './ConsoleMenu';

const items: ConsoleMenuItem[] = [
  { key: 'phong-ban', label: 'Phòng ban', path: '/to-chuc', exact: true },
  { key: 'chuc-vu', label: 'Chức vụ', path: '/to-chuc/chuc-vu', exact: true },
];

const groupedItems: ConsoleMenuItem[] = [
  { key: 'trang-ca-nhan', label: 'Trang cá nhân', path: '/dao-tao/trang-ca-nhan', group: 'Cá nhân' },
  { key: 'ho-so', label: 'Hồ sơ', path: '/dao-tao/giao-vien/cua-toi', group: 'Cá nhân' },
  { key: 'giao-vien', label: 'Giáo viên', path: '/dao-tao/giao-vien', group: 'Quản lý' },
  { key: 'lich', label: 'Lịch', path: '/dao-tao/lich', group: 'Lịch' },
];

function renderMenu(selectedKey: string | null) {
  return render(
    <MemoryRouter>
      <ConsoleMenu items={items} menuAriaLabel="Menu test" selectedKey={selectedKey} />
    </MemoryRouter>,
  );
}

describe('ConsoleMenu', () => {
  it('render nav có aria-label, mỗi mục là một liên kết thật', () => {
    renderMenu('phong-ban');

    expect(screen.getByRole('navigation', { name: 'Menu test' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Phòng ban' })).toHaveAttribute('href', '/to-chuc');
    expect(screen.getByRole('link', { name: 'Chức vụ' })).toHaveAttribute(
      'href',
      '/to-chuc/chuc-vu',
    );
  });

  it('chỉ đánh dấu aria-current="page" cho mục đang chọn', () => {
    renderMenu('phong-ban');

    expect(screen.getByRole('link', { name: 'Phòng ban' })).toHaveAttribute('aria-current', 'page');
    expect(screen.getByRole('link', { name: 'Chức vụ' })).not.toHaveAttribute('aria-current');
  });

  it('không đánh dấu mục nào khi selectedKey = null (màn chi tiết)', () => {
    renderMenu(null);

    expect(screen.getByRole('link', { name: 'Phòng ban' })).not.toHaveAttribute('aria-current');
    expect(screen.getByRole('link', { name: 'Chức vụ' })).not.toHaveAttribute('aria-current');
  });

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

  it('item không có group trong menu đã có nhóm vẫn render (rơi về phẳng)', () => {
    const mixedItems: ConsoleMenuItem[] = [
      { key: 'a', label: 'Có group A', path: '/a', group: 'Nhóm A' },
      { key: 'b', label: 'Không group', path: '/b' },
      { key: 'c', label: 'Có group C', path: '/c', group: 'Nhóm B' },
    ];

    render(
      <MemoryRouter>
        <ConsoleMenu items={mixedItems} menuAriaLabel="Menu hỗn hợp" selectedKey={null} />
      </MemoryRouter>,
    );

    expect(screen.queryByRole('group')).not.toBeInTheDocument();
    expect(screen.getAllByRole('link').map((l) => l.textContent)).toEqual([
      'Có group A', 'Không group', 'Có group C',
    ]);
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
});

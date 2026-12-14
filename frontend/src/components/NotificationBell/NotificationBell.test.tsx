import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import NotificationBell from './NotificationBell';

const fetchNotificationsMock = vi.fn();
const markNotificationReadMock = vi.fn();
const markAllNotificationsReadMock = vi.fn();

vi.mock('../../features/notifications/notificationApi', () => ({
  fetchNotifications: () => fetchNotificationsMock(),
  markNotificationRead: (...args: unknown[]) => markNotificationReadMock(...args),
  markAllNotificationsRead: () => markAllNotificationsReadMock(),
  notificationErrorMessage: (e: unknown) => (e instanceof Error ? e.message : 'Lỗi'),
}));

vi.mock('../../stores/authStore', () => ({
  // `backendRoles: []` — tài khoản có tổ chức, nên chuông vẫn gọi API.
  useAuthStore: (selector: (s: { isAuthenticated: boolean; backendRoles: string[] }) => unknown) =>
    selector({ isAuthenticated: true, backendRoles: [] }),
}));

function renderBell() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return render(
    <QueryClientProvider client={client}>
      <NotificationBell />
    </QueryClientProvider>,
  );
}

const ITEMS = [
  {
    id: 'n1',
    type: 'ORG_APPROVED',
    title: 'Tổ chức đã được duyệt',
    body: 'Org A',
    entityType: 'ORGANIZATION',
    entityId: 'org-1',
    readAt: null,
    createdAt: '2026-11-28T08:00:00Z',
  },
  {
    id: 'n2',
    type: 'PASSWORD_RESET',
    title: 'Mật khẩu đã được đặt lại',
    body: null,
    entityType: 'ACCOUNT',
    entityId: 'u1',
    readAt: '2026-11-28T09:00:00Z',
    createdAt: '2026-11-28T07:00:00Z',
  },
];

beforeEach(() => {
  fetchNotificationsMock.mockReset();
  markNotificationReadMock.mockReset();
  markAllNotificationsReadMock.mockReset();
  fetchNotificationsMock.mockResolvedValue(ITEMS);
  markNotificationReadMock.mockResolvedValue(undefined);
  markAllNotificationsReadMock.mockResolvedValue({ updated: 1 });
});

describe('NotificationBell', () => {
  it('hiện số chưa đọc và mở danh sách khi bấm chuông', async () => {
    const user = userEvent.setup();
    renderBell();

    expect(await screen.findByText('1')).toBeInTheDocument();
    const button = screen.getByRole('button', { name: /Thông báo/i });
    expect(button).toHaveAttribute('aria-expanded', 'false');

    await user.click(button);

    expect(button).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByText('Tổ chức đã được duyệt')).toBeInTheDocument();
    expect(screen.getByText('Mật khẩu đã được đặt lại')).toBeInTheDocument();
  });

  it('đánh dấu đã đọc một thông báo', async () => {
    const user = userEvent.setup();
    renderBell();

    await user.click(await screen.findByRole('button', { name: /Thông báo/i }));
    await user.click(screen.getByRole('button', { name: 'Đánh dấu đã đọc Tổ chức đã được duyệt' }));

    await waitFor(() => expect(markNotificationReadMock).toHaveBeenCalledWith('n1'));
  });

  it('đánh dấu đọc tất cả', async () => {
    const user = userEvent.setup();
    renderBell();

    await user.click(await screen.findByRole('button', { name: /Thông báo/i }));
    await user.click(screen.getByRole('button', { name: 'Đánh dấu tất cả đã đọc' }));

    await waitFor(() => expect(markAllNotificationsReadMock).toHaveBeenCalledTimes(1));
  });
});


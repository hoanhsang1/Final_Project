import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MSG_SCHEDULE_CONFIG } from '../../features/schedule/scheduleConfigMessages';
import { useAuthStore } from '../../stores/authStore';
import ScheduleConfigPage from './ScheduleConfigPage';

const notifySpies = vi.hoisted(() => ({ success: vi.fn(), error: vi.fn() }));

vi.mock('../../hooks/useNotify', () => ({
  useNotify: () => ({ success: notifySpies.success, error: notifySpies.error }),
}));

vi.mock('../../features/schedule/scheduleConfigApi', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../features/schedule/scheduleConfigApi')>();
  return { ...actual, fetchTimeSlots: vi.fn(), replaceTimeSlots: vi.fn() };
});

const { fetchTimeSlots, replaceTimeSlots } = await import(
  '../../features/schedule/scheduleConfigApi'
);
const mockFetch = vi.mocked(fetchTimeSlots);
const mockReplace = vi.mocked(replaceTimeSlots);

function renderPage(permissions: string[] = ['schedule.config']) {
  useAuthStore.setState({
    userId: 'u1',
    username: 'giao.vu',
    isAuthenticated: true,
    role: null,
    backendRoles: [],
    permissions,
    mustChangePassword: false,
    passwordChangeRequiredByApi: false,
  });
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={['/dao-tao/cau-hinh-lich']}>
        <ScheduleConfigPage />
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

const SLOTS = {
  slots: [
    {
      id: 't1',
      periodNo: 1,
      name: 'Tiết 1',
      startTime: '07:30',
      endTime: '08:15',
      joinsNext: false,
      isActive: true,
    },
  ],
};

beforeEach(() => {
  vi.clearAllMocks();
  mockFetch.mockResolvedValue(SLOTS);
  mockReplace.mockResolvedValue(SLOTS);
});

afterEach(() => {
  useAuthStore.setState({
    userId: null,
    username: null,
    isAuthenticated: false,
    role: null,
    backendRoles: [],
    permissions: [],
    mustChangePassword: false,
    passwordChangeRequiredByApi: false,
  });
});

describe('ScheduleConfigPage', () => {
  it('hiển thị lưới tiết hiện có', async () => {
    renderPage();

    expect(await screen.findByDisplayValue('07:30')).toBeInTheDocument();
    expect(screen.getByDisplayValue('08:15')).toBeInTheDocument();
    expect(screen.getByDisplayValue('Tiết 1')).toBeInTheDocument();
  });

  it('thiếu schedule.config thì hiện trạng thái không có quyền và không gọi API (BE đòi quyền này cho cả GET)', async () => {
    renderPage(['schedule.view']);

    expect(await screen.findByText(MSG_SCHEDULE_CONFIG.NO_PERMISSION)).toBeInTheDocument();
    expect(screen.queryByDisplayValue('07:30')).toBeNull();
    expect(screen.queryByRole('button', { name: MSG_SCHEDULE_CONFIG.SAVE })).toBeNull();
    expect(mockFetch).not.toHaveBeenCalled();
  });

  it('giờ sai định dạng thì chặn lưu và không gọi API', async () => {
    renderPage();
    const start = await screen.findByDisplayValue('07:30');

    await userEvent.clear(start);
    await userEvent.type(start, '7h30');
    await userEvent.click(screen.getByRole('button', { name: MSG_SCHEDULE_CONFIG.SAVE }));

    expect(await screen.findByText(MSG_SCHEDULE_CONFIG.INVALID_TIME)).toBeInTheDocument();
    expect(mockReplace).not.toHaveBeenCalled();
  });

  it('lưu gửi toàn bộ lưới tiết dạng HH:mm', async () => {
    renderPage();
    const name = await screen.findByDisplayValue('Tiết 1');

    await userEvent.clear(name);
    await userEvent.type(name, 'Tiết đầu');
    await userEvent.click(screen.getByRole('button', { name: MSG_SCHEDULE_CONFIG.SAVE }));

    await waitFor(() => expect(mockReplace).toHaveBeenCalledTimes(1));
    expect(mockReplace.mock.calls[0][0]).toEqual({
      slots: [
        {
          periodNo: 1,
          name: 'Tiết đầu',
          startTime: '07:30',
          endTime: '08:15',
          joinsNext: false,
          isActive: true,
        },
      ],
    });
    expect(notifySpies.success).toHaveBeenCalledWith(MSG_SCHEDULE_CONFIG.SAVED);
  });
});

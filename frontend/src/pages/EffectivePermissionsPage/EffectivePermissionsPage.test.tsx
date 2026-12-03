import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MSG_EFFECTIVE_PERMISSIONS as MSG } from '../../features/auth/effectivePermissionsApi';
import { useAuthStore } from '../../stores/authStore';
import EffectivePermissionsPage from './EffectivePermissionsPage';

vi.mock('../../features/auth/effectivePermissionsApi', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../features/auth/effectivePermissionsApi')>();
  return { ...actual, fetchEffectivePermissions: vi.fn() };
});

const { fetchEffectivePermissions } = await import(
  '../../features/auth/effectivePermissionsApi'
);
const mockFetch = vi.mocked(fetchEffectivePermissions);

function renderPage() {
  useAuthStore.setState({
    userId: 'u1',
    username: 'giao.vu',
    isAuthenticated: true,
    role: null,
    backendRoles: [],
    permissions: ['schedule.view'],
    mustChangePassword: false,
    passwordChangeRequiredByApi: false,
  });
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={['/dao-tao/quyen-cua-toi']}>
        <EffectivePermissionsPage />
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

beforeEach(() => {
  vi.clearAllMocks();
  mockFetch.mockResolvedValue({
    userId: 'u1',
    orgId: 'org1',
    departmentId: 'd1',
    permissions: ['schedule.create', 'schedule.view', 'employee.view'],
    permissionScopes: {
      'schedule.create': ['DEPARTMENT'],
      'schedule.view': ['DEPARTMENT'],
      'employee.view': ['ORGANIZATION'],
    },
    delegatedPermissions: ['schedule.create'],
  });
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

describe('EffectivePermissionsPage', () => {
  it('hiển thị quyền hiệu lực, phạm vi và dấu uỷ quyền', async () => {
    renderPage();

    // Người dùng đọc TÊN CÔNG VIỆC; mã quyền chỉ là dòng phụ bên dưới.
    expect((await screen.findAllByText('Tạo buổi học')).length).toBeGreaterThan(0);
    expect(screen.getAllByText('Xem danh sách nhân viên').length).toBeGreaterThan(0);
    // `employee.view` là quyền toàn tổ chức, `schedule.*` là theo phòng ban.
    expect(screen.getAllByText(MSG.SCOPE_ORGANIZATION).length).toBeGreaterThan(0);
    expect(screen.getAllByText(MSG.SCOPE_DEPARTMENT).length).toBeGreaterThan(0);
    expect(screen.getAllByText(MSG.DELEGATED_ON).length).toBeGreaterThan(0);
    // Không in UUID phòng ban ra giao diện.
    expect(screen.queryByText('d1')).toBeNull();
    expect(screen.getAllByText(MSG.DEPARTMENT_SELF).length).toBeGreaterThan(0);
  });

  it('lọc theo tên công việc, không khớp thì báo rỗng', async () => {
    renderPage();
    await screen.findAllByText('Tạo buổi học');

    const search = screen.getByRole('textbox', { name: MSG.SEARCH_LABEL });
    await userEvent.type(search, 'nhân viên');

    await waitFor(() => expect(screen.queryAllByText('Tạo buổi học')).toHaveLength(0));
    expect(screen.getAllByText('Xem danh sách nhân viên').length).toBeGreaterThan(0);

    await userEvent.clear(search);
    await userEvent.type(search, 'khong-ton-tai');
    // `Table` của Astryx dựng thêm bản đo kích thước cho trạng thái rỗng.
    expect((await screen.findAllByText(MSG.NO_RESULT)).length).toBeGreaterThan(0);
  });

  it('lỗi tải hiện Banner + nút thử lại gọi lại API', async () => {
    mockFetch.mockRejectedValueOnce({ response: { status: 500 } });
    renderPage();

    expect(await screen.findByText(MSG.LOAD_ERROR)).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: MSG.RETRY }));

    await waitFor(() => expect(mockFetch).toHaveBeenCalledTimes(2));
  });

  it('không có quyền nào thì hiện trạng thái rỗng, không hiện bảng', async () => {
    mockFetch.mockResolvedValueOnce({
      userId: 'u1',
      orgId: 'org1',
      departmentId: null,
      permissions: [],
      permissionScopes: {},
      delegatedPermissions: [],
    });
    renderPage();

    expect(await screen.findByText(MSG.EMPTY)).toBeInTheDocument();
    expect(screen.queryByRole('table')).toBeNull();
  });
});

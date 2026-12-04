import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MSG_CLASS } from '../../features/sprint4/sprint4Messages';
import type { ClassDetail } from '../../features/sprint4/types';
import { useAuthStore } from '../../stores/authStore';
import ClassDetailPage from './ClassDetailPage';

// Astryx `useToast` cần provider; mock ở mức hook để trang render được trong test.
const notifySpies = vi.hoisted(() => ({ success: vi.fn(), error: vi.fn() }));

vi.mock('../../hooks/useNotify', () => ({
  useNotify: () => ({ success: notifySpies.success, error: notifySpies.error }),
}));

vi.mock('../../features/sprint4/sprint4Api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../features/sprint4/sprint4Api')>();
  return {
    ...actual,
    fetchClassDetail: vi.fn(),
    fetchStatusLogs: vi.fn(),
    fetchCloseEvents: vi.fn(),
    fetchClassStudents: vi.fn(),
    fetchStudents: vi.fn(),
    addStudentToClass: vi.fn(),
    removeStudentFromClass: vi.fn(),
  };
});

const {
  addStudentToClass,
  fetchClassDetail,
  fetchClassStudents,
  fetchCloseEvents,
  fetchStatusLogs,
  fetchStudents,
  removeStudentFromClass,
} = await import('../../features/sprint4/sprint4Api');

const CLASS_1: ClassDetail = {
  id: 'c1',
  classCode: 'LOP-01',
  name: 'Toán 10A1',
  academicYear: '2025-2026',
  startDate: '2025-09-05',
  endDate: '2026-05-30',
  status: 'DANG_DIEN_RA',
  closeState: 'NONE',
  version: 1,
};

function renderPage(backendRoles: string[], permissions: string[]) {
  useAuthStore.setState({
    userId: 'u1',
    username: 'giao.vu',
    isAuthenticated: true,
    role: null,
    backendRoles,
    permissions,
    mustChangePassword: false,
    passwordChangeRequiredByApi: false,
  });
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={['/dao-tao/lop-hoc/c1']}>
        <Routes>
          <Route path="/dao-tao/lop-hoc/:id" element={<ClassDetailPage />} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

beforeEach(() => {
  vi.mocked(fetchClassDetail).mockReset().mockResolvedValue(CLASS_1);
  vi.mocked(fetchStatusLogs).mockReset().mockResolvedValue([]);
  vi.mocked(fetchCloseEvents).mockReset().mockResolvedValue([]);
  vi.mocked(fetchClassStudents).mockReset().mockResolvedValue([]);
  vi.mocked(fetchStudents).mockReset().mockResolvedValue({
    items: [],
    total: 0,
    page: 1,
    size: 100,
    pages: 1,
  });
  vi.mocked(addStudentToClass).mockReset().mockResolvedValue(undefined);
  vi.mocked(removeStudentFromClass).mockReset().mockResolvedValue(undefined);
  notifySpies.success.mockReset();
  notifySpies.error.mockReset();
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

describe('ClassDetailPage — nút "Gán giáo viên" theo dạng mã quyền', () => {
  it('token dotted: STAFF có class.view + class.assign_teacher thì thấy nút', async () => {
    renderPage(['STAFF'], ['class.view', 'class.assign_teacher']);

    expect(await screen.findByRole('button', { name: MSG_CLASS.ASSIGN })).toBeInTheDocument();
  });

  it('token legacy UPPERCASE: STAFF có CLASS_VIEW + CLASS_ASSIGN_TEACHER thì thấy nút', async () => {
    renderPage(['STAFF'], ['CLASS_VIEW', 'CLASS_ASSIGN_TEACHER']);

    expect(await screen.findByRole('button', { name: MSG_CLASS.ASSIGN })).toBeInTheDocument();
  });

  it('thiếu quyền gán: STAFF chỉ có class.view thì không thấy nút', async () => {
    renderPage(['STAFF'], ['class.view']);

    await screen.findByText(CLASS_1.name!);
    expect(screen.queryByRole('button', { name: MSG_CLASS.ASSIGN })).not.toBeInTheDocument();
  });
});

const HS_01 = {
  id: 's1',
  studentCode: 'HS001',
  fullName: 'Nguyễn Văn An',
  dateOfBirth: null,
  email: null,
  phone: null,
  status: 'active' as const,
  classId: 'c1',
  classCode: 'LOP-01',
  className: '10A1',
  accountUsername: null,
  accountCreatedAt: null,
  createdAt: '2026-01-01T00:00:00Z',
  updatedAt: '2026-01-01T00:00:00Z',
};

const HS_02 = { ...HS_01, id: 's2', studentCode: 'HS002', fullName: 'Trần Thị Bình', classId: null };

describe('ClassDetailPage — học sinh trong lớp (D3)', () => {
  it('tab Thông tin hiện danh sách học sinh từ class_student', async () => {
    vi.mocked(fetchClassStudents).mockResolvedValue([HS_01]);

    renderPage(['OWNER'], []);

    expect(await screen.findByRole('columnheader', { name: 'Mã học sinh' })).toBeInTheDocument();
    const table = within(screen.getByRole('table'));
    expect(table.getByText('HS001')).toBeInTheDocument();
    expect(fetchClassStudents).toHaveBeenCalledWith('c1');
  });

  it('OWNER bấm Gỡ thì xác nhận rồi gọi removeStudentFromClass và làm mới cache', async () => {
    vi.mocked(fetchClassStudents).mockResolvedValue([HS_01]);

    renderPage(['OWNER'], []);

    await screen.findByText('HS001');
    await userEvent.click(screen.getByRole('button', { name: 'Gỡ Nguyễn Văn An khỏi lớp' }));
    // Gỡ học sinh phải qua hộp xác nhận.
    await userEvent.click(await screen.findByRole('button', { name: 'Gỡ khỏi lớp' }));

    await waitFor(() => expect(removeStudentFromClass).toHaveBeenCalledWith('c1', 's1'));
    expect(notifySpies.success).toHaveBeenCalledWith('Đã gỡ học sinh khỏi lớp.');
  });

  it('OWNER thêm học sinh thì gọi addStudentToClass với classId của trang', async () => {
    vi.mocked(fetchStudents).mockResolvedValue({
      items: [HS_02],
      total: 1,
      page: 1,
      size: 100,
      pages: 1,
    });

    renderPage(['OWNER'], []);

    await screen.findByText(CLASS_1.name!);
    await userEvent.click(screen.getByRole('button', { name: 'Thêm học sinh vào lớp' }));

    await userEvent.click(screen.getByRole('combobox', { name: 'Học sinh' }));
    await userEvent.click(await screen.findByRole('option', { name: 'HS002 — Trần Thị Bình' }));
    await userEvent.click(screen.getByRole('button', { name: 'Ghi danh' }));

    await waitFor(() => expect(addStudentToClass).toHaveBeenCalledWith('c1', 's2'));
    expect(notifySpies.success).toHaveBeenCalledWith('Đã ghi danh vào lớp.');
  });

  it('chỉ có class.view thì không thấy nút thêm/xoá học sinh', async () => {
    vi.mocked(fetchClassStudents).mockResolvedValue([HS_01]);

    renderPage(['STAFF'], ['class.view']);

    await screen.findByText('HS001');
    expect(screen.queryByRole('button', { name: 'Thêm học sinh vào lớp' })).not.toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Gỡ Nguyễn Văn An khỏi lớp' }),
    ).not.toBeInTheDocument();
  });
});

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Subject } from '../../features/academic/types';
import { useAuthStore } from '../../stores/authStore';
import SubjectsPage from './SubjectsPage';

const notifySpies = vi.hoisted(() => ({ success: vi.fn(), error: vi.fn() }));

vi.mock('../../hooks/useNotify', () => ({
  useNotify: () => ({ success: notifySpies.success, error: notifySpies.error }),
}));

vi.mock('../../features/academic/academicCatalogApi', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../features/academic/academicCatalogApi')>();
  return {
    ...actual,
    fetchSubjects: vi.fn(),
    checkSubjectCode: vi.fn(),
    createSubject: vi.fn(),
    updateSubject: vi.fn(),
    setSubjectActive: vi.fn(),
  };
});

const {
  checkSubjectCode,
  createSubject,
  fetchSubjects,
  setSubjectActive,
  updateSubject,
} = await import('../../features/academic/academicCatalogApi');

const SUBJECT: Subject = {
  id: 's1',
  code: 'TOAN',
  name: 'Toán',
  description: null,
  active: true,
  createdAt: '2026-11-28T00:00:00Z',
  updatedAt: '2026-11-28T00:00:00Z',
  categoryId: null,
  categoryName: null,
  roomRequirement: 'ANY',
};

function renderPage(permissions: string[] = ['subject.view', 'subject.manage']) {
  useAuthStore.setState({
    userId: 'u1',
    username: 'giao.vu',
    isAuthenticated: true,
    role: null,
    backendRoles: [],
    permissions,
    mustChangePassword: false,
  });
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter>
        <SubjectsPage />
      </MemoryRouter>
    </QueryClientProvider>,
  );
  return { queryClient };
}

beforeEach(() => {
  vi.mocked(fetchSubjects).mockReset();
  vi.mocked(checkSubjectCode).mockReset();
  vi.mocked(createSubject).mockReset();
  vi.mocked(updateSubject).mockReset();
  vi.mocked(setSubjectActive).mockReset();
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
  });
});

describe('SubjectsPage — danh sách', () => {
  it('loading: hiện trạng thái đang tải', () => {
    vi.mocked(fetchSubjects).mockReturnValue(new Promise(() => {}));

    renderPage();

    expect(screen.getByText('Đang tải…')).toBeInTheDocument();
  });

  it('success: hiện mã/tên môn và nhãn trạng thái', async () => {
    vi.mocked(fetchSubjects).mockResolvedValue([
      SUBJECT,
      { ...SUBJECT, id: 's2', code: 'LY', name: 'Lý', active: false },
    ]);

    renderPage();

    const row = await screen.findByRole('row', { name: /TOAN/ });
    expect(within(row).getByText('Toán')).toBeInTheDocument();
    expect(within(row).getByText('Đang dùng')).toBeInTheDocument();
    expect(screen.getAllByText('Vô hiệu hoá')[0].closest('tr')).toBeInTheDocument();
    expect(fetchSubjects).toHaveBeenCalledWith({ q: undefined, includeInactive: true });
  });

  it('empty: chưa có môn học thì nêu việc cần làm', async () => {
    vi.mocked(fetchSubjects).mockResolvedValue([]);

    renderPage();

    expect(await screen.findByText('Chưa có môn học nào.')).toBeInTheDocument();
  });

  it('error: hiện cảnh báo và nút thử lại', async () => {
    vi.mocked(fetchSubjects).mockRejectedValueOnce(new Error('network'));
    vi.mocked(fetchSubjects).mockResolvedValueOnce([SUBJECT]);

    renderPage();

    expect(await screen.findByText('Không tải được dữ liệu. Vui lòng thử lại.')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Thử lại' }));
    expect(await screen.findByRole('row', { name: /TOAN/ })).toBeInTheDocument();
  });

  it('forbidden: không có quyền thì không gọi API', async () => {
    renderPage([]);

    expect(
      await screen.findByText('Bạn không có quyền truy cập khu vực này.'),
    ).toBeInTheDocument();
    expect(fetchSubjects).not.toHaveBeenCalled();
  });
});

describe('SubjectsPage — thao tác', () => {
  it('tạo môn: trùng mã thì báo lỗi, không gọi create', async () => {
    vi.mocked(fetchSubjects).mockResolvedValue([SUBJECT]);
    vi.mocked(checkSubjectCode).mockResolvedValue({
      code: 'TOAN',
      available: false,
      existingId: 's1',
    });

    renderPage();
    await screen.findByRole('row', { name: /TOAN/ });
    await userEvent.click(screen.getByRole('button', { name: 'Thêm môn học' }));
    await userEvent.type(screen.getByLabelText('Mã môn học'), 'TOAN');
    await userEvent.type(screen.getByLabelText('Tên môn học'), 'Toán');
    await userEvent.click(screen.getByRole('button', { name: 'Lưu' }));

    const dialog = screen.getByRole('dialog');
    expect(
      await within(dialog).findByText('Mã môn học này đã được dùng.'),
    ).toBeInTheDocument();
    expect(createSubject).not.toHaveBeenCalled();
  });

  it('tạo môn: mã hợp lệ thì gọi API với roomRequirement mặc định', async () => {
    vi.mocked(fetchSubjects).mockResolvedValue([]);
    vi.mocked(checkSubjectCode).mockResolvedValue({
      code: 'LY',
      available: true,
      existingId: null,
    });
    vi.mocked(createSubject).mockResolvedValue({ ...SUBJECT, id: 's2', code: 'LY', name: 'Lý' });

    renderPage();
    await screen.findByText('Chưa có môn học nào.');
    await userEvent.click(screen.getByRole('button', { name: 'Thêm môn học' }));
    await userEvent.type(screen.getByLabelText('Mã môn học'), 'LY');
    await userEvent.type(screen.getByLabelText('Tên môn học'), 'Lý');
    await userEvent.click(screen.getByRole('button', { name: 'Lưu' }));

    await waitFor(() =>
      expect(createSubject).toHaveBeenCalledWith(
        expect.objectContaining({ code: 'LY', name: 'Lý', roomRequirement: 'ANY' }),
      ),
    );
  });

  it('đổi trạng thái: gọi setSubjectActive với id và giá trị mới', async () => {
    vi.mocked(fetchSubjects).mockResolvedValue([SUBJECT]);
    vi.mocked(setSubjectActive).mockResolvedValue({ ...SUBJECT, active: false });

    renderPage();
    await screen.findByRole('row', { name: /TOAN/ });
    await userEvent.click(screen.getByRole('button', { name: 'Vô hiệu hoá môn học Toán' }));
    // Đổi trạng thái phải qua hộp xác nhận.
    await userEvent.click(await screen.findByRole('button', { name: 'Vô hiệu hoá' }));

    await waitFor(() => expect(setSubjectActive).toHaveBeenCalledWith('s1', false));
  });

  it('sửa môn: gọi updateSubject với id tương ứng', async () => {
    vi.mocked(fetchSubjects).mockResolvedValue([SUBJECT]);
    vi.mocked(updateSubject).mockResolvedValue({ ...SUBJECT, name: 'Toán nâng cao' });

    renderPage();
    await screen.findByRole('row', { name: /TOAN/ });
    await userEvent.click(screen.getByRole('button', { name: 'Sửa môn học Toán' }));
    const name = screen.getByLabelText('Tên môn học');
    await userEvent.clear(name);
    await userEvent.type(name, 'Toán nâng cao');
    await userEvent.click(screen.getByRole('button', { name: 'Lưu' }));

    await waitFor(() =>
      expect(updateSubject).toHaveBeenCalledWith(
        's1',
        expect.objectContaining({ name: 'Toán nâng cao' }),
      ),
    );
  });
});

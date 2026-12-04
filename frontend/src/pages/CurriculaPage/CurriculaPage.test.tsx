import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Curriculum, CurriculumSubject, Subject } from '../../features/academic/types';
import { useAuthStore } from '../../stores/authStore';
import CurriculaPage from './CurriculaPage';

const notifySpies = vi.hoisted(() => ({ success: vi.fn(), error: vi.fn() }));

vi.mock('../../hooks/useNotify', () => ({
  useNotify: () => ({ success: notifySpies.success, error: notifySpies.error }),
}));

vi.mock('../../features/academic/academicCatalogApi', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../features/academic/academicCatalogApi')>();
  return {
    ...actual,
    fetchCurricula: vi.fn(),
    fetchSubjects: vi.fn(),
    createCurriculum: vi.fn(),
    updateCurriculum: vi.fn(),
    setCurriculumActive: vi.fn(),
    fetchCurriculumSubjects: vi.fn(),
    addCurriculumSubject: vi.fn(),
    removeCurriculumSubject: vi.fn(),
  };
});

const {
  addCurriculumSubject,
  createCurriculum,
  fetchCurricula,
  fetchCurriculumSubjects,
  fetchSubjects,
  removeCurriculumSubject,
  setCurriculumActive,
  updateCurriculum,
} = await import('../../features/academic/academicCatalogApi');

const CURRICULUM: Curriculum = {
  id: 'c1',
  orgId: 'o1',
  code: 'CT-2026',
  name: 'Chương trình 2026',
  description: null,
  gradeLevel: '10',
  majorCode: null,
  isActive: true,
  version: 3,
  subjectCount: 1,
  createdAt: '2026-11-28T00:00:00Z',
  updatedAt: '2026-11-28T00:00:00Z',
};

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

const CURRICULUM_SUBJECT: CurriculumSubject = {
  curriculumId: 'c1',
  subjectId: 's1',
  subjectCode: 'TOAN',
  subjectName: 'Toán',
  sequenceNo: 1,
  requiredSessions: 20,
  sessionMinutes: 45,
  sessionsPerWeek: 2,
  theoryHours: 15,
  practiceHours: 5,
  isRequired: true,
  notes: null,
};

function paged(items: Curriculum[]) {
  return { items, total: items.length, page: 1, size: 20, pages: 1 };
}

function renderPage(permissions: string[] = ['curriculum.view', 'curriculum.manage']) {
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
        <CurriculaPage />
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

beforeEach(() => {
  vi.mocked(fetchCurricula).mockReset();
  vi.mocked(fetchSubjects).mockReset();
  vi.mocked(createCurriculum).mockReset();
  vi.mocked(updateCurriculum).mockReset();
  vi.mocked(setCurriculumActive).mockReset();
  vi.mocked(fetchCurriculumSubjects).mockReset();
  vi.mocked(addCurriculumSubject).mockReset();
  vi.mocked(removeCurriculumSubject).mockReset();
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

describe('CurriculaPage — danh sách', () => {
  it('loading: hiện trạng thái đang tải', () => {
    vi.mocked(fetchCurricula).mockReturnValue(new Promise(() => {}));

    renderPage();

    expect(screen.getByText('Đang tải…')).toBeInTheDocument();
  });

  it('success: hiện mã/tên/phiên bản và nhãn trạng thái', async () => {
    vi.mocked(fetchCurricula).mockResolvedValue(paged([CURRICULUM]));

    renderPage();

    const row = await screen.findByRole('row', { name: /CT-2026/ });
    expect(within(row).getByText('Chương trình 2026')).toBeInTheDocument();
    expect(within(row).getByText('3')).toBeInTheDocument();
    expect(within(row).getByText('Đang dùng')).toBeInTheDocument();
    expect(fetchCurricula).toHaveBeenCalledWith({
      q: undefined,
      isActive: undefined,
      page: 1,
      size: 20,
    });
  });

  it('empty: chưa có chương trình thì nêu việc cần làm', async () => {
    vi.mocked(fetchCurricula).mockResolvedValue(paged([]));

    renderPage();

    expect(await screen.findByText('Chưa có chương trình đào tạo nào.')).toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: 'Thêm chương trình' }).length).toBeGreaterThan(0);
  });

  it('lọc không khớp: hiện thông điệp riêng và nút Xoá bộ lọc', async () => {
    vi.mocked(fetchCurricula).mockResolvedValue(paged([]));

    renderPage();
    // Hỏi theo heading: `EmptyState` của Astryx còn đọc câu rỗng qua live region
    // (text trùng) nên `findByText` sẽ khớp 2 node.
    await screen.findByRole('heading', { name: 'Chưa có chương trình đào tạo nào.' });
    await userEvent.type(screen.getByRole('searchbox'), 'không tồn tại');
    await userEvent.click(screen.getByRole('button', { name: 'Tìm' }));

    expect(
      await screen.findByRole('heading', {
        name: 'Không có chương trình nào khớp từ khoá tìm kiếm.',
      }),
    ).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Xoá bộ lọc' }));
    expect(
      await screen.findByRole('heading', { name: 'Chưa có chương trình đào tạo nào.' }),
    ).toBeInTheDocument();
  });

  it('error: hiện cảnh báo và nút thử lại', async () => {
    vi.mocked(fetchCurricula).mockRejectedValueOnce(new Error('network'));
    vi.mocked(fetchCurricula).mockResolvedValueOnce(paged([CURRICULUM]));

    renderPage();

    expect(await screen.findByText('Không tải được dữ liệu. Vui lòng thử lại.')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Thử lại' }));
    expect(await screen.findByRole('row', { name: /CT-2026/ })).toBeInTheDocument();
  });

  it('forbidden: không có quyền thì không gọi API', async () => {
    renderPage([]);

    expect(
      await screen.findByText('Bạn không có quyền truy cập khu vực này.'),
    ).toBeInTheDocument();
    expect(fetchCurricula).not.toHaveBeenCalled();
  });
});

describe('CurriculaPage — thao tác', () => {
  it('sửa chương trình: gửi kèm version hiện tại để BE chặn stale', async () => {
    vi.mocked(fetchCurricula).mockResolvedValue(paged([CURRICULUM]));
    vi.mocked(updateCurriculum).mockResolvedValue({ ...CURRICULUM, name: 'CT 2026 mới' });

    renderPage();
    await screen.findByRole('row', { name: /CT-2026/ });
    await userEvent.click(
      screen.getByRole('button', { name: 'Sửa chương trình Chương trình 2026' }),
    );
    const name = screen.getByLabelText('Tên chương trình');
    await userEvent.clear(name);
    await userEvent.type(name, 'CT 2026 mới');
    await userEvent.click(screen.getByRole('button', { name: 'Lưu' }));

    await waitFor(() =>
      expect(updateCurriculum).toHaveBeenCalledWith(
        'c1',
        expect.objectContaining({ code: 'CT-2026', name: 'CT 2026 mới', version: 3 }),
      ),
    );
  });

  it('đổi trạng thái: gọi setCurriculumActive với id và giá trị mới', async () => {
    vi.mocked(fetchCurricula).mockResolvedValue(paged([CURRICULUM]));
    vi.mocked(setCurriculumActive).mockResolvedValue({ ...CURRICULUM, isActive: false });

    renderPage();
    await screen.findByRole('row', { name: /CT-2026/ });
    await userEvent.click(
      screen.getByRole('button', { name: 'Vô hiệu hoá chương trình Chương trình 2026' }),
    );
    // Đổi trạng thái phải qua hộp xác nhận.
    await userEvent.click(await screen.findByRole('button', { name: 'Vô hiệu hoá' }));

    await waitFor(() => expect(setCurriculumActive).toHaveBeenCalledWith('c1', false));
  });

  it('mở danh sách môn: gọi API và hiện môn trong chương trình', async () => {
    vi.mocked(fetchCurricula).mockResolvedValue(paged([CURRICULUM]));
    vi.mocked(fetchCurriculumSubjects).mockResolvedValue([CURRICULUM_SUBJECT]);

    renderPage();
    await screen.findByRole('row', { name: /CT-2026/ });
    await userEvent.click(screen.getByRole('button', { name: 'Quản lý môn học của Chương trình 2026' }));

    expect(await screen.findByText('TOAN')).toBeInTheDocument();
    expect(fetchCurriculumSubjects).toHaveBeenCalledWith('c1');
  });

  it('thêm môn vào chương trình: gọi API với đủ thông số tiết', async () => {
    vi.mocked(fetchCurricula).mockResolvedValue(paged([CURRICULUM]));
    vi.mocked(fetchCurriculumSubjects).mockResolvedValue([CURRICULUM_SUBJECT]);
    vi.mocked(fetchSubjects).mockResolvedValue([SUBJECT]);
    vi.mocked(addCurriculumSubject).mockResolvedValue(CURRICULUM_SUBJECT);

    renderPage();
    await screen.findByRole('row', { name: /CT-2026/ });
    await userEvent.click(screen.getByRole('button', { name: 'Quản lý môn học của Chương trình 2026' }));
    await screen.findByText('TOAN');
    await userEvent.click(screen.getByRole('button', { name: 'Thêm môn vào chương trình' }));

    await userEvent.click(screen.getByRole('combobox', { name: 'Môn học' }));
    await userEvent.click(await screen.findByRole('option', { name: 'TOAN — Toán' }));
    const sequence = screen.getByLabelText('Thứ tự');
    const sessions = screen.getByLabelText('Số tiết bắt buộc');
    const minutes = screen.getByLabelText('Thời lượng tiết (phút)');
    await userEvent.clear(sequence);
    await userEvent.type(sequence, '2');
    await userEvent.clear(sessions);
    await userEvent.type(sessions, '20');
    await userEvent.clear(minutes);
    await userEvent.type(minutes, '45');
    await userEvent.click(screen.getByRole('button', { name: 'Lưu' }));

    await waitFor(() =>
      expect(addCurriculumSubject).toHaveBeenCalledWith(
        'c1',
        expect.objectContaining({
          subjectId: 's1',
          sequenceNo: 2,
          requiredSessions: 20,
          sessionMinutes: 45,
        }),
      ),
    );
  });

  it('bỏ môn khỏi chương trình: gọi API với curriculumId + subjectId', async () => {
    vi.mocked(fetchCurricula).mockResolvedValue(paged([CURRICULUM]));
    vi.mocked(fetchCurriculumSubjects).mockResolvedValue([CURRICULUM_SUBJECT]);
    vi.mocked(removeCurriculumSubject).mockResolvedValue(undefined);

    renderPage();
    await screen.findByRole('row', { name: /CT-2026/ });
    await userEvent.click(screen.getByRole('button', { name: 'Quản lý môn học của Chương trình 2026' }));
    await userEvent.click(await screen.findByRole('button', { name: 'Bỏ môn Toán' }));
    // Bỏ môn phải qua hộp xác nhận.
    await userEvent.click(await screen.findByRole('button', { name: 'Bỏ môn' }));

    await waitFor(() => expect(removeCurriculumSubject).toHaveBeenCalledWith('c1', 's1'));
  });

  it('tạo chương trình: gọi API với mã/tên đã nhập', async () => {
    vi.mocked(fetchCurricula).mockResolvedValue(paged([]));
    vi.mocked(createCurriculum).mockResolvedValue(CURRICULUM);

    renderPage();
    await screen.findByText('Chưa có chương trình đào tạo nào.');
    await userEvent.click(screen.getAllByRole('button', { name: 'Thêm chương trình' })[0]);
    await userEvent.type(screen.getByLabelText('Mã chương trình'), 'CT-2026');
    await userEvent.type(screen.getByLabelText('Tên chương trình'), 'Chương trình 2026');
    await userEvent.click(screen.getByRole('button', { name: 'Lưu' }));

    await waitFor(() =>
      expect(createCurriculum).toHaveBeenCalledWith(
        expect.objectContaining({ code: 'CT-2026', name: 'Chương trình 2026' }),
      ),
    );
  });
});

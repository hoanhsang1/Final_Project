import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MSG_CLASS_SUBJECT } from '../../features/academic/classSubjectMessages';
import { useAuthStore } from '../../stores/authStore';
import ClassSubjectsPage from './ClassSubjectsPage';

const notifySpies = vi.hoisted(() => ({ success: vi.fn(), error: vi.fn() }));

vi.mock('../../hooks/useNotify', () => ({
  useNotify: () => ({ success: notifySpies.success, error: notifySpies.error }),
}));

vi.mock('../../features/academic/academicCatalogApi', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../features/academic/academicCatalogApi')>();
  return { ...actual, fetchSubjects: vi.fn(), fetchCurricula: vi.fn() };
});

vi.mock('../../features/academic/classSubjectsApi', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../features/academic/classSubjectsApi')>();
  return {
    ...actual,
    fetchClassSubjects: vi.fn(),
    addClassSubject: vi.fn(),
    updateClassSubject: vi.fn(),
    removeClassSubject: vi.fn(),
    applyClassCurriculum: vi.fn(),
  };
});

vi.mock('../../features/sprint4/sprint4Api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../features/sprint4/sprint4Api')>();
  return { ...actual, fetchClassDetail: vi.fn() };
});

const { fetchSubjects, fetchCurricula } = await import(
  '../../features/academic/academicCatalogApi'
);
const { fetchClassSubjects, updateClassSubject, applyClassCurriculum } = await import(
  '../../features/academic/classSubjectsApi'
);
const { fetchClassDetail } = await import('../../features/sprint4/sprint4Api');

const mockSubjects = vi.mocked(fetchSubjects);
const mockCurricula = vi.mocked(fetchCurricula);
const mockList = vi.mocked(fetchClassSubjects);
const mockUpdate = vi.mocked(updateClassSubject);
const mockApply = vi.mocked(applyClassCurriculum);
const mockClassDetail = vi.mocked(fetchClassDetail);

const SUBJECT_ROW = {
  classId: 'c1',
  subjectId: 's1',
  subjectCode: 'TOAN',
  subjectName: 'Toán',
  source: 'CURRICULUM',
  curriculumId: 'cur1',
  requiredSessions: 30,
  plannedSessions: 30,
  sessionMinutes: 45,
  sessionsPerWeek: 3,
  stageNo: 1,
  categoryId: null,
  roomRequirement: 'ANY',
  teacherId: null,
  teacherName: null,
  isPrimary: true,
  status: 'PLANNED',
} as const;

const CLASS_DETAIL = {
  id: 'c1',
  classCode: '10A1',
  name: 'Lớp 10A1',
  version: 7,
  studentCount: 40,
  status: 'DANG_DIEN_RA',
  closeState: 'NONE',
  academicYear: '2025-2026',
  startDate: '2025-09-05',
  endDate: '2026-05-30',
  teacher: null,
};

function renderPage(permissions: string[] = ['class.edit']) {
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
      <MemoryRouter initialEntries={['/dao-tao/lop-hoc/c1/mon-hoc']}>
        <Routes>
          <Route path="/dao-tao/lop-hoc/:id/mon-hoc" element={<ClassSubjectsPage />} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

beforeEach(() => {
  vi.clearAllMocks();
  mockList.mockResolvedValue({ classId: 'c1', curriculumId: 'cur1', subjects: [SUBJECT_ROW] });
  mockSubjects.mockResolvedValue([
    {
      id: 's1',
      code: 'TOAN',
      name: 'Toán',
      description: null,
      active: true,
      createdAt: '',
      updatedAt: '',
      categoryId: null,
      categoryName: null,
      roomRequirement: 'ANY',
    },
  ]);
  mockCurricula.mockResolvedValue({
    items: [
      {
        id: 'cur1',
        orgId: 'org1',
        code: 'CT-TOAN',
        name: 'CT Toán',
        description: null,
        gradeLevel: '10',
        majorCode: null,
        isActive: true,
        version: 1,
        subjectCount: 3,
        createdAt: '',
        updatedAt: '',
      },
    ],
    total: 1,
    page: 1,
    size: 100,
    pages: 1,
  });
  mockClassDetail.mockResolvedValue(CLASS_DETAIL as never);
  mockApply.mockResolvedValue({ classId: 'c1', curriculumId: 'cur1', subjects: [SUBJECT_ROW] });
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

describe('ClassSubjectsPage', () => {
  it('hiển thị môn, nguồn và số buổi/tuần của lớp', async () => {
    renderPage();

    // Astryx Table dựng thêm hàng đo kích thước nên cùng một ô xuất hiện 2 lần.
    expect((await screen.findAllByText('TOAN — Toán')).length).toBeGreaterThan(0);
    expect(screen.getAllByText(MSG_CLASS_SUBJECT.SOURCE_CURRICULUM).length).toBeGreaterThan(0);
    expect(screen.getAllByText('3').length).toBeGreaterThan(0);
  });

  it('không có quyền xem thì hiện thông báo thay vì gọi API', () => {
    renderPage(['schedule.view']);

    expect(screen.getByText(MSG_CLASS_SUBJECT.NO_PERMISSION)).toBeInTheDocument();
    expect(mockList).not.toHaveBeenCalled();
  });

  it('sửa môn gửi version của lớp (không phải version của môn)', async () => {
    mockUpdate.mockResolvedValue(SUBJECT_ROW as never);
    renderPage();
    await screen.findAllByText('TOAN — Toán');

    await userEvent.click(
      screen.getAllByRole('button', { name: `${MSG_CLASS_SUBJECT.EDIT_SUBJECT} Toán` })[0],
    );
    const weekInput = await screen.findByRole('spinbutton', {
      name: MSG_CLASS_SUBJECT.SESSIONS_WEEK,
    });
    await userEvent.clear(weekInput);
    await userEvent.type(weekInput, '4');
    await userEvent.click(screen.getByRole('button', { name: MSG_CLASS_SUBJECT.SAVE }));

    await waitFor(() => expect(mockUpdate).toHaveBeenCalledTimes(1));
    expect(mockUpdate).toHaveBeenCalledWith(
      'c1',
      's1',
      expect.objectContaining({ version: 7, sessionsPerWeek: 4 }),
    );
    expect(notifySpies.success).toHaveBeenCalledWith(MSG_CLASS_SUBJECT.SAVED);
  });

  it('áp chương trình gửi curriculumId + version lớp và làm mới danh sách', async () => {
    renderPage();
    await screen.findAllByText('TOAN — Toán');

    await userEvent.click(screen.getByRole('button', { name: MSG_CLASS_SUBJECT.APPLY_CURRICULUM }));
    await userEvent.click(
      await screen.findByRole('combobox', { name: MSG_CLASS_SUBJECT.APPLY_CURRICULUM_LABEL }),
    );
    await userEvent.click(await screen.findByRole('option', { name: 'CT-TOAN — CT Toán' }));
    await userEvent.click(screen.getByRole('button', { name: MSG_CLASS_SUBJECT.APPLY_CONFIRM }));

    await waitFor(() => expect(mockApply).toHaveBeenCalledTimes(1));
    expect(mockApply).toHaveBeenCalledWith(
      'c1',
      expect.objectContaining({ curriculumId: 'cur1', version: 7, keepManualSubjects: true }),
    );
  });

  it('lỗi tải danh sách hiện Banner + nút thử lại', async () => {
    mockList.mockRejectedValueOnce({ response: { status: 500 } });
    renderPage();

    expect(await screen.findByText(MSG_CLASS_SUBJECT.LOAD_ERROR)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: MSG_CLASS_SUBJECT.RETRY })).toBeInTheDocument();
  });
});

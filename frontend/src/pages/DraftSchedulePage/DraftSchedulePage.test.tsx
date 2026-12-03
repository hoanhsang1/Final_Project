import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MSG_DRAFT } from '../../features/schedule/draftScheduleApi';
import { formatPeriod } from '../../features/sprint4/labels';
import { useAuthStore } from '../../stores/authStore';
import DraftSchedulePage from './DraftSchedulePage';

const notifySpies = vi.hoisted(() => ({ success: vi.fn(), error: vi.fn() }));

vi.mock('../../hooks/useNotify', () => ({
  useNotify: () => ({ success: notifySpies.success, error: notifySpies.error }),
}));

vi.mock('../../features/schedule/draftScheduleApi', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../features/schedule/draftScheduleApi')>();
  return {
    ...actual,
    fetchDrafts: vi.fn(),
    fetchDraft: vi.fn(),
    createDraft: vi.fn(),
    discardDraft: vi.fn(),
    confirmDraft: vi.fn(),
    patchDraftItem: vi.fn(),
  };
});

vi.mock('../../features/sprint4/sprint4Api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../features/sprint4/sprint4Api')>();
  return {
    ...actual,
    fetchClasses: vi.fn(),
    fetchTeachers: vi.fn(),
    fetchAssignableTeachers: vi.fn(),
  };
});

vi.mock('../../features/schedule/scheduleApi', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../features/schedule/scheduleApi')>();
  return { ...actual, fetchRoomSuggestions: vi.fn() };
});

const {
  fetchDrafts,
  fetchDraft,
  discardDraft,
  confirmDraft,
  patchDraftItem,
  DraftConfirmConflictError,
} = await import('../../features/schedule/draftScheduleApi');
const { fetchClasses, fetchTeachers, fetchAssignableTeachers } = await import(
  '../../features/sprint4/sprint4Api'
);
const { fetchRoomSuggestions } = await import('../../features/schedule/scheduleApi');

const mockList = vi.mocked(fetchDrafts);
const mockDetail = vi.mocked(fetchDraft);
const mockDiscard = vi.mocked(discardDraft);
const mockConfirm = vi.mocked(confirmDraft);
const mockPatch = vi.mocked(patchDraftItem);
const mockClasses = vi.mocked(fetchClasses);
const mockTeachers = vi.mocked(fetchTeachers);
const mockAssignable = vi.mocked(fetchAssignableTeachers);
const mockRooms = vi.mocked(fetchRoomSuggestions);

const SUMMARY = {
  id: 'dr1',
  status: 'DRAFT',
  departmentId: 'd1',
  classIds: ['c1', 'c2'],
  dateFrom: '2026-09-05',
  dateTo: '2026-09-26',
  itemCount: 12,
  unscheduledCount: 1,
  exceptionCount: 0,
  createdAt: '2026-12-01T03:00:00Z',
  confirmedAt: null,
};

const DETAIL = {
  ...SUMMARY,
  week: 1,
  totalWeeks: 3,
  totalItems: 12,
  complete: false,
  steps: 42,
  elapsedMillis: 120,
  items: [
    {
      id: 'it1',
      classId: 'c1',
      subjectId: 's1',
      subjectName: 'Toán',
      teacherId: 't1',
      teacherName: 'Cô Lan',
      roomId: null,
      roomCode: null,
      startTime: '2026-09-07T00:30:00Z',
      endTime: '2026-09-07T01:15:00Z',
      date: '2026-09-07',
      periods: [1],
      weekNo: 1,
      exception: false,
      exceptionType: null,
      exceptionReason: null,
      manualEdit: false,
    },
  ],
  unscheduled: [
    { id: 'u1', classId: 'c2', subjectId: 's2', sessionNo: 2, reason: 'Hết phòng máy' },
  ],
};

function renderPage(path = '/dao-tao/lich-nhap?departmentId=d1') {
  useAuthStore.setState({
    userId: 'u1',
    username: 'giao.vu',
    isAuthenticated: true,
    role: null,
    backendRoles: [],
    permissions: ['schedule.view', 'schedule.create'],
    mustChangePassword: false,
    passwordChangeRequiredByApi: false,
  });
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route path="/dao-tao/lich-nhap" element={<DraftSchedulePage />} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

beforeEach(() => {
  vi.clearAllMocks();
  mockList.mockResolvedValue([SUMMARY]);
  mockDetail.mockResolvedValue(DETAIL);
  mockClasses.mockResolvedValue({ items: [], total: 0, page: 1, size: 20, pages: 0 });
  mockDiscard.mockResolvedValue(undefined);
  mockTeachers.mockResolvedValue({
    items: [
      { userId: 't1', fullName: 'Cô Lan' },
      { userId: 't2', fullName: 'Thầy Minh' },
    ],
    total: 2,
    page: 1,
    size: 200,
    pages: 1,
  } as unknown as Awaited<ReturnType<typeof fetchTeachers>>);
  mockAssignable.mockResolvedValue({
    items: [],
    total: 0,
    page: 1,
    size: 200,
    pages: 0,
  } as unknown as Awaited<ReturnType<typeof fetchAssignableTeachers>>);
  mockRooms.mockResolvedValue([{ id: 'r9', code: 'P9', name: 'Phòng 9', capacity: 40 }]);
  mockPatch.mockResolvedValue(DETAIL.items[0]);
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

describe('DraftSchedulePage', () => {
  it('liệt kê nháp của phòng ban kèm trạng thái và số buổi', async () => {
    renderPage();

    expect(await screen.findByText('Nháp')).toBeInTheDocument();
    expect(screen.getAllByText('2 lớp').length).toBeGreaterThan(0);
    expect(screen.getAllByText('12').length).toBeGreaterThan(0);
  });

  it('chưa có departmentId thì không gọi API và nhắc nhập phòng ban', () => {
    renderPage('/dao-tao/lich-nhap');

    expect(screen.getByText(MSG_DRAFT.NEED_DEPARTMENT)).toBeInTheDocument();
    expect(mockList).not.toHaveBeenCalled();
  });

  it('bỏ nháp gọi DELETE và làm mới danh sách', async () => {
    renderPage();
    await screen.findByText('Nháp');

    await userEvent.click(
      screen.getAllByRole('button', {
        name: `${MSG_DRAFT.ROW_ACTION} ${formatPeriod(SUMMARY.dateFrom, SUMMARY.dateTo)} — ${MSG_DRAFT.DISCARD}`,
      })[0],
    );
    const dialog = await screen.findByRole('dialog');
    await userEvent.click(within(dialog).getByRole('button', { name: MSG_DRAFT.DISCARD_OK }));

    await waitFor(() => expect(mockDiscard).toHaveBeenCalledWith('d1', 'dr1'));
    expect(notifySpies.success).toHaveBeenCalledWith(MSG_DRAFT.DISCARDED);
  });

  it('xem tuần gọi chi tiết và hiện buổi chưa xếp được', async () => {
    renderPage();
    await screen.findByText('Nháp');

    await userEvent.click(
      screen.getAllByRole('button', {
        name: `${MSG_DRAFT.ROW_ACTION} ${formatPeriod(SUMMARY.dateFrom, SUMMARY.dateTo)} — ${MSG_DRAFT.VIEW}`,
      })[0],
    );

    await waitFor(() => expect(mockDetail).toHaveBeenCalledWith('d1', 'dr1', 1));
    expect(await screen.findByText('Hết phòng máy')).toBeInTheDocument();
    expect(screen.getAllByText('Toán').length).toBeGreaterThan(0);
  });

  it('xác nhận 409 hiện đúng danh sách buổi lỗi và không báo thành công', async () => {
    mockConfirm.mockRejectedValueOnce(
      new DraftConfirmConflictError([
        { itemId: 'it1', classId: 'c1', subjectName: 'Toán', reason: 'Trùng phòng 07:30' },
      ]),
    );
    renderPage();
    await screen.findByText('Nháp');

    await userEvent.click(
      screen.getAllByRole('button', {
        name: `${MSG_DRAFT.ROW_ACTION} ${formatPeriod(SUMMARY.dateFrom, SUMMARY.dateTo)} — ${MSG_DRAFT.VIEW}`,
      })[0],
    );
    await screen.findByText('Hết phòng máy');

    const dialogs = screen.getAllByRole('dialog');
    const detailDialog = dialogs[dialogs.length - 1];
    await userEvent.click(within(detailDialog).getByRole('button', { name: MSG_DRAFT.CONFIRM }));

    await waitFor(() => expect(mockConfirm).toHaveBeenCalledWith('d1', 'dr1'));
    expect(await screen.findByText(/Trùng phòng 07:30/)).toBeInTheDocument();
    expect(notifySpies.success).not.toHaveBeenCalled();
  });

  it('sửa buổi chọn phòng và giáo viên theo tên, gửi id tương ứng', async () => {
    renderPage();
    await screen.findByText('Nháp');

    await userEvent.click(
      screen.getAllByRole('button', {
        name: `${MSG_DRAFT.ROW_ACTION} ${formatPeriod(SUMMARY.dateFrom, SUMMARY.dateTo)} — ${MSG_DRAFT.VIEW}`,
      })[0],
    );
    await screen.findByText('Hết phòng máy');

    const dialogs = screen.getAllByRole('dialog');
    const detailDialog = dialogs[dialogs.length - 1];
    await userEvent.click(within(detailDialog).getByRole('button', { name: /Sửa buổi/ }));

    // Giáo viên hiện tại hiện bằng TÊN (không phải id).
    const teacherBox = await screen.findByRole('combobox', { name: MSG_DRAFT.EDIT_TEACHER });
    expect(teacherBox).toHaveTextContent('Cô Lan');

    // Phòng chọn từ danh sách gợi ý theo tên, không gõ id.
    await userEvent.click(screen.getByRole('combobox', { name: MSG_DRAFT.EDIT_ROOM }));
    await userEvent.click(await screen.findByRole('option', { name: /P9 — Phòng 9/ }));

    const editDialogs = screen.getAllByRole('dialog');
    const editDialog = editDialogs[editDialogs.length - 1];
    await userEvent.click(within(editDialog).getByRole('button', { name: MSG_DRAFT.SAVE_EDIT }));

    await waitFor(() =>
      expect(mockPatch).toHaveBeenCalledWith('d1', 'dr1', 'it1', {
        roomId: 'r9',
        teacherId: 't1',
      }),
    );
  });
});

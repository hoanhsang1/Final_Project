import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { RoomSuggestion, ScheduleItem } from '../../features/schedule/types';
import { useAuthStore } from '../../stores/authStore';
import SchedulePage from './SchedulePage';

const notifySpies = vi.hoisted(() => ({ success: vi.fn(), error: vi.fn() }));

vi.mock('../../hooks/useNotify', () => ({
  useNotify: () => ({ success: notifySpies.success, error: notifySpies.error }),
}));

vi.mock('../../features/schedule/scheduleApi', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../features/schedule/scheduleApi')>();
  return {
    ...actual,
    fetchSchedules: vi.fn(),
    fetchRoomSuggestions: vi.fn(),
    createSchedule: vi.fn(),
    updateSchedule: vi.fn(),
    cancelSession: vi.fn(),
    deleteSession: vi.fn(),
  };
});

// Màn Lịch chọn lớp bằng Selector (theo tên) chứ không nhập mã lớp.
vi.mock('../../features/sprint4/sprint4Api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../features/sprint4/sprint4Api')>();
  return {
    ...actual,
    fetchClasses: vi.fn(),
    fetchTeachers: vi.fn(),
    fetchAssignableTeachers: vi.fn(),
  };
});
vi.mock('../../features/academic/classSubjectsApi', async (importOriginal) => {
  const actual =
    await importOriginal<typeof import('../../features/academic/classSubjectsApi')>();
  return { ...actual, fetchClassSubjects: vi.fn() };
});

const { fetchAssignableTeachers, fetchClasses, fetchTeachers } = await import(
  '../../features/sprint4/sprint4Api'
);
const { fetchClassSubjects } = await import('../../features/academic/classSubjectsApi');
const mockClasses = vi.mocked(fetchClasses);
const mockTeachers = vi.mocked(fetchTeachers);
const mockAssignable = vi.mocked(fetchAssignableTeachers);
const mockClassSubjects = vi.mocked(fetchClassSubjects);

const { cancelSession, createSchedule, deleteSession, fetchRoomSuggestions, fetchSchedules } =
  await import('../../features/schedule/scheduleApi');

const mockFetch = vi.mocked(fetchSchedules);
const mockSuggestions = vi.mocked(fetchRoomSuggestions);
const mockCreate = vi.mocked(createSchedule);
const mockCancel = vi.mocked(cancelSession);
const mockDelete = vi.mocked(deleteSession);

const SESSION: ScheduleItem = {
  id: 's1',
  classId: 'c1',
  className: '10A1',
  teacherId: 't1',
  teacherName: 'Nguyễn Văn A',
  roomId: 'r1',
  roomCode: 'P101',
  subjectName: 'Toán',
  startTime: '2026-12-01T07:30:00',
  endTime: '2026-12-01T09:00:00',
  status: 'DRAFT',
  departmentId: 'd1',
};

const ROOM: RoomSuggestion = {
  id: 'r9',
  code: 'P9',
  name: 'Phòng 9',
  capacity: 40,
  status: 'ACTIVE',
};

const FULL_PERMISSIONS = [
  'schedule.view',
  'schedule.create',
  'schedule.update',
  'schedule.cancel_session',
  'schedule.delete',
];

function renderPage(
  permissions: string[] = FULL_PERMISSIONS,
  departmentId = 'd1',
  backendRoles: string[] = ['TEACHER'],
) {
  useAuthStore.setState({
    userId: 'u1',
    username: 'giao.vu',
    isAuthenticated: true,
    role: null,
    backendRoles,
    permissions,
    mustChangePassword: false,
  });
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  const invalidateQueriesSpy = vi.spyOn(queryClient, 'invalidateQueries');
  render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter
        initialEntries={[`/dao-tao/lich?departmentId=${encodeURIComponent(departmentId)}`]}
      >
        <SchedulePage />
      </MemoryRouter>
    </QueryClientProvider>,
  );
  return { invalidateQueriesSpy };
}

beforeEach(() => {
  mockFetch.mockReset();
  mockClasses.mockReset();
  mockClasses.mockResolvedValue({
    items: [{ id: 'c2', classCode: '10A1', name: 'Lớp 10A1' }],
    total: 1,
    page: 1,
    size: 200,
  } as unknown as Awaited<ReturnType<typeof fetchClasses>>);
  mockTeachers.mockReset();
  mockTeachers.mockResolvedValue({ items: [], total: 0, page: 1, size: 200 } as unknown as Awaited<
    ReturnType<typeof fetchTeachers>
  >);
  mockAssignable.mockReset();
  mockAssignable.mockResolvedValue({ items: [], total: 0, page: 1, size: 200 } as unknown as Awaited<
    ReturnType<typeof fetchAssignableTeachers>
  >);
  mockClassSubjects.mockReset();
  mockClassSubjects.mockResolvedValue({
    classId: 'c2',
    curriculumId: null,
    subjects: [],
  } as unknown as Awaited<ReturnType<typeof fetchClassSubjects>>);
  mockSuggestions.mockReset();
  mockCreate.mockReset();
  mockCancel.mockReset();
  mockDelete.mockReset();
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

describe('SchedulePage — 5 trạng thái', () => {
  it('loading: hiện trạng thái đang tải, chưa render bảng', () => {
    mockFetch.mockReturnValue(new Promise(() => {}));

    renderPage();

    expect(screen.getAllByText('Đang tải…').length).toBeGreaterThan(0);
    expect(screen.queryByRole('table')).not.toBeInTheDocument();
  });

  it('success: hiện buổi học dưới dạng khối lưới với nhãn đầy đủ', async () => {
    mockFetch.mockResolvedValue([SESSION]);

    renderPage();

    const block = await screen.findByRole('button', {
      name: /07:30–09:00, Toán, 10A1, Nguyễn Văn A, P101/,
    });
    expect(block).toBeInTheDocument();
    // P4 bị BLOCKED: không được render nút tự xếp lịch.
    expect(screen.queryByRole('button', { name: 'Tự xếp lịch' })).not.toBeInTheDocument();
  });

  it('empty: danh sách rỗng thì nêu việc cần làm', async () => {
    mockFetch.mockResolvedValue([]);

    renderPage();

    expect(await screen.findByText('Chưa có buổi học nào.')).toBeInTheDocument();
  });

  it('error: hiện cảnh báo và nút "Thử lại", bấm thì gọi lại API', async () => {
    mockFetch.mockRejectedValueOnce(new Error('network'));
    mockFetch.mockResolvedValueOnce([SESSION]);

    renderPage();

    expect(await screen.findByText('Không tải được lịch đào tạo.')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Thử lại' }));

    expect(await screen.findByRole('button', { name: /10A1/ })).toBeInTheDocument();
    expect(mockFetch).toHaveBeenCalledTimes(2);
  });

  it('forbidden: không có schedule.view thì không gọi API và hiện lời nhắc', async () => {
    renderPage([]);

    expect(
      await screen.findByText('Bạn không có quyền truy cập khu vực này.'),
    ).toBeInTheDocument();
    expect(mockFetch).not.toHaveBeenCalled();
  });
});

describe('SchedulePage — lọc tuần/lớp và thao tác', () => {
  it('chọn lớp theo tên rồi bấm Tìm thì gửi classId cho fetchSchedules', async () => {
    mockFetch.mockResolvedValue([]);

    renderPage();
    await screen.findByText('Chưa có buổi học nào.');

    await userEvent.click(screen.getByRole('combobox', { name: 'Lớp' }));
    await userEvent.click(await screen.findByRole('option', { name: '10A1 — Lớp 10A1' }));
    await userEvent.click(screen.getByRole('button', { name: 'Tìm' }));

    await waitFor(() =>
      expect(mockFetch).toHaveBeenLastCalledWith({
        departmentId: 'd1',
        from: undefined,
        to: undefined,
        classId: 'c2',
      }),
    );
  });

  it('chỉ schedule.view thì ẩn nút tạo và cột thao tác', async () => {
    mockFetch.mockResolvedValue([SESSION]);
    renderPage(['schedule.view']);

    await screen.findByRole('group', { name: /10A1/ });
    expect(screen.queryByRole('button', { name: 'Thêm buổi học' })).not.toBeInTheDocument();
    expect(screen.queryByRole('columnheader', { name: 'Thao tác' })).not.toBeInTheDocument();
  });

  it('only schedule.view: block is not editable', async () => {
    mockFetch.mockResolvedValue([SESSION]);
    renderPage(['schedule.view']);
    // Không có quyền sửa → khối tĩnh, không phải nút bấm được.
    const block = await screen.findByRole('group', { name: /10A1/ });
    await userEvent.click(block);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('cancel/delete from the edit dialog', async () => {
    mockFetch.mockResolvedValue([SESSION]);
    mockCancel.mockResolvedValue({ ...SESSION, status: 'CANCELLED' });
    mockDelete.mockResolvedValue(undefined);
    renderPage(['schedule.view', 'schedule.update', 'schedule.cancel_session', 'schedule.delete']);
    await userEvent.click(await screen.findByRole('button', { name: /10A1/ }));
    const dialog = screen.getByRole('dialog');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Huỷ buổi' }));
    await waitFor(() => expect(mockCancel).toHaveBeenCalledWith('d1', 's1'));
    await userEvent.click(within(dialog).getByRole('button', { name: 'Vô hiệu hoá buổi' }));
    await userEvent.click(await screen.findByRole('button', { name: 'Vô hiệu hoá' }));
    await waitFor(() => expect(mockDelete).toHaveBeenCalledWith('d1', 's1'));
  });

  it('có quyền huỳ/xoá nhưng không có schedule.update thì vẫn mở được dialog chi tiết', async () => {
    mockFetch.mockResolvedValue([SESSION]);
    mockCancel.mockResolvedValue({ ...SESSION, status: 'CANCELLED' });

    renderPage(['schedule.view', 'schedule.cancel_session', 'schedule.delete']);
    await userEvent.click(await screen.findByRole('button', { name: /10A1/ }));

    const dialog = screen.getByRole('dialog');
    expect(within(dialog).getByText('Chi tiết buổi học')).toBeInTheDocument();
    await userEvent.click(within(dialog).getByRole('button', { name: 'Huỷ buổi' }));
    await waitFor(() => expect(mockCancel).toHaveBeenCalledWith('d1', 's1'));
    expect(within(dialog).queryByRole('button', { name: 'Lưu' })).not.toBeInTheDocument();
  });
});

/** Giờ địa phương người dùng chọn → instant gửi BE (phụ thuộc múi giờ máy chạy test). */
const localInstant = (local: string) => new Date(local).toISOString();

describe('SchedulePage — room picker và lỗi trùng lịch', () => {
  // Người dùng chọn lớp, chọn ngày trên lịch, chọn giờ trong danh sách — không gõ ISO.
  async function fillForm(dialog: HTMLElement) {
    await userEvent.click(within(dialog).getByRole('combobox', { name: 'Lớp' }));
    await userEvent.click(await screen.findByRole('option', { name: '10A1 — Lớp 10A1' }));
    fireEvent.change(within(dialog).getByLabelText('Ngày học'), {
      target: { value: '2026-12-02' },
    });
    await userEvent.click(within(dialog).getByRole('combobox', { name: 'Bắt đầu' }));
    await userEvent.click(await screen.findByRole('option', { name: '07:30' }));
    await userEvent.click(within(dialog).getByRole('combobox', { name: 'Kết thúc' }));
    await userEvent.click(await screen.findByRole('option', { name: '09:00' }));
  }

  it('chọn phòng gợi ý rồi tạo buổi học: payload có roomId, suggestion không nhận classId', async () => {
    mockFetch.mockResolvedValue([]);
    mockSuggestions.mockResolvedValue([ROOM]);
    mockCreate.mockResolvedValue({ ...SESSION, id: 's2' });
    mockTeachers.mockResolvedValue({
      items: [{ userId: 't1', fullName: 'Nguyễn Văn A' }],
      total: 1,
      page: 1,
      size: 200,
    } as unknown as Awaited<ReturnType<typeof fetchTeachers>>);

    const { invalidateQueriesSpy } = renderPage(['schedule.view', 'schedule.create']);
    await screen.findByText('Chưa có buổi học nào.');
    await userEvent.click(screen.getByRole('button', { name: 'Thêm buổi học' }));

    const dialog = screen.getByRole('dialog');
    await fillForm(dialog);

    await waitFor(() =>
      expect(mockSuggestions).toHaveBeenCalledWith({
        departmentId: 'd1',
        startTime: localInstant('2026-12-02T07:30:00'),
        endTime: localInstant('2026-12-02T09:00:00'),
      }),
    );
    // BE lưu tên giáo viên ngay lúc tạo → FE phải gửi kèm tên, không chỉ id.
    await userEvent.click(within(dialog).getByRole('combobox', { name: 'Giáo viên' }));
    await userEvent.click(await screen.findByRole('option', { name: 'Nguyễn Văn A' }));

    await userEvent.click(within(dialog).getByRole('combobox', { name: 'Phòng học' }));
    await userEvent.click(await screen.findByRole('option', { name: /P9 — Phòng 9/ }));
    expect(within(dialog).getByRole('combobox', { name: 'Phòng học' })).toHaveTextContent('P9');

    await userEvent.click(within(dialog).getByRole('button', { name: 'Tạo buổi học' }));
    await waitFor(() => expect(mockCreate).toHaveBeenCalledTimes(1));
    expect(mockCreate).toHaveBeenCalledWith(
      'd1',
      expect.objectContaining({
        classId: 'c2',
        teacherId: 't1',
        teacherName: 'Nguyễn Văn A',
        roomId: 'r9',
        // BE nhận Instant nên FE gửi kèm múi giờ, không phải giờ trần.
        startTime: localInstant('2026-12-02T07:30:00'),
        endTime: localInstant('2026-12-02T09:00:00'),
      }),
    );
    expect(notifySpies.success).toHaveBeenCalledWith('Đã tạo buổi học.');
    expect(invalidateQueriesSpy).toHaveBeenCalledWith({ queryKey: ['schedules'] });
  });

  it('BE trả TEACHER_SCHEDULE_CONFLICT (chuỗi) thì hiện lỗi trong form, không báo thành công', async () => {
    mockFetch.mockResolvedValue([SESSION]);
    mockSuggestions.mockResolvedValue([]);
    mockCreate.mockRejectedValueOnce({
      response: { status: 409, data: { code: 'TEACHER_SCHEDULE_CONFLICT' } },
    });

    renderPage(['schedule.view', 'schedule.create']);
    await screen.findByRole('group', { name: /10A1/ });
    await userEvent.click(screen.getByRole('button', { name: 'Thêm buổi học' }));

    const dialog = screen.getByRole('dialog');
    await fillForm(dialog);
    await userEvent.click(within(dialog).getByRole('button', { name: 'Tạo buổi học' }));

    const message = 'Giáo viên đã có buổi học trong khung giờ này.';
    expect((await within(dialog).findAllByText(message)).length).toBeGreaterThan(0);
    expect(notifySpies.success).not.toHaveBeenCalled();
  });

  it('chỉ có schedule.update thì không gọi room-suggestions (cần schedule.create)', async () => {
    mockFetch.mockResolvedValue([SESSION]);
    mockSuggestions.mockResolvedValue([]);

    renderPage(['schedule.view', 'schedule.update']);
    const block = await screen.findByRole('button', { name: /10A1/ });
    await userEvent.click(block);

    const dialog = screen.getByRole('dialog');
    // Buổi cũ được hiện lại bằng ngày + giờ người dùng đọc được, không phải chuỗi ISO.
    expect(within(dialog).getByLabelText('Ngày học')).toHaveValue('2026-12-01');
    expect(within(dialog).getByRole('combobox', { name: 'Bắt đầu' })).toHaveTextContent('07:30');
    expect(mockSuggestions).not.toHaveBeenCalled();
  });

  it('sửa buổi do BE trả Instant UTC vẫn hiện đúng giờ địa phương', async () => {
    // BE trả Instant (UTC, hậu tố Z): 06:00 giờ máy → toISOString().
    const instantSession: ScheduleItem = {
      ...SESSION,
      id: 's-utc',
      startTime: new Date('2026-12-01T06:00:00').toISOString(),
      endTime: new Date('2026-12-01T07:30:00').toISOString(),
    };
    mockFetch.mockResolvedValue([instantSession]);
    mockSuggestions.mockResolvedValue([]);

    renderPage(['schedule.view', 'schedule.update']);
    await userEvent.click(await screen.findByRole('button', { name: /10A1/ }));

    const dialog = screen.getByRole('dialog');
    // Cắt chuỗi ISO cũ sẽ ra giờ UTC (00:30); giờ người dùng đọc phải là 06:00.
    expect(within(dialog).getByLabelText('Ngày học')).toHaveValue('2026-12-01');
    expect(within(dialog).getByRole('combobox', { name: 'Bắt đầu' })).toHaveTextContent('06:00');
    expect(within(dialog).getByRole('combobox', { name: 'Kết thúc' })).toHaveTextContent('07:30');
  });

  it('lỗi tiếng Anh của BE không lọt ra UI: TEACHER_NOT_ASSIGNED hiện câu tiếng Việt', async () => {
    mockFetch.mockResolvedValue([]);
    mockSuggestions.mockResolvedValue([]);
    mockCreate.mockRejectedValueOnce({
      response: {
        status: 400,
        data: { code: 'TEACHER_NOT_ASSIGNED', message: 'Teacher is not assigned to this class' },
      },
    });

    renderPage(['schedule.view', 'schedule.create']);
    await screen.findByText('Chưa có buổi học nào.');
    await userEvent.click(screen.getByRole('button', { name: 'Thêm buổi học' }));

    const dialog = screen.getByRole('dialog');
    await fillForm(dialog);
    await userEvent.click(within(dialog).getByRole('button', { name: 'Tạo buổi học' }));

    expect(
      await within(dialog).findByText(/chưa được phân công giáo viên/),
    ).toBeInTheDocument();
    expect(within(dialog).queryByText(/Teacher is not assigned/)).not.toBeInTheDocument();
  });

  it('bị 403 danh sách giáo viên thì chuyển sang danh sách giáo viên gán được', async () => {
    mockFetch.mockResolvedValue([]);
    mockSuggestions.mockResolvedValue([]);
    mockCreate.mockResolvedValue({ ...SESSION, id: 's2' });
    mockTeachers.mockRejectedValue({ response: { status: 403 } });
    mockAssignable.mockResolvedValue({
      items: [{ userId: 't9', fullName: 'Cô Lan' }],
      total: 1,
      page: 1,
      size: 200,
    } as unknown as Awaited<ReturnType<typeof fetchAssignableTeachers>>);

    renderPage(['schedule.view', 'schedule.create']);
    await screen.findByText('Chưa có buổi học nào.');
    await userEvent.click(screen.getByRole('button', { name: 'Thêm buổi học' }));

    const dialog = screen.getByRole('dialog');
    await waitFor(() => expect(mockAssignable).toHaveBeenCalled());
    await fillForm(dialog);

    await userEvent.click(within(dialog).getByRole('combobox', { name: 'Giáo viên' }));
    await userEvent.click(await screen.findByRole('option', { name: 'Cô Lan' }));
    expect(
      within(dialog).getByText('Danh sách gồm các giáo viên đang dạy và có thể phân công.'),
    ).toBeInTheDocument();

    await userEvent.click(within(dialog).getByRole('button', { name: 'Tạo buổi học' }));
    await waitFor(() => expect(mockCreate).toHaveBeenCalledTimes(1));
    expect(mockCreate).toHaveBeenCalledWith(
      'd1',
      expect.objectContaining({ teacherId: 't9', teacherName: 'Cô Lan' }),
    );
  });

  it('bị 403 cả hai danh sách giáo viên thì báo rõ, không bày ô chọn rỗng', async () => {
    mockFetch.mockResolvedValue([]);
    mockTeachers.mockRejectedValue({ response: { status: 403 } });
    mockAssignable.mockRejectedValue({ response: { status: 403 } });

    renderPage(['schedule.view', 'schedule.create']);
    await screen.findByText('Chưa có buổi học nào.');
    await userEvent.click(screen.getByRole('button', { name: 'Thêm buổi học' }));

    expect(
      await screen.findByText(/chưa được xem danh sách giáo viên/),
    ).toBeInTheDocument();
    expect(screen.queryByRole('combobox', { name: 'Giáo viên' })).not.toBeInTheDocument();
  });

  it('form chưa hợp lệ thì không gọi API', async () => {
    mockFetch.mockResolvedValue([]);

    renderPage(['schedule.view', 'schedule.create']);
    await screen.findByText('Chưa có buổi học nào.');
    await userEvent.click(screen.getByRole('button', { name: 'Thêm buổi học' }));
    await userEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Tạo buổi học' }));

    expect(mockCreate).not.toHaveBeenCalled();
  });
});

describe('SchedulePage — chế độ xem lịch gọn 3 buổi', () => {
  it('nhân viên mở trang mặc định là lịch gọn và công tắc 3 buổi được chọn', async () => {
    mockFetch.mockResolvedValue([SESSION]);
    renderPage(FULL_PERMISSIONS, 'd1', []);
    expect(await screen.findByRole('button', { name: /07:30–09:00, Toán, 10A1/ })).toBeInTheDocument();
    // Regex trên khớp cả nhãn lưới giờ, nên khẳng định thêm cấu trúc lịch gọn.
    expect(screen.getByRole('region', { name: 'Lịch tuần gọn' })).toBeInTheDocument();
    expect(screen.getByRole('rowheader', { name: 'Sáng' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '3 buổi' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('button', { name: 'Theo giờ' })).toHaveAttribute('aria-pressed', 'false');
  });

  it('bấm Theo giờ thì hiện lưới giờ, filter vẫn gửi như cũ', async () => {
    mockFetch.mockResolvedValue([SESSION]);
    renderPage(FULL_PERMISSIONS, 'd1', []);
    await userEvent.click(await screen.findByRole('button', { name: 'Theo giờ' }));
    expect(await screen.findByRole('button', { name: /07:30–09:00, Toán, 10A1, Nguyễn Văn A, P101/ })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('combobox', { name: 'Lớp' }));
    await userEvent.click(await screen.findByRole('option', { name: '10A1 — Lớp 10A1' }));
    await userEvent.click(screen.getByRole('button', { name: 'Tìm' }));
    await waitFor(() => expect(mockFetch).toHaveBeenLastCalledWith({
      departmentId: 'd1', from: undefined, to: undefined, classId: 'c2',
    }));
  });

  it('TEACHER không thấy công tắc và luôn dùng lưới giờ', async () => {
    mockFetch.mockResolvedValue([SESSION]);
    renderPage(FULL_PERMISSIONS, 'd1', ['TEACHER']);
    await screen.findByRole('button', { name: /07:30–09:00, Toán, 10A1, Nguyễn Văn A, P101/ });
    expect(screen.queryByRole('button', { name: '3 buổi' })).not.toBeInTheDocument();
  });

  it('bổ nhiệm TEACHER sau khi đã chọn Theo giờ thì giữ lưới giờ và ẩn công tắc', async () => {
    mockFetch.mockResolvedValue([SESSION]);
    renderPage(FULL_PERMISSIONS, 'd1', []);
    await userEvent.click(await screen.findByRole('button', { name: 'Theo giờ' }));
    expect(screen.getByRole('region', { name: 'Lịch tuần' })).toBeInTheDocument();

    act(() => {
      useAuthStore.setState({ backendRoles: ['TEACHER'] });
    });

    expect(screen.getByRole('region', { name: 'Lịch tuần' })).toBeInTheDocument();
    expect(screen.queryByRole('region', { name: 'Lịch tuần gọn' })).not.toBeInTheDocument();
    expect(screen.queryByRole('group', { name: 'Chế độ xem lịch' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Theo giờ' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: '3 buổi' })).not.toBeInTheDocument();
  });

  it('mất vai trò TEACHER sau khi mount thì về lịch gọn và mặc định 3 buổi', async () => {
    mockFetch.mockResolvedValue([SESSION]);
    renderPage(FULL_PERMISSIONS, 'd1', ['TEACHER']);
    await screen.findByRole('region', { name: 'Lịch tuần' });

    act(() => {
      useAuthStore.setState({ backendRoles: [] });
    });

    expect(screen.getByRole('region', { name: 'Lịch tuần gọn' })).toBeInTheDocument();
    expect(screen.queryByRole('region', { name: 'Lịch tuần' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: '3 buổi' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('button', { name: 'Theo giờ' })).toHaveAttribute('aria-pressed', 'false');
  });

  it('STUDENT trên trang quản lý thấy lịch gọn, không có công tắc', async () => {
    mockFetch.mockResolvedValue([SESSION]);
    renderPage(FULL_PERMISSIONS, 'd1', ['STUDENT']);

    expect(await screen.findByRole('region', { name: 'Lịch tuần gọn' })).toBeInTheDocument();
    expect(screen.queryByRole('region', { name: 'Lịch tuần' })).not.toBeInTheDocument();
    expect(screen.queryByRole('group', { name: 'Chế độ xem lịch' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: '3 buổi' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Theo giờ' })).not.toBeInTheDocument();
  });

  it('click ô trong lịch gọn vẫn mở dialog sửa', async () => {
    mockFetch.mockResolvedValue([SESSION]);
    renderPage(FULL_PERMISSIONS, 'd1', []);
    const block = await screen.findByRole('button', { name: /07:30–09:00, Toán, 10A1/ });
    expect(screen.getByRole('region', { name: 'Lịch tuần gọn' })).toBeInTheDocument();
    expect(screen.getByRole('rowheader', { name: 'Sáng' })).toBeInTheDocument();
    await userEvent.click(block);
    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });

  it('chỉ schedule.view: ô lịch gọn không mở dialog', async () => {
    mockFetch.mockResolvedValue([SESSION]);
    renderPage(['schedule.view'], 'd1', []);
    const block = await screen.findByRole('group', { name: /07:30–09:00, Toán, 10A1/ });
    expect(screen.getByRole('region', { name: 'Lịch tuần gọn' })).toBeInTheDocument();
    await userEvent.click(block);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
});

describe('SchedulePage — liên kết giữ departmentId', () => {
  it('link Buổi bị ảnh hưởng nối departmentId đã encode', () => {
    mockFetch.mockReturnValue(new Promise(() => {}));
    renderPage(FULL_PERMISSIONS, 'd1 x');

    expect(screen.getByRole('link', { name: 'Buổi bị ảnh hưởng' })).toHaveAttribute(
      'href',
      '/dao-tao/lich/buoi-bi-anh-huong?departmentId=d1%20x',
    );
  });
});

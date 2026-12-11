import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Equipment, FacilityIssue, Room } from '../../features/facility/types';
import { useAuthStore } from '../../stores/authStore';
import MyFacilityIssuesPage from './MyFacilityIssuesPage';

const notifySpies = vi.hoisted(() => ({ success: vi.fn(), error: vi.fn() }));

vi.mock('../../hooks/useNotify', () => ({
  useNotify: () => ({ success: notifySpies.success, error: notifySpies.error }),
}));

vi.mock('../../features/facility/facilityApi', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../features/facility/facilityApi')>();
  return {
    ...actual,
    fetchMyRooms: vi.fn(),
    fetchMyEquipment: vi.fn(),
    fetchMyIssues: vi.fn(),
    reportMyIssue: vi.fn(),
    uploadMyIssuePhoto: vi.fn(),
  };
});

const { fetchMyRooms, fetchMyEquipment, fetchMyIssues, reportMyIssue, uploadMyIssuePhoto } =
  await import('../../features/facility/facilityApi');
const mockRooms = vi.mocked(fetchMyRooms);
const mockEquipment = vi.mocked(fetchMyEquipment);
const mockIssues = vi.mocked(fetchMyIssues);
const mockReport = vi.mocked(reportMyIssue);
const mockUpload = vi.mocked(uploadMyIssuePhoto);

const ROOM: Room = {
  id: 'r1',
  code: 'P101',
  name: 'Phòng 101',
  building: null,
  floor: null,
  capacity: 40,
  roomType: 'classroom',
  status: 'active',
};

const EQUIPMENT: Equipment = {
  id: 'e1',
  assetCode: 'TS-001',
  name: 'Máy chiếu',
  equipmentType: 'projector',
  roomId: 'r1',
  roomName: 'Phòng 101',
  status: 'broken',
  purchaseDate: null,
};

const ISSUE: FacilityIssue = {
  id: 'i1',
  equipmentId: 'e1',
  equipmentName: 'Máy chiếu',
  reportedBy: 'u1',
  description: 'Máy chiếu không lên nguồn',
  photoUrl: null,
  status: 'open',
  resolvedAt: null,
  resolvedByName: null,
  createdAt: '2026-12-01T02:00:00Z',
};

function renderPage(backendRoles: string[] = ['STUDENT']) {
  useAuthStore.setState({
    userId: 'u1',
    username: 'student',
    isAuthenticated: true,
    role: null,
    backendRoles,
    permissions: [],
    mustChangePassword: false,
  });
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={['/dao-tao/bao-su-co']}>
        <MyFacilityIssuesPage />
      </MemoryRouter>
    </QueryClientProvider>,
  );
  return { queryClient };
}

beforeEach(() => {
  mockRooms.mockReset();
  mockEquipment.mockReset();
  mockIssues.mockReset();
  mockReport.mockReset();
  mockUpload.mockReset();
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

describe('MyFacilityIssuesPage — học sinh báo sự cố', () => {
  it('hiện sự cố học sinh đã báo kèm trạng thái và người xử lý', async () => {
    mockRooms.mockResolvedValue([ROOM]);
    mockIssues.mockResolvedValue([
      { ...ISSUE, status: 'resolved', resolvedByName: 'Trần Thị B', resolvedAt: '2026-12-02T03:00:00Z' },
    ]);

    renderPage();

    const row = await screen.findByRole('row', { name: /Máy chiếu/ });
    expect(within(row).getByText('Máy chiếu không lên nguồn')).toBeInTheDocument();
    expect(within(row).getByText('Đã xử lý')).toBeInTheDocument();
    expect(within(row).getByText('Trần Thị B')).toBeInTheDocument();
  });

  it('báo sự cố: chọn phòng → thiết bị, gửi đúng equipmentId/description/photoUrl', async () => {
    mockRooms.mockResolvedValue([ROOM]);
    mockEquipment.mockResolvedValue([EQUIPMENT]);
    mockIssues.mockResolvedValue([]);
    mockReport.mockResolvedValue({ ...ISSUE, id: 'i2' });

    renderPage();

    await userEvent.click(await screen.findByRole('combobox', { name: 'Phòng học' }));
    await userEvent.click(await screen.findByRole('option', { name: 'P101 — Phòng 101' }));
    await waitFor(() => expect(mockEquipment).toHaveBeenCalledWith('r1'));

    const equipmentBox = await screen.findByRole('combobox', { name: 'Thiết bị' });
    await waitFor(() => expect(equipmentBox).not.toBeDisabled());
    await userEvent.click(equipmentBox);
    await userEvent.click(await screen.findByRole('option', { name: 'TS-001 — Máy chiếu' }));

    await userEvent.type(
      screen.getByRole('textbox', { name: 'Mô tả sự cố' }),
      'Máy chiếu không lên nguồn',
    );
    await userEvent.click(screen.getByRole('button', { name: 'Gửi báo cáo' }));

    await waitFor(() =>
      expect(mockReport).toHaveBeenCalledWith({
        equipmentId: 'e1',
        description: 'Máy chiếu không lên nguồn',
        photoUrl: null,
      }),
    );
    expect(mockUpload).not.toHaveBeenCalled();
    expect(notifySpies.success).toHaveBeenCalledWith(
      'Đã gửi báo cáo sự cố. Nhà trường sẽ xem và xử lý.',
    );
  });

  it('có ảnh: tải ảnh lên sự cố vừa tạo và không báo lỗi', async () => {
    mockRooms.mockResolvedValue([ROOM]);
    mockEquipment.mockResolvedValue([EQUIPMENT]);
    mockIssues.mockResolvedValue([]);
    mockReport.mockResolvedValue({ ...ISSUE, id: 'i3' });
    mockUpload.mockResolvedValue({ ...ISSUE, id: 'i3', photoUrl: '/api/facility-files/a.png' });

    renderPage();

    await userEvent.click(await screen.findByRole('combobox', { name: 'Phòng học' }));
    await userEvent.click(await screen.findByRole('option', { name: 'P101 — Phòng 101' }));
    const equipmentBox = await screen.findByRole('combobox', { name: 'Thiết bị' });
    await waitFor(() => expect(equipmentBox).not.toBeDisabled());
    await userEvent.click(equipmentBox);
    await userEvent.click(await screen.findByRole('option', { name: 'TS-001 — Máy chiếu' }));
    await userEvent.type(screen.getByRole('textbox', { name: 'Mô tả sự cố' }), 'Quạt kêu to');

    const file = new File(['x'], 'loi.png', { type: 'image/png' });
    await userEvent.upload(
      screen.getByLabelText('Ảnh kèm theo (không bắt buộc)', { selector: 'input' }),
      file,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Gửi báo cáo' }));

    await waitFor(() => expect(mockUpload).toHaveBeenCalledWith('i3', file));
    expect(notifySpies.success).toHaveBeenCalledTimes(1);
    expect(notifySpies.error).not.toHaveBeenCalled();
  });

  it('ảnh quá 5 MB thì không tải lên, sự cố vẫn được gửi không kèm ảnh', async () => {
    mockRooms.mockResolvedValue([ROOM]);
    mockEquipment.mockResolvedValue([EQUIPMENT]);
    mockIssues.mockResolvedValue([]);
    mockReport.mockResolvedValue({ ...ISSUE, id: 'i4' });

    renderPage();

    await userEvent.click(await screen.findByRole('combobox', { name: 'Phòng học' }));
    await userEvent.click(await screen.findByRole('option', { name: 'P101 — Phòng 101' }));
    const equipmentBox = await screen.findByRole('combobox', { name: 'Thiết bị' });
    await waitFor(() => expect(equipmentBox).not.toBeDisabled());
    await userEvent.click(equipmentBox);
    await userEvent.click(await screen.findByRole('option', { name: 'TS-001 — Máy chiếu' }));
    await userEvent.type(screen.getByRole('textbox', { name: 'Mô tả sự cố' }), 'Hỏng ổ cắm');

    const big = new File(['x'.repeat(6 * 1024 * 1024)], 'big.png', { type: 'image/png' });
    await userEvent.upload(
      screen.getByLabelText('Ảnh kèm theo (không bắt buộc)', { selector: 'input' }),
      big,
    );

    // FileInput của Astryx tự chặn theo `maxSize` nên ảnh không vào state.
    await userEvent.click(screen.getByRole('button', { name: 'Gửi báo cáo' }));
    await waitFor(() => expect(mockReport).toHaveBeenCalled());
    expect(mockUpload).not.toHaveBeenCalled();
    expect(notifySpies.success).toHaveBeenCalledWith(
      'Đã gửi báo cáo sự cố. Nhà trường sẽ xem và xử lý.',
    );
  });

  it('lớp chưa có lịch học: hiện thông báo, không hiện form', async () => {
    mockRooms.mockResolvedValue([]);
    mockIssues.mockResolvedValue([]);

    renderPage();

    expect(
      await screen.findByText(
        'Lớp của bạn chưa có lịch học nên chưa báo sự cố được. Hãy hỏi giáo viên chủ nhiệm hoặc giáo vụ.',
      ),
    ).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Gửi báo cáo' })).not.toBeInTheDocument();
  });

  it('không phải học sinh: forbidden và không gọi API', async () => {
    renderPage([]);

    expect(
      await screen.findByText('Bạn không có quyền truy cập khu vực này.'),
    ).toBeInTheDocument();
    expect(mockRooms).not.toHaveBeenCalled();
    expect(mockIssues).not.toHaveBeenCalled();
  });

  it('lỗi tải phòng học: hiện banner lỗi và nút Thử lại', async () => {
    mockRooms.mockRejectedValueOnce(new Error('network'));
    mockIssues.mockResolvedValue([]);

    renderPage();

    expect(await screen.findByText('Không tải được danh sách phòng học của lớp bạn.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Thử lại' })).toBeInTheDocument();
  });
});

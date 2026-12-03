import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MSG_APPROVAL } from '../../features/approval/approvalApi';
import { useAuthStore } from '../../stores/authStore';
import ApprovalInboxPage from './ApprovalInboxPage';

const notifySpies = vi.hoisted(() => ({ success: vi.fn(), error: vi.fn() }));

vi.mock('../../hooks/useNotify', () => ({
  useNotify: () => ({ success: notifySpies.success, error: notifySpies.error }),
}));

vi.mock('../../features/approval/approvalApi', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../features/approval/approvalApi')>();
  return {
    ...actual,
    fetchApprovalCapabilities: vi.fn(),
    fetchApprovalInbox: vi.fn(),
    approveTransferStep: vi.fn(),
    rejectTransferStep: vi.fn(),
    approveResignation: vi.fn(),
    rejectResignation: vi.fn(),
    approveClassClose: vi.fn(),
    rejectClassClose: vi.fn(),
    approveClassCancel: vi.fn(),
    rejectClassCancel: vi.fn(),
  };
});

const {
  fetchApprovalCapabilities,
  fetchApprovalInbox,
  approveTransferStep,
  rejectTransferStep,
} = await import('../../features/approval/approvalApi');

const mockCapabilities = vi.mocked(fetchApprovalCapabilities);
const mockInbox = vi.mocked(fetchApprovalInbox);
const mockApproveTransfer = vi.mocked(approveTransferStep);
const mockRejectTransfer = vi.mocked(rejectTransferStep);

const TRANSFER = {
  id: 'tr1',
  userId: 'u9',
  username: 'nhan.vien',
  fullName: 'Nguyễn Văn A',
  fromDepartmentId: 'd1',
  fromDepartmentName: 'Phòng Đào tạo',
  toDepartmentId: 'd2',
  toDepartmentName: 'Phòng CNTT',
  reason: 'Chuyển chuyên môn',
  status: 'PENDING',
  requestedBy: 'u1',
  requestedByName: 'Trưởng phòng',
  requestedAt: '2026-12-01T02:00:00Z',
  appliedAt: null,
  appliedBy: null,
  steps: [
    {
      step: 'SOURCE_HEAD',
      decision: 'PENDING',
      decidedBy: null,
      decidedByName: null,
      decidedAt: null,
      note: null,
    },
    {
      step: 'HR',
      decision: 'PENDING',
      decidedBy: null,
      decidedByName: null,
      decidedAt: null,
      note: null,
    },
  ],
  actionableSteps: ['SOURCE_HEAD'],
};

const RESIGNATION = {
  id: 'rs1',
  userId: 'u10',
  username: 'co.lan',
  fullName: 'Trần Thị Lan',
  departmentId: 'd1',
  departmentName: 'Phòng Đào tạo',
  reason: 'Chuyển công tác',
  status: 'PENDING',
  requestedBy: 'u10',
  requestedByName: 'Trần Thị Lan',
  requestedAt: '2026-12-01T02:30:00Z',
  decidedBy: null,
  decidedByName: null,
  decidedAt: null,
  decisionNote: null,
};

const CLASS_ITEM = {
  classId: 'c1',
  classCode: 'CNTT-K18-A',
  className: 'CNTT K18 A',
  classStatus: 'DANG_DIEN_RA',
  kind: 'CLOSE',
  requesterId: 'u1',
  requesterName: 'Giáo vụ',
  reason: 'Kết thúc học kỳ',
  requestedAt: '2026-12-01T01:00:00Z',
  studentCount: 42,
};

function renderPage() {
  useAuthStore.setState({
    userId: 'u1',
    username: 'giao.vu',
    isAuthenticated: true,
    role: null,
    backendRoles: [],
    permissions: [],
    mustChangePassword: false,
    passwordChangeRequiredByApi: false,
  });
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={['/dao-tao/duyet-yeu-cau']}>
        <ApprovalInboxPage />
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

beforeEach(() => {
  vi.clearAllMocks();
  mockCapabilities.mockResolvedValue({
    transfer: true,
    resignation: true,
    classLifecycle: true,
    any: true,
  });
  mockInbox.mockResolvedValue({
    transfers: [TRANSFER],
    resignations: [RESIGNATION],
    classLifecycle: [CLASS_ITEM],
    total: 3,
  });
  mockApproveTransfer.mockResolvedValue(TRANSFER as never);
  mockRejectTransfer.mockResolvedValue(TRANSFER as never);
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

describe('ApprovalInboxPage', () => {
  it('ba tab có số lượng và bảng điều chuyển hiện nhân sự + bước đang chờ', async () => {
    renderPage();

    expect(
      await screen.findByRole('tab', { name: `${MSG_APPROVAL.TAB_TRANSFER} (1)` }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('tab', { name: `${MSG_APPROVAL.TAB_RESIGNATION} (1)` }),
    ).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: `${MSG_APPROVAL.TAB_CLASS} (1)` })).toBeInTheDocument();
    expect(screen.getAllByText('Nguyễn Văn A').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Trưởng phòng hiện tại').length).toBeGreaterThan(0);
  });

  it('chuyển tab xem nghỉ việc và vòng đời lớp', async () => {
    renderPage();
    await screen.findByRole('tab', { name: `${MSG_APPROVAL.TAB_TRANSFER} (1)` });

    await userEvent.click(screen.getByRole('tab', { name: `${MSG_APPROVAL.TAB_RESIGNATION} (1)` }));
    expect(await screen.findByText('Trần Thị Lan')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('tab', { name: `${MSG_APPROVAL.TAB_CLASS} (1)` }));
    expect(await screen.findByText('CNTT-K18-A — CNTT K18 A')).toBeInTheDocument();
    expect(screen.getAllByText(MSG_APPROVAL.KIND_CLOSE).length).toBeGreaterThan(0);
  });

  it('không có thẩm quyền duyệt thì hiện trạng thái không có quyền, không gọi hộp duyệt', async () => {
    mockCapabilities.mockResolvedValueOnce({
      transfer: false,
      resignation: false,
      classLifecycle: false,
      any: false,
    });
    renderPage();

    expect(await screen.findByText(MSG_APPROVAL.NO_PERMISSION)).toBeInTheDocument();
    expect(mockInbox).not.toHaveBeenCalled();
  });

  it('duyệt điều chuyển gọi đúng bước và làm mới hộp duyệt', async () => {
    renderPage();
    await screen.findByRole('tab', { name: `${MSG_APPROVAL.TAB_TRANSFER} (1)` });

    await userEvent.click(
      screen.getAllByRole('button', { name: `${MSG_APPROVAL.VIEW} Nguyễn Văn A` })[0],
    );
    const dialog = await screen.findByRole('dialog');
    await userEvent.click(within(dialog).getByRole('button', { name: MSG_APPROVAL.APPROVE }));

    await waitFor(() => expect(mockApproveTransfer).toHaveBeenCalledWith('tr1', 'SOURCE_HEAD', ''));
    expect(notifySpies.success).toHaveBeenCalledWith(MSG_APPROVAL.DECIDED);
    await waitFor(() => expect(mockInbox).toHaveBeenCalledTimes(2));
  });

  it('từ chối mà không ghi lý do thì chặn tại client', async () => {
    renderPage();
    await screen.findByRole('tab', { name: `${MSG_APPROVAL.TAB_TRANSFER} (1)` });

    await userEvent.click(
      screen.getAllByRole('button', { name: `${MSG_APPROVAL.VIEW} Nguyễn Văn A` })[0],
    );
    const dialog = await screen.findByRole('dialog');
    await userEvent.click(within(dialog).getByRole('button', { name: MSG_APPROVAL.REJECT }));

    expect(await screen.findByText(MSG_APPROVAL.REJECT_REQUIRED)).toBeInTheDocument();
    expect(mockRejectTransfer).not.toHaveBeenCalled();

    const note = within(dialog).getByRole('textbox', { name: MSG_APPROVAL.DETAIL_DECISION });
    await userEvent.type(note, 'Thiếu người thay thế');
    await userEvent.click(within(dialog).getByRole('button', { name: MSG_APPROVAL.REJECT }));

    await waitFor(() =>
      expect(mockRejectTransfer).toHaveBeenCalledWith('tr1', 'SOURCE_HEAD', 'Thiếu người thay thế'),
    );
  });

  it('lỗi tải hộp duyệt hiện Banner + nút thử lại', async () => {
    mockInbox.mockRejectedValueOnce({ response: { status: 500 } });
    renderPage();

    expect(await screen.findByText(MSG_APPROVAL.LOAD_ERROR)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: MSG_APPROVAL.RETRY })).toBeInTheDocument();
  });
});

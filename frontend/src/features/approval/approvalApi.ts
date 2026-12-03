import { apiClient } from '../../lib/api';
import { getApiCode } from '../platform/errorCodes';

/**
 * Hộp duyệt hợp nhất (`ApprovalCapabilityController`).
 *
 * Vì sao không suy ra từ menu: quyền quyết định nằm ở **policy nghiệp vụ** (trưởng
 * phòng nguồn/đích, HR, Tổng quản lý có uỷ quyền, OWNER) chứ không phải một mã quyền
 * đơn lẻ. Vì vậy FE hỏi BE hai endpoint: `approval-capabilities` để biết có hiện hộp
 * duyệt hay không, và `approval-inbox` để lấy đúng các mục người đó được quyết.
 */
export interface TransferStep {
  step: string;
  decision: string;
  decidedBy: string | null;
  decidedByName: string | null;
  decidedAt: string | null;
  note: string | null;
}

export interface TransferRequestItem {
  id: string;
  userId: string;
  username: string | null;
  fullName: string | null;
  fromDepartmentId: string | null;
  fromDepartmentName: string | null;
  toDepartmentId: string | null;
  toDepartmentName: string | null;
  reason: string | null;
  status: string;
  requestedBy: string | null;
  requestedByName: string | null;
  requestedAt: string | null;
  appliedAt: string | null;
  appliedBy: string | null;
  steps: TransferStep[];
  /** Chỉ có ở hộp duyệt: các bước còn PENDING mà **chính người gọi** được quyết. */
  actionableSteps: string[];
}

export interface ResignationRequestItem {
  id: string;
  userId: string;
  username: string | null;
  fullName: string | null;
  departmentId: string;
  departmentName: string | null;
  reason: string | null;
  status: string;
  requestedBy: string | null;
  requestedByName: string | null;
  requestedAt: string | null;
  decidedBy: string | null;
  decidedByName: string | null;
  decidedAt: string | null;
  decisionNote: string | null;
}

export interface ClassLifecycleItem {
  classId: string;
  classCode: string | null;
  className: string | null;
  classStatus: string;
  /** `CLOSE` = yêu cầu đóng lớp, `CANCEL` = yêu cầu huỷ lớp. */
  kind: string;
  requesterId: string | null;
  requesterName: string | null;
  reason: string | null;
  requestedAt: string | null;
  studentCount: number;
}

export interface ApprovalInbox {
  transfers: TransferRequestItem[];
  resignations: ResignationRequestItem[];
  classLifecycle: ClassLifecycleItem[];
  total: number;
}

export interface ApprovalCapabilities {
  transfer: boolean;
  resignation: boolean;
  classLifecycle: boolean;
  any: boolean;
}

export const MSG_APPROVAL = {
  TITLE: 'Hộp duyệt yêu cầu',
  DESCRIPTION:
    'Các yêu cầu đang chờ chính bạn quyết định. Danh sách do máy chủ lọc theo thẩm quyền của bạn, không phải theo mã quyền.',
  LOADING: 'Đang tải hộp duyệt…',
  LOAD_ERROR: 'Không tải được hộp duyệt.',
  RETRY: 'Thử lại',
  NO_PERMISSION: 'Bạn không có thẩm quyền duyệt yêu cầu nào.',
  REFRESH: 'Tải lại',

  // Nhãn tab ngắn để 3 tab vẫn vừa một hàng trên màn điện thoại.
  TAB_TRANSFER: 'Điều chuyển',
  TAB_RESIGNATION: 'Nghỉ việc',
  TAB_CLASS: 'Đóng lớp',

  EMPTY_TRANSFER: 'Không có yêu cầu điều chuyển nào chờ bạn duyệt.',
  EMPTY_RESIGNATION: 'Không có yêu cầu nghỉ việc nào chờ bạn duyệt.',
  EMPTY_CLASS: 'Không có yêu cầu đóng/huỷ lớp nào chờ bạn duyệt.',

  COL_PERSON: 'Nhân sự',
  COL_ROUTE: 'Lộ trình',
  COL_REASON: 'Lý do',
  COL_REQUESTED_AT: 'Gửi lúc',
  COL_STATUS: 'Trạng thái',
  COL_STEPS: 'Bước đang chờ',
  COL_CLASS: 'Lớp',
  COL_KIND: 'Loại yêu cầu',
  COL_SIZE: 'Sĩ số',
  COL_ACTIONS: 'Thao tác',

  VIEW: 'Xem chi tiết',
  APPROVE: 'Duyệt',
  REJECT: 'Từ chối',
  CLOSE: 'Đóng',
  DETAIL_TITLE: 'Chi tiết yêu cầu',
  DETAIL_STEPS: 'Các bước duyệt',
  DETAIL_DECISION: 'Ghi chú quyết định',
  DETAIL_DECISION_HELP: 'Không bắt buộc khi duyệt, nên ghi rõ khi từ chối.',
  REJECT_REQUIRED: 'Cần ghi lý do khi từ chối.',
  DECIDED: 'Đã ghi quyết định.',
  DECIDE_ERROR: 'Không ghi được quyết định.',
  STEP_PENDING: 'Chờ duyệt',
  STEP_APPROVED: 'Đã duyệt',
  STEP_REJECTED: 'Từ chối',

  KIND_CLOSE: 'Đóng lớp',
  KIND_CANCEL: 'Huỷ lớp',
  STATUS_PENDING: 'Chờ duyệt',
  STATUS_APPROVED: 'Đã duyệt',
  STATUS_REJECTED: 'Từ chối',
  STATUS_APPLIED: 'Đã áp dụng',
  STATUS_CANCELLED: 'Đã huỷ',
  NO_VALUE: '—',
  NOTE_NOT_SCHEDULE:
    'Hiện hệ thống chưa nhận yêu cầu đổi lịch, nên chưa có mục này. Bạn vẫn duyệt được yêu cầu điều chuyển phòng ban, nghỉ việc và đóng lớp ở các mục bên trên.',
} as const;

const STATUS_LABEL: Record<string, string> = {
  PENDING: MSG_APPROVAL.STATUS_PENDING,
  APPROVED: MSG_APPROVAL.STATUS_APPROVED,
  REJECTED: MSG_APPROVAL.STATUS_REJECTED,
  APPLIED: MSG_APPROVAL.STATUS_APPLIED,
  CANCELLED: MSG_APPROVAL.STATUS_CANCELLED,
};

const STEP_LABEL: Record<string, string> = {
  SOURCE_HEAD: 'Trưởng phòng hiện tại',
  TARGET_HEAD: 'Trưởng phòng tiếp nhận',
  HR: 'Nhân sự',
  EMPLOYEE: 'Nhân sự được điều chuyển',
};

export function approvalStatusLabel(status: string): string {
  return STATUS_LABEL[status] ?? status;
}

export function approvalStepLabel(step: string): string {
  return STEP_LABEL[step] ?? step;
}

export function classKindLabel(kind: string): string {
  if (kind === 'CLOSE') return MSG_APPROVAL.KIND_CLOSE;
  if (kind === 'CANCEL') return MSG_APPROVAL.KIND_CANCEL;
  return kind;
}

export class ApprovalApiError extends Error {
  readonly code?: string;
  readonly status?: number;

  constructor(message: string, options: { code?: string; status?: number } = {}) {
    super(message);
    this.name = 'ApprovalApiError';
    this.code = options.code;
    this.status = options.status;
  }
}

function messageFor(error: unknown, fallback: string): string {
  const status = (error as { response?: { status?: number } } | null)?.response?.status;
  const code = getApiCode(error);
  if (code === 'VALIDATION_ERROR') return MSG_APPROVAL.REJECT_REQUIRED;
  if (code === 'FORBIDDEN' || status === 403)
    return 'Bạn không phải người được quyết định ở bước này.';
  if (code === 'NOT_FOUND' || status === 404)
    return 'Yêu cầu không còn chờ bạn duyệt. Tải lại để xem trạng thái mới.';
  if (status === 401) return 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.';
  if (status === 409) return 'Yêu cầu vừa được người khác xử lý. Tải lại để xem trạng thái mới.';
  return fallback;
}

export function approvalErrorMessage(
  error: unknown,
  fallback: string = MSG_APPROVAL.DECIDE_ERROR,
): string {
  if (error instanceof ApprovalApiError) return error.message;
  return messageFor(error, fallback);
}

async function request<T>(fn: () => Promise<{ data: T }>, fallback: string): Promise<T> {
  try {
    const { data } = await fn();
    return data;
  } catch (error) {
    const status = (error as { response?: { status?: number } } | null)?.response?.status;
    throw new ApprovalApiError(messageFor(error, fallback), {
      code: getApiCode(error),
      status,
    });
  }
}

/** `GET /users/me/approval-capabilities` — hỏi BE, không suy ra từ mã quyền. */
export const fetchApprovalCapabilities = (): Promise<ApprovalCapabilities> =>
  request(
    () => apiClient.get<ApprovalCapabilities>('/users/me/approval-capabilities'),
    MSG_APPROVAL.LOAD_ERROR,
  );

/** `GET /users/me/approval-inbox?resignationStatus=` — gộp ba loại việc chờ duyệt. */
export const fetchApprovalInbox = (resignationStatus = 'PENDING'): Promise<ApprovalInbox> =>
  request(async () => {
    const { data } = await apiClient.get<{
      transfers?: TransferRequestItem[] | null;
      resignations?: ResignationRequestItem[] | null;
      classLifecycle?: ClassLifecycleItem[] | null;
      total?: number;
    }>('/users/me/approval-inbox', { params: { resignationStatus } });
    return {
      data: {
        transfers: data.transfers ?? [],
        resignations: data.resignations ?? [],
        classLifecycle: data.classLifecycle ?? [],
        total: data.total ?? 0,
      },
    };
  }, MSG_APPROVAL.LOAD_ERROR);

/** `POST /transfer-requests/{id}/steps/{step}/approve`. */
export const approveTransferStep = (id: string, step: string, note?: string) =>
  request(
    () =>
      apiClient.post<TransferRequestItem>(
        `/transfer-requests/${encodeURIComponent(id)}/steps/${encodeURIComponent(step)}/approve`,
        { note: note?.trim() || null },
      ),
    MSG_APPROVAL.DECIDE_ERROR,
  );

/** `POST /transfer-requests/{id}/steps/{step}/reject`. */
export const rejectTransferStep = (id: string, step: string, note: string) =>
  request(
    () =>
      apiClient.post<TransferRequestItem>(
        `/transfer-requests/${encodeURIComponent(id)}/steps/${encodeURIComponent(step)}/reject`,
        { note },
      ),
    MSG_APPROVAL.DECIDE_ERROR,
  );

/** `POST /departments/{d}/resignation-requests/{id}/approve`. */
export const approveResignation = (departmentId: string, id: string, note?: string) =>
  request(
    () =>
      apiClient.post<ResignationRequestItem>(
        `/departments/${encodeURIComponent(departmentId)}/resignation-requests/${encodeURIComponent(id)}/approve`,
        { note: note?.trim() || null },
      ),
    MSG_APPROVAL.DECIDE_ERROR,
  );

/** `POST /departments/{d}/resignation-requests/{id}/reject`. */
export const rejectResignation = (departmentId: string, id: string, note: string) =>
  request(
    () =>
      apiClient.post<ResignationRequestItem>(
        `/departments/${encodeURIComponent(departmentId)}/resignation-requests/${encodeURIComponent(id)}/reject`,
        { note },
      ),
    MSG_APPROVAL.DECIDE_ERROR,
  );

/** `POST /api/classes/{id}/close-requests/approve`. */
export const approveClassClose = (classId: string) =>
  request(
    () => apiClient.post(`/api/classes/${encodeURIComponent(classId)}/close-requests/approve`),
    MSG_APPROVAL.DECIDE_ERROR,
  );

/** `POST /api/classes/{id}/close-requests/reject`. */
export const rejectClassClose = (classId: string, reason: string) =>
  request(
    () =>
      apiClient.post(`/api/classes/${encodeURIComponent(classId)}/close-requests/reject`, {
        reason,
      }),
    MSG_APPROVAL.DECIDE_ERROR,
  );

/** `POST /api/classes/{id}/cancel-requests/approve`. */
export const approveClassCancel = (classId: string) =>
  request(
    () => apiClient.post(`/api/classes/${encodeURIComponent(classId)}/cancel-requests/approve`),
    MSG_APPROVAL.DECIDE_ERROR,
  );

/** `POST /api/classes/{id}/cancel-requests/reject`. */
export const rejectClassCancel = (classId: string, reason: string) =>
  request(
    () =>
      apiClient.post(`/api/classes/${encodeURIComponent(classId)}/cancel-requests/reject`, {
        reason,
      }),
    MSG_APPROVAL.DECIDE_ERROR,
  );

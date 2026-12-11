import { apiClient } from '../../lib/api';
import { getApiCode } from '../platform/errorCodes';
import { isVietnameseText } from '../platform/vietnameseText';
import { FACILITY_ERROR_MESSAGES, MSG_FACILITY } from './facilityMessages';
import type {
  Equipment,
  EquipmentHistoryEntry,
  EquipmentPayload,
  FacilityAssignee,
  FacilityIssue,
  FacilityIssueQuery,
  IssueReportPayload,
  Room,
  RoomPayload,
} from './types';

/** Lỗi Facility đã chuẩn hoá: mã lỗi luôn là CHUỖI (xem `getApiCode`). */
export class FacilityApiError extends Error {
  readonly code?: string;
  readonly status?: number;

  constructor(message: string, options: { code?: string; status?: number } = {}) {
    super(message);
    this.name = 'FacilityApiError';
    this.code = options.code;
    this.status = options.status;
  }
}

interface ErrorInfo {
  code?: string;
  status?: number;
  message: string;
}

function errorInfo(error: unknown): ErrorInfo {
  const response = (error as { response?: { status?: number; data?: { message?: unknown } } } | null)
    ?.response;
  const raw = response?.data?.message;
  return {
    code: getApiCode(error),
    status: response?.status,
    message: typeof raw === 'string' ? raw.trim() : '',
  };
}

function vietnameseMessage(info: ErrorInfo): string {
  if (info.code && FACILITY_ERROR_MESSAGES[info.code]) {
    return FACILITY_ERROR_MESSAGES[info.code];
  }
  // Chỉ nhận message BE khi đã là tiếng Việt; message kỹ thuật tiếng Anh
  // ("Invalid request", "... must not be null") rơi xuống câu tiếng Việt.
  if (info.message && isVietnameseText(info.message)) return info.message;
  if (info.status === undefined) return MSG_FACILITY.NETWORK_ERROR;
  if (info.status === 401) return MSG_FACILITY.SESSION_EXPIRED;
  if (info.status === 403) return MSG_FACILITY.FORBIDDEN;
  return MSG_FACILITY.SAVE_FAILED;
}

function toFacilityApiError(error: unknown): FacilityApiError {
  const info = errorInfo(error);
  return new FacilityApiError(vietnameseMessage(info), { code: info.code, status: info.status });
}

async function request<T>(fn: () => Promise<{ data: T }>): Promise<T> {
  try {
    const { data } = await fn();
    return data;
  } catch (error) {
    throw toFacilityApiError(error);
  }
}

/** Câu lỗi hiển thị cho người dùng cuối (đã là tiếng Việt). */
export function facilityErrorMessage(error: unknown): string {
  if (error instanceof FacilityApiError) return error.message;
  return vietnameseMessage(errorInfo(error));
}

/**
 * Mọi route đều nằm dưới `/api/departments/{departmentId}/facilities/**`.
 * Không dùng `/internal/rooms`, `/outbox/**` hay host cứng — Vite proxy `/api`.
 */
const facilityPath = (departmentId: string) =>
  `/api/departments/${encodeURIComponent(departmentId)}/facilities`;

/* ── Phòng học ────────────────────────────────────────────────────────────── */

export const fetchRooms = (departmentId: string): Promise<Room[]> =>
  request(() => apiClient.get<Room[]>(`${facilityPath(departmentId)}/rooms`));

export const createRoom = (departmentId: string, payload: RoomPayload): Promise<Room> =>
  request(() => apiClient.post<Room>(`${facilityPath(departmentId)}/rooms`, payload));

export const updateRoom = (
  departmentId: string,
  roomId: string,
  payload: RoomPayload,
): Promise<Room> =>
  request(() =>
    apiClient.put<Room>(
      `${facilityPath(departmentId)}/rooms/${encodeURIComponent(roomId)}`,
      payload,
    ),
  );

export const deleteRoom = (departmentId: string, roomId: string): Promise<void> =>
  request(() =>
    apiClient.delete(`${facilityPath(departmentId)}/rooms/${encodeURIComponent(roomId)}`),
  ).then(() => undefined);

/* ── Thiết bị ─────────────────────────────────────────────────────────────── */

/**
 * Danh sách thiết bị. Truyền bộ lọc để tìm theo tên/mã, theo trạng thái, theo
 * phòng; `includeDeleted` để xem lại thiết bị đã vô hiệu hoá.
 */
export const fetchEquipment = (
  departmentId: string,
  filters: { q?: string; status?: string; roomId?: string; includeDeleted?: boolean } = {},
): Promise<Equipment[]> =>
  request(() =>
    apiClient.get<Equipment[]>(`${facilityPath(departmentId)}/equipment`, {
      params: {
        q: filters.q || undefined,
        status: filters.status || undefined,
        roomId: filters.roomId || undefined,
        includeDeleted: filters.includeDeleted ? true : undefined,
      },
    }),
  );

export const createEquipment = (
  departmentId: string,
  payload: EquipmentPayload,
): Promise<Equipment> =>
  request(() => apiClient.post<Equipment>(`${facilityPath(departmentId)}/equipment`, payload));

export const updateEquipment = (
  departmentId: string,
  equipmentId: string,
  payload: EquipmentPayload,
): Promise<Equipment> =>
  request(() =>
    apiClient.put<Equipment>(
      `${facilityPath(departmentId)}/equipment/${encodeURIComponent(equipmentId)}`,
      payload,
    ),
  );

export const deleteEquipment = (departmentId: string, equipmentId: string): Promise<void> =>
  request(() =>
    apiClient.delete(
      `${facilityPath(departmentId)}/equipment/${encodeURIComponent(equipmentId)}`,
    ),
  ).then(() => undefined);

/** Khôi phục thiết bị đã vô hiệu hoá (BR-04: không xoá cứng dữ liệu đã phát sinh). */
export const restoreEquipment = (
  departmentId: string,
  equipmentId: string,
): Promise<Equipment> =>
  request(() =>
    apiClient.post<Equipment>(
      `${facilityPath(departmentId)}/equipment/${encodeURIComponent(equipmentId)}/restore`,
    ),
  );

/** Lịch sử đổi trạng thái của thiết bị, mới nhất trước. */
export const fetchEquipmentHistory = (
  departmentId: string,
  equipmentId: string,
): Promise<EquipmentHistoryEntry[]> =>
  request(() =>
    apiClient.get<EquipmentHistoryEntry[]>(
      `${facilityPath(departmentId)}/equipment/${encodeURIComponent(equipmentId)}/history`,
    ),
  );

/* ── Sự cố ────────────────────────────────────────────────────────────────── */

export const fetchFacilityIssues = ({
  departmentId,
  status,
  assignee,
}: FacilityIssueQuery): Promise<FacilityIssue[]> =>
  request(() =>
    apiClient.get<FacilityIssue[]>(`${facilityPath(departmentId)}/issues`, {
      params: { status, assignee },
    }),
  );

export const reportFacilityIssue = (
  departmentId: string,
  payload: IssueReportPayload,
): Promise<FacilityIssue> =>
  request(() => apiClient.post<FacilityIssue>(`${facilityPath(departmentId)}/issues`, payload));

/** Xử lý sự cố là POST .../resolve — KHÔNG phải PUT/PATCH. */
export const resolveFacilityIssue = (
  departmentId: string,
  issueId: string,
): Promise<FacilityIssue> =>
  request(() =>
    apiClient.post<FacilityIssue>(
      `${facilityPath(departmentId)}/issues/${encodeURIComponent(issueId)}/resolve`,
    ),
  );

/** Người có thể được phân công xử lý sự cố (nhân viên phòng ban có quyền xử lý). */
export const fetchIssueAssignees = (departmentId: string): Promise<FacilityAssignee[]> =>
  request(() =>
    apiClient.get<FacilityAssignee[]>(`${facilityPath(departmentId)}/issue-assignees`),
  );

/** Phân công người xử lý; BE kiểm người đó có quyền xử lý trong phòng ban. */
export const assignFacilityIssue = (
  departmentId: string,
  issueId: string,
  userId: string,
): Promise<FacilityIssue> =>
  request(() =>
    apiClient.post<FacilityIssue>(
      `${facilityPath(departmentId)}/issues/${encodeURIComponent(issueId)}/assign`,
      { userId },
    ),
  );

/** Tải 1 ảnh cho sự cố (JPG/PNG/WEBP ≤ 5 MB); BE trả sự cố kèm `photoUrl`. */
export const uploadIssuePhoto = (
  departmentId: string,
  issueId: string,
  file: File,
): Promise<FacilityIssue> => {
  const body = new FormData();
  body.append('file', file);
  return request(() =>
    apiClient.post<FacilityIssue>(
      `${facilityPath(departmentId)}/issues/${encodeURIComponent(issueId)}/photo`,
      body,
    ),
  );
};

/* ── Tự phục vụ cho học sinh ───────────────────────────────────────────────── */

/** Học sinh chỉ thấy phòng/thiết bị của lớp mình và sự cố do chính mình báo. */
const studentPath = '/api/my/facility-issues';

export const fetchMyRooms = (): Promise<Room[]> =>
  request(() => apiClient.get<Room[]>(`${studentPath}/rooms`));

export const fetchMyEquipment = (roomId?: string): Promise<Equipment[]> =>
  request(() =>
    apiClient.get<Equipment[]>(`${studentPath}/equipment`, {
      params: { roomId: roomId || undefined },
    }),
  );

export const fetchMyIssues = (): Promise<FacilityIssue[]> =>
  request(() => apiClient.get<FacilityIssue[]>(studentPath));

export const reportMyIssue = (payload: IssueReportPayload): Promise<FacilityIssue> =>
  request(() => apiClient.post<FacilityIssue>(studentPath, payload));

export const uploadMyIssuePhoto = (issueId: string, file: File): Promise<FacilityIssue> => {
  const body = new FormData();
  body.append('file', file);
  return request(() =>
    apiClient.post<FacilityIssue>(
      `${studentPath}/${encodeURIComponent(issueId)}/photo`,
      body,
    ),
  );
};

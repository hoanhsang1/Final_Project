import { apiClient } from '../../lib/api';
import { getApiCode } from '../platform/errorCodes';

/**
 * Quyền **hiệu lực** của chính người đang đăng nhập, do BE tổng hợp từ
 * role + vị trí + quyền phòng ban + uỷ quyền (`EffectivePermissionController`).
 *
 * Khác `authStore.permissions`: store giữ quyền trong JWT (dùng để ẩn/hiện menu),
 * còn ở đây là kết quả BE chốt tại thời điểm gọi, kèm **phạm vi** của từng quyền.
 */
export interface EffectivePermissions {
  userId: string;
  orgId: string;
  departmentId: string | null;
  permissions: string[];
  /** `permissionScopes[code]` = các phạm vi như `ORGANIZATION`, `DEPARTMENT:...`. */
  permissionScopes: Record<string, string[]>;
  delegatedPermissions: string[];
}

export class EffectivePermissionsApiError extends Error {
  readonly code?: string;
  readonly status?: number;

  constructor(message: string, options: { code?: string; status?: number } = {}) {
    super(message);
    this.name = 'EffectivePermissionsApiError';
    this.code = options.code;
    this.status = options.status;
  }
}

export const MSG_EFFECTIVE_PERMISSIONS = {
  TITLE: 'Quyền hiệu lực của tôi',
  DESCRIPTION:
    'Danh sách quyền BE đang thực sự áp cho bạn, gồm quyền từ vai trò, phòng ban và quyền được uỷ quyền.',
  LOADING: 'Đang tải quyền hiệu lực…',
  LOAD_ERROR: 'Không tải được quyền hiệu lực.',
  RETRY: 'Thử lại',
  EMPTY: 'Tài khoản chưa được gán quyền nào. Liên hệ quản trị viên tổ chức để được cấp quyền.',
  SEARCH_LABEL: 'Tìm theo công việc',
  SEARCH_PLACEHOLDER: 'Ví dụ: lớp học, lịch',
  COL_CODE: 'Bạn được làm gì',
  COL_GROUP: 'Nhóm công việc',
  COL_SCOPE: 'Phạm vi',
  COL_DELEGATED: 'Uỷ quyền',
  NO_RESULT: 'Không có quyền nào khớp từ khoá đã nhập.',
  DEPARTMENT: 'Phòng ban',
  /** Không in UUID ra giao diện: người dùng chỉ cần biết mình đang ở phòng ban nào. */
  DEPARTMENT_SELF: 'Phòng ban của bạn (quyền áp trong phòng ban này)',
  NO_DEPARTMENT: 'Không thuộc phòng ban (quyền áp cho toàn tổ chức)',
  TOTAL: 'Tổng số quyền',
  DELEGATED_ON: 'Có',
  DELEGATED_OFF: '—',
  SCOPE_ORGANIZATION: 'Toàn tổ chức',
  SCOPE_DEPARTMENT: 'Phòng ban',
  REFRESH: 'Tải lại',
  NOTE:
    'Đây là quyền dùng để chặn ở BE. Menu trên giao diện có thể ẩn bớt mục, nhưng không cấp thêm quyền.',
} as const;

function messageFor(error: unknown): string {
  const status = (error as { response?: { status?: number } } | null)?.response?.status;
  const code = getApiCode(error);
  if (code === 'UNAUTHENTICATED' || status === 401) return 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.';
  if (code === 'FORBIDDEN' || status === 403) return 'Bạn không có quyền xem thông tin này.';
  if (status === undefined) return MSG_EFFECTIVE_PERMISSIONS.LOAD_ERROR;
  return 'Máy chủ trả lỗi khi tải quyền hiệu lực. Vui lòng thử lại.';
}

export function effectivePermissionsErrorMessage(error: unknown): string {
  if (error instanceof EffectivePermissionsApiError) return error.message;
  return messageFor(error);
}

/** `GET /users/me/permissions` (gateway bỏ tiền tố `/api`). */
export async function fetchEffectivePermissions(): Promise<EffectivePermissions> {
  try {
    const { data } = await apiClient.get<{
      userId: string;
      orgId: string;
      departmentId: string | null;
      permissions: string[] | null;
      permissionScopes: Record<string, string[]> | null;
      delegatedPermissions: string[] | null;
    }>('/users/me/permissions');
    return {
      userId: data.userId,
      orgId: data.orgId,
      departmentId: data.departmentId ?? null,
      permissions: data.permissions ?? [],
      permissionScopes: data.permissionScopes ?? {},
      delegatedPermissions: data.delegatedPermissions ?? [],
    };
  } catch (error) {
    const status = (error as { response?: { status?: number } } | null)?.response?.status;
    throw new EffectivePermissionsApiError(messageFor(error), {
      code: getApiCode(error),
      status,
    });
  }
}

/** Nhóm quyền = phần trước dấu chấm (`schedule.create` → `schedule`). */
export function permissionGroup(code: string): string {
  const index = code.indexOf('.');
  return index === -1 ? code : code.slice(0, index);
}

/**
 * Tên nhóm quyền bằng tiếng Việt.
 *
 * Người dùng là giáo vụ/chủ tổ chức, không đọc `schedule`/`facility` — nhóm phải
 * là tên công việc. Mã lạ (BE thêm quyền mới) rơi vào "Công việc khác".
 */
const GROUP_LABELS: Record<string, string> = {
  class: 'Lớp học',
  curriculum: 'Chương trình đào tạo',
  schedule: 'Lịch đào tạo',
  student: 'Học sinh',
  subject: 'Môn học',
  teacher: 'Giáo viên',
  employee: 'Nhân sự',
  department: 'Phòng ban',
  position: 'Chức vụ',
  facility: 'Cơ sở vật chất',
  org: 'Nhật ký tổ chức',
};

export function permissionGroupLabel(code: string): string {
  return GROUP_LABELS[permissionGroup(code)] ?? 'Công việc khác';
}

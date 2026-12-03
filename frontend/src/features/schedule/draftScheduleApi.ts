import { apiClient } from '../../lib/api';
import { getApiCode } from '../platform/errorCodes';

/**
 * Lịch nháp của phòng ban (`ScheduleDraftController`).
 *
 * Nháp là **bản ghi bền** trong CSDL: tạo một lần, xem theo tuần, sửa tay từng buổi,
 * rồi mới xác nhận để ghi `session`. Không có endpoint nào khác ghi buổi học.
 * Quyền đọc `schedule.view`, quyền ghi `schedule.create` — kiểm theo phòng ban.
 */
export interface DraftSummary {
  id: string;
  status: string;
  departmentId: string;
  classIds: string[];
  dateFrom: string;
  dateTo: string;
  itemCount: number;
  unscheduledCount: number;
  exceptionCount: number;
  createdAt: string;
  confirmedAt: string | null;
}

export interface DraftItem {
  id: string;
  classId: string;
  subjectId: string;
  subjectName: string;
  teacherId: string | null;
  teacherName: string | null;
  roomId: string | null;
  roomCode: string | null;
  startTime: string;
  endTime: string;
  date: string;
  periods: number[];
  weekNo: number;
  exception: boolean;
  exceptionType: string | null;
  exceptionReason: string | null;
  manualEdit: boolean;
}

export interface DraftUnscheduled {
  id: string;
  classId: string;
  subjectId: string;
  sessionNo: number | null;
  reason: string;
}

export interface DraftDetail extends DraftSummary {
  week: number;
  totalWeeks: number;
  items: DraftItem[];
  unscheduled: DraftUnscheduled[];
  totalItems: number;
  complete: boolean;
  steps: number;
  elapsedMillis: number;
}

export interface DraftCreatePayload {
  classIds: string[];
  dateFrom: string;
  dateTo: string;
  sessionDays?: number[];
}

/** `null` = giữ nguyên trường đó (hợp đồng PATCH của BE). */
export interface DraftItemPatch {
  roomId?: string | null;
  startTime?: string;
  endTime?: string;
  teacherId?: string | null;
}

export interface DraftConfirmResult {
  created: number;
  failed: { itemId: string; classId: string; subjectName: string; reason: string }[];
}

export const MSG_DRAFT = {
  TITLE: 'Nhập lịch',
  DESCRIPTION:
    'Xếp các buổi vào bảng của tuần tại đây, xem lại cho gọn rồi bấm Xác nhận — lúc đó buổi học mới vào lịch chính thức. Chưa xác nhận thì lịch chính thức không đổi.',
  BREADCRUMB: 'Lịch đào tạo',
  DEPARTMENT_LABEL: 'Phòng ban',
  DEPARTMENT_HELP: 'Bảng nhập lịch của phòng ban bạn phụ trách.',
  NEED_DEPARTMENT:
    'Tài khoản của bạn chưa thuộc phòng ban nào nên chưa xem được nháp lịch. Liên hệ quản trị viên tổ chức để được xếp vào phòng ban.',
  LOADING: 'Đang tải nháp lịch…',
  LOAD_ERROR: 'Không tải được nháp lịch.',
  RETRY: 'Thử lại',
  CREATE: 'Tạo nháp',
  CREATE_TITLE: 'Tạo nháp lịch',
  CREATE_HELP: 'Chọn lớp và khoảng ngày; khung giờ lấy từ cấu hình tiết của tổ chức.',
  CLASS_LABEL: 'Lớp',
  DATE_LABEL: 'Khoảng ngày',
  DAYS_LABEL: 'Ngày học trong tuần',
  CREATE_SUBMIT: 'Tạo nháp',
  CREATED: 'Đã tạo nháp lịch.',
  CREATE_ERROR: 'Không tạo được nháp lịch.',
  REQUIRED_CLASS: 'Chọn ít nhất một lớp.',
  REQUIRED_DATE: 'Chọn khoảng ngày.',
  EMPTY: 'Phòng ban chưa có nháp lịch nào. Tạo nháp đầu tiên để xếp lịch.',
  COL_STATUS: 'Trạng thái',
  COL_CLASSES: 'Lớp',
  COL_RANGE: 'Khoảng ngày',
  COL_ITEMS: 'Buổi',
  COL_UNSCHEDULED: 'Chưa xếp',
  COL_CREATED: 'Tạo lúc',
  COL_ACTIONS: 'Thao tác',
  VIEW: 'Xem tuần',
  CONFIRM: 'Xác nhận',
  DISCARD: 'Bỏ nháp',
  CLOSE: 'Đóng',
  WEEK_PREV: 'Tuần trước',
  WEEK_NEXT: 'Tuần sau',
  WEEK_OF: (week: number, total: number) => `Tuần ${week}/${total}`,
  DETAIL_TITLE: 'Lưới tuần của nháp',
  ITEMS_EMPTY: 'Tuần này chưa có buổi nào.',
  UNSCHEDULED_TITLE: 'Buổi chưa xếp được',
  UNSCHEDULED_EMPTY: 'Không còn buổi nào bị bỏ lại.',
  EDIT_ITEM: 'Sửa buổi',
  EDIT_TITLE: 'Sửa tay một buổi',
  EDIT_ROOM: 'Phòng',
  EDIT_TEACHER: 'Giáo viên',
  EDIT_ROOM_PLACEHOLDER: 'Chọn phòng',
  EDIT_TEACHER_PLACEHOLDER: 'Chọn giáo viên',
  TEACHER_FROM_ASSIGNABLE:
    'Danh sách giáo viên lấy từ những người đang được phân công giảng dạy.',
  EDIT_HELP: 'Chọn phòng hoặc giáo viên cho buổi này.',
  SAVE_EDIT: 'Lưu buổi',
  EDIT_SAVED: 'Đã lưu thay đổi cho buổi này.',
  EDIT_ERROR: 'Không lưu được thay đổi của buổi.',
  CONFIRM_TITLE: 'Xác nhận nháp lịch?',
  CONFIRM_BODY:
    'Xác nhận sẽ ghi toàn bộ buổi trong nháp thành buổi học thật. Nếu có buổi bị trùng, cả lần xác nhận bị huỷ (không ghi một phần).',
  CONFIRM_OK: 'Xác nhận',
  CONFIRM_EMPTY: 'Nháp này không còn buổi nào để xác nhận.',
  CONFIRM_DONE: (created: number) => `Đã ghi ${created} buổi học.`,
  CONFIRM_FAILED_TITLE: 'Không xác nhận được — chưa ghi buổi nào',
  DISCARD_TITLE: 'Bỏ nháp lịch?',
  DISCARD_BODY: 'Nháp bị bỏ sẽ không còn dùng được. Buổi học thật không bị ảnh hưởng.',
  DISCARD_OK: 'Bỏ nháp',
  DISCARDED: 'Đã bỏ nháp lịch.',
  DISCARD_ERROR: 'Không bỏ được nháp lịch.',
  NO_PERMISSION: 'Bạn không có quyền xem lịch nháp của phòng ban này.',
  ROW_ACTION: 'Thao tác cho nháp',
  LOADING_DETAIL: 'Đang tải chi tiết nháp…',
  DETAIL_ERROR: 'Không tải được chi tiết nháp.',
  COL_DATE: 'Ngày',
  COL_SUBJECT: 'Môn',
  COL_CLASS: 'Lớp',
  COL_TEACHER: 'Giáo viên',
  COL_ROOM: 'Phòng',
  COL_PERIODS: 'Tiết',
  COL_EXCEPTION: 'Bất thường',
  NO_TEACHER: 'Chưa gán',
  NO_ROOM: 'Chưa xếp phòng',
  MANUAL_TAG: 'Sửa tay',
} as const;

export const DRAFT_STATUS_LABEL: Record<string, string> = {
  DRAFT: 'Nháp',
  CONFIRMED: 'Đã xác nhận',
  DISCARDED: 'Đã bỏ',
  FAILED: 'Lỗi khi xác nhận',
};

/** Lỗi 409 khi xác nhận: BE rollback toàn bộ và trả danh sách buổi lỗi. */
export class DraftConfirmConflictError extends Error {
  readonly failed: DraftConfirmResult['failed'];

  constructor(failed: DraftConfirmResult['failed']) {
    super(MSG_DRAFT.CONFIRM_FAILED_TITLE);
    this.name = 'DraftConfirmConflictError';
    this.failed = failed;
  }
}

export class DraftApiError extends Error {
  readonly code?: string;
  readonly status?: number;

  constructor(message: string, options: { code?: string; status?: number } = {}) {
    super(message);
    this.name = 'DraftApiError';
    this.code = options.code;
    this.status = options.status;
  }
}

const ERROR_TEXT: Record<string, string> = {
  VALIDATION_ERROR: 'Dữ liệu chưa hợp lệ. Kiểm tra lại lớp và khoảng ngày.',
  MODULE_NOT_ENABLED: 'Module quản lý lịch chưa được bật cho tổ chức.',
  NOT_FOUND: 'Không tìm thấy nháp lịch này.',
  DRAFT_NOT_EDITABLE: 'Nháp đã xác nhận hoặc đã bỏ nên không sửa được nữa.',
  FORBIDDEN: MSG_DRAFT.NO_PERMISSION,
};

function messageFor(error: unknown, fallback: string): string {
  const status = (error as { response?: { status?: number } } | null)?.response?.status;
  const code = getApiCode(error);
  if (code && ERROR_TEXT[code]) return ERROR_TEXT[code];
  if (status === 401) return 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.';
  if (status === 403) return MSG_DRAFT.NO_PERMISSION;
  if (status === 404) return ERROR_TEXT.NOT_FOUND;
  if (status === 409) return 'Dữ liệu vừa bị thay đổi. Tải lại rồi thử tiếp.';
  return fallback;
}

export function draftErrorMessage(error: unknown, fallback: string = MSG_DRAFT.LOAD_ERROR): string {
  if (error instanceof DraftApiError || error instanceof DraftConfirmConflictError) {
    return error.message;
  }
  return messageFor(error, fallback);
}

const draftsPath = (departmentId: string) =>
  `/api/departments/${encodeURIComponent(departmentId)}/schedules/drafts`;

async function request<T>(
  fn: () => Promise<{ data: T }>,
  fallback: string,
): Promise<T> {
  try {
    const { data } = await fn();
    return data;
  } catch (error) {
    const status = (error as { response?: { status?: number } } | null)?.response?.status;
    throw new DraftApiError(messageFor(error, fallback), { code: getApiCode(error), status });
  }
}

/** `POST .../drafts` — tạo nháp cho nhiều lớp trong một khoảng ngày. */
export const createDraft = (
  departmentId: string,
  payload: DraftCreatePayload,
): Promise<DraftDetail> =>
  request(() => apiClient.post<DraftDetail>(draftsPath(departmentId), payload), MSG_DRAFT.CREATE_ERROR);

/** `GET .../drafts?status=` — danh sách nháp của phòng ban. */
export const fetchDrafts = (departmentId: string, status?: string): Promise<DraftSummary[]> =>
  request(
    () =>
      apiClient.get<DraftSummary[]>(draftsPath(departmentId), {
        params: status ? { status } : undefined,
      }),
    MSG_DRAFT.LOAD_ERROR,
  );

/** `GET .../drafts/{id}?week=` — chi tiết lưới tuần. */
export const fetchDraft = (
  departmentId: string,
  draftId: string,
  week = 1,
): Promise<DraftDetail> =>
  request(
    () => apiClient.get<DraftDetail>(`${draftsPath(departmentId)}/${encodeURIComponent(draftId)}`, {
      params: { week },
    }),
    MSG_DRAFT.DETAIL_ERROR,
  );

/** `PATCH .../drafts/{id}/items/{itemId}` — sửa tay một buổi. */
export const patchDraftItem = (
  departmentId: string,
  draftId: string,
  itemId: string,
  payload: DraftItemPatch,
): Promise<DraftItem> =>
  request(
    () =>
      apiClient.patch<DraftItem>(
        `${draftsPath(departmentId)}/${encodeURIComponent(draftId)}/items/${encodeURIComponent(itemId)}`,
        payload,
      ),
    MSG_DRAFT.EDIT_ERROR,
  );

/**
 * `POST .../drafts/{id}/confirm` — ghi toàn bộ buổi học.
 * 409 = BE rollback và trả danh sách buổi lỗi; ném `DraftConfirmConflictError`.
 */
export async function confirmDraft(
  departmentId: string,
  draftId: string,
): Promise<DraftConfirmResult> {
  try {
    const { data } = await apiClient.post<DraftConfirmResult>(
      `${draftsPath(departmentId)}/${encodeURIComponent(draftId)}/confirm`,
    );
    return { created: data.created ?? 0, failed: data.failed ?? [] };
  } catch (error) {
    const response = (
      error as { response?: { status?: number; data?: DraftConfirmResult } } | null
    )?.response;
    if (response?.status === 409) {
      throw new DraftConfirmConflictError(response.data?.failed ?? []);
    }
    throw new DraftApiError(messageFor(error, MSG_DRAFT.CONFIRM_FAILED_TITLE), {
      code: getApiCode(error),
      status: response?.status,
    });
  }
}

/** `DELETE .../drafts/{id}` — bỏ nháp (không đụng buổi học thật). */
export async function discardDraft(departmentId: string, draftId: string): Promise<void> {
  await request(
    () =>
      apiClient.delete<void>(
        `${draftsPath(departmentId)}/${encodeURIComponent(draftId)}`,
      ),
    MSG_DRAFT.DISCARD_ERROR,
  );
}

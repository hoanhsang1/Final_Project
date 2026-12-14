import { apiClient } from '../../lib/api';
import type {
  AccountCreatePayload,
  AccountItem,
  AccountListQuery,
  AuditLogItem,
  AuditLogQuery,
  OrganizationDetail,
  OrganizationListItem,
  OrganizationListQuery,
  OrganizationOption,
  PageResponse,
  PendingOrganization,
} from './types';

/**
 * Lỗi gọi API quản trị — giữ lại HTTP status để UI chọn đúng câu chữ tiếng Việt
 * (409 → "đã được xử lý", 404 → "không tìm thấy", lỗi khác → "không lưu được…").
 *
 * `NFR-REL-001`: lỗi/timeout KHÔNG được hiện thành công → mọi nhánh lỗi đều
 * dùng `status` để rơi vào nhánh báo lỗi, không bao giờ rơi vào nhánh thành công.
 *
 * ⚠️ Phân biệt 404: endpoint dạng **collection** (list, options, audit-logs) trả 404
 * = BE **chưa làm** endpoint → UI hiện "Tính năng đang chờ backend". Endpoint dạng
 * **item** (`/{id}`) trả 404 = không tìm thấy đối tượng → hiện màn 404. Xem đặc tả §4.5.
 */
export class AdminApiError extends Error {
  /** HTTP status (400/403/404/409/...) hoặc `null` khi lỗi mạng / timeout. */
  readonly status: number | null;

  constructor(message: string, status: number | null) {
    super(message);
    this.name = 'AdminApiError';
    this.status = status;
  }
}

/**
 * Chuẩn hoá thông điệp lỗi từ BE thành tiếng Việt dễ hiểu cho người dùng.
 * BE có thể trả message tiếng Anh/kỹ thuật — không hiển thị thẳng cho người dùng cuối.
 */
function normalizeServerMessage(message: string, status: number | null): string {
  // Đã là tiếng Việt (có dấu) → giữ nguyên.
  if (/[àáảãạăâđêôơư]/i.test(message)) {
    return message;
  }

  // Một số mã/câu tiếng Anh đã biết → dịch thân thiện.
  const known: Record<string, string> = {
    'Invalid username or password': 'Sai tên đăng nhập hoặc mật khẩu.',
    'Organization not found': 'Không tìm thấy tổ chức.',
    'Account not found': 'Không tìm thấy tài khoản.',
  };
  if (known[message]) {
    return known[message];
  }

  // Fallback theo mã trạng thái để tránh lộ chi tiết kỹ thuật.
  if (status === 401) return 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.';
  if (status === 403) return 'Bạn không có quyền thực hiện thao tác này.';
  if (status === 404) return 'Không tìm thấy dữ liệu yêu cầu.';
  if (status === 409) return 'Dữ liệu đã được thay đổi. Vui lòng tải lại và thử lại.';
  if (status !== null && status >= 500) {
    return 'Hệ thống đang gặp sự cố. Vui lòng thử lại sau ít phút.';
  }
  return 'Không thể thực hiện thao tác lúc này. Vui lòng thử lại.';
}

/** Chuyển lỗi axios về `AdminApiError` để caller đọc được `status`. */
function toAdminError(error: unknown): AdminApiError {
  const err = error as {
    response?: { status?: number; data?: { message?: string } | null };
    request?: unknown;
  };
  const status = err?.response?.status ?? null;
  const serverMessage = err?.response?.data?.message;
  if (typeof serverMessage === 'string' && serverMessage.length > 0) {
    return new AdminApiError(normalizeServerMessage(serverMessage, status), status);
  }
  // Không có response → lỗi mạng / không kết nối được máy chủ / timeout.
  if (err?.request) {
    return new AdminApiError('Không kết nối được máy chủ. Vui lòng kiểm tra kết nối và thử lại.', status);
  }
  return new AdminApiError('Đã xảy ra lỗi. Vui lòng thử lại.', status);
}

/**
 * Danh sách tổ chức đang chờ duyệt — `GET /api/v1/organizations/pending`.
 *
 * Auth: `SUPER_ADMIN`. Thành công 200 trả mảng PHẲNG (không bọc ApiResponse).
 * BE đã sắp xếp theo tên (`ORDER BY o.name`) — FE không cần sắp xếp lại.
 */
export async function fetchPendingOrganizations(): Promise<PendingOrganization[]> {
  try {
    const { data } = await apiClient.get<PendingOrganization[]>('/api/v1/organizations/pending');
    return data;
  } catch (error) {
    throw toAdminError(error);
  }
}

/**
 * Chi tiết tổ chức — `GET /api/v1/organizations/{id}`.
 *
 * Thành công 200 trả `{ organization, owners, modules }`.
 * 404 khi không có tổ chức (`Organization not found`).
 */
export async function fetchOrganizationDetail(orgId: string): Promise<OrganizationDetail> {
  try {
    const { data } = await apiClient.get<OrganizationDetail>(`/api/v1/organizations/${orgId}`);
    return data;
  } catch (error) {
    throw toAdminError(error);
  }
}

/**
 * Duyệt tổ chức — `PATCH /api/v1/organizations/{id}/approve`.
 *
 * Body `{ notifyEmail?: boolean }` (`D-27`) — BE gửi email cho chủ tổ chức.
 * Thành công 204 (không body). 409 khi tổ chức đã được xử lý.
 *
 * ⚠️ BE hiện **chưa** đọc body này (`D-05` + `D-27`) — vẫn trả 204.
 * FE gửi đúng contract để sẵn sàng khi Sang sửa.
 */
export async function approveOrganization(orgId: string, notifyEmail = true): Promise<void> {
  try {
    await apiClient.patch(`/api/v1/organizations/${orgId}/approve`, { notifyEmail });
  } catch (error) {
    throw toAdminError(error);
  }
}

/**
 * Từ chối tổ chức — `PATCH /api/v1/organizations/{id}/reject`.
 *
 * Body `{ "reason": "...", notifyEmail? }` — `reason` BẮT BUỘC, ≤ 500 ký tự sau trim (`Q-14`).
 *
 * ⚠️ BE hiện **chưa** nhận body này (`D-05`) — sẽ bỏ qua và vẫn trả 204.
 * FE vẫn gửi đúng contract để sẵn sàng khi Sang sửa; FE tự chặn lý do rỗng
 * ở phía trình duyệt nên không chạm nhánh lỗi 500 của `D-01`.
 */
export async function rejectOrganization(
  orgId: string,
  reason: string,
  notifyEmail = true,
): Promise<void> {
  try {
    await apiClient.patch(`/api/v1/organizations/${orgId}/reject`, { reason, notifyEmail });
  } catch (error) {
    throw toAdminError(error);
  }
}

/**
 * Cập nhật cấu hình module của tổ chức — `PUT /api/v1/organizations/{id}/modules`.
 *
 * ⚠️ Endpoint CHƯA có ở BE (`D-16`) — đây là hợp đồng đã chốt ở Đặc tả Sprint 2 §4.6
 * để Sang làm song song. Body là **tập đầy đủ** module mong muốn, không phải
 * danh sách thêm/bớt. Thành công 204 (không body).
 */
export async function updateOrganizationModules(
  orgId: string,
  modules: string[],
): Promise<void> {
  try {
    await apiClient.put(`/api/v1/organizations/${orgId}/modules`, { modules });
  } catch (error) {
    throw toAdminError(error);
  }
}

/* -------------------------------------------------------------------------- */
/*  Mở rộng console Super Admin (Đặc tả "Sprint 2 — Mở rộng console")          */
/*  Toàn bộ endpoint dưới đây CHƯA có ở BE — xem mục 4.4 của đặc tả.          */
/* -------------------------------------------------------------------------- */

/**
 * Chuẩn hoá query object thành `params` gửi lên BE.
 *
 * - Bỏ `undefined` / `null` / chuỗi rỗng / mảng rỗng.
 * - Mảng → chuỗi csv (`['active','rejected']` → `"active,rejected"`).
 * - Số → giữ nguyên (`page=1`, `size=20`).
 *
 * Quy ước: `page` 1-based, `size` mặc định 20, `sort` dạng `field,dir`.
 */
function buildPageParams(query: object = {}): Record<string, string | number> {
  const params: Record<string, string | number> = {};
  for (const [key, value] of Object.entries(query as Record<string, unknown>)) {
    if (value === undefined || value === null || value === '') {
      continue;
    }
    if (Array.isArray(value)) {
      if (value.length === 0) {
        continue;
      }
      params[key] = value.join(',');
      continue;
    }
    params[key] = value as string | number;
  }
  return params;
}

/**
 * Danh sách **tất cả** tổ chức — `GET /api/v1/organizations` (`D-20`).
 *
 * ⚠️ Chưa có ở BE. Khi endpoint trả 404 → UI hiện "Tính năng đang chờ backend" (`D-20`).
 */
export async function fetchOrganizations(
  query: OrganizationListQuery = {},
): Promise<PageResponse<OrganizationListItem>> {
  try {
    const { data } = await apiClient.get<PageResponse<OrganizationListItem>>(
      '/api/v1/organizations',
      { params: buildPageParams(query) },
    );
    return data;
  } catch (error) {
    throw toAdminError(error);
  }
}

/**
 * Tổ chức rút gọn cho dropdown — `GET /api/v1/organizations/options` (`D-20b`).
 *
 * Trả mảng phẳng `[{ id, name }]`, KHÔNG phân trang.
 */
export async function fetchOrganizationOptions(): Promise<OrganizationOption[]> {
  try {
    const { data } = await apiClient.get<OrganizationOption[]>('/api/v1/organizations/options');
    return data;
  } catch (error) {
    throw toAdminError(error);
  }
}

/**
 * Vô hiệu hoá tổ chức — `PATCH /api/v1/organizations/{id}/suspend` (`D-21`).
 *
 * Body `{ reason }` — BẮT BUỘC, 1..500 ký tự (cần audit). Thành công 204.
 * BE đổi `organization.status` → `suspended`, vô hiệu hoá `account` của chủ tổ chức.
 */
export async function suspendOrganization(orgId: string, reason: string): Promise<void> {
  try {
    await apiClient.patch(`/api/v1/organizations/${orgId}/suspend`, { reason });
  } catch (error) {
    throw toAdminError(error);
  }
}

/**
 * Kích hoạt lại tổ chức — `PATCH /api/v1/organizations/{id}/reactivate` (`D-21b`).
 *
 * Body `{ reason? }` — lý do KHÔNG bắt buộc. Thành công 204.
 */
export async function reactivateOrganization(orgId: string, reason?: string): Promise<void> {
  try {
    await apiClient.patch(`/api/v1/organizations/${orgId}/reactivate`, {
      ...(reason ? { reason } : {}),
    });
  } catch (error) {
    throw toAdminError(error);
  }
}

/**
 * Nhật ký hệ thống — `GET /api/v1/audit-logs` (`D-22`).
 *
 * Dùng cho 3 màn: Nhật ký hệ thống · Lịch sử duyệt tổ chức (`organizationId`)
 * · Nhật ký của tài khoản (`accountId`).
 */
export async function fetchAuditLogs(
  query: AuditLogQuery = {},
): Promise<PageResponse<AuditLogItem>> {
  try {
    const { data } = await apiClient.get<PageResponse<AuditLogItem>>('/api/v1/audit-logs', {
      params: buildPageParams(query),
    });
    return data;
  } catch (error) {
    throw toAdminError(error);
  }
}

/** Số dòng mỗi lượt tải khi gom đủ danh sách tài khoản. */
const ACCOUNT_FETCH_CHUNK = 200;

/** Chặn an toàn: tối đa 50 lượt tải (10.000 dòng đã ghép role). */
const ACCOUNT_FETCH_MAX_PAGES = 50;

/**
 * Danh sách tài khoản — `GET /api/v1/accounts` (`D-24`).
 *
 * BE ghép `account_role` nên trả MỘT dòng cho MỖI role (tài khoản có 2 role →
 * 2 dòng cùng `id`), và `LIMIT`/`OFFSET` đếm trên số dòng đã ghép đó. Vì thế
 * một trang có thể ít dòng hơn `size` và một tài khoản có thể rơi vào 2 trang.
 *
 * FE gom đủ các trang, lọc trùng theo `id`, rồi trả về **toàn bộ** tài khoản
 * khớp bộ lọc để màn hình tự cắt trang. Nhờ vậy tổng số và số trang hiển thị
 * luôn khớp đúng danh sách người dùng thấy. `query.page` / `query.size` bị bỏ
 * qua (không gửi lên BE).
 *
 * TODO(BE): sửa endpoint trả 1 dòng/tài khoản (kèm phân trang đúng) rồi bỏ
 * phần gom trang ở đây.
 */
export async function fetchAccounts(
  query: Omit<AccountListQuery, 'page' | 'size'> = {},
): Promise<AccountItem[]> {
  // Bỏ dòng trùng role ngay khi nhận: giữ dòng đầu của mỗi `id`. `Map` giữ
  // nguyên thứ tự BE đã sắp xếp.
  const byId = new Map<string, AccountItem>();
  let total = 0;
  let pageNo = 1;
  try {
    do {
      const { data } = await apiClient.get<PageResponse<AccountItem>>('/api/v1/accounts', {
        params: { ...buildPageParams(query), page: pageNo, size: ACCOUNT_FETCH_CHUNK },
      });
      total = data.total ?? 0;
      const items = data.items ?? [];
      for (const item of items) {
        if (!byId.has(item.id)) {
          byId.set(item.id, item);
        }
      }
      // Trang rỗng → dừng, tránh gọi lặp vô hạn.
      if (items.length === 0) {
        break;
      }
      pageNo += 1;
      // `total` của BE là số tài khoản KHÁC NHAU → so với số `id` đã gom.
    } while (byId.size < total && pageNo <= ACCOUNT_FETCH_MAX_PAGES);
  } catch (error) {
    throw toAdminError(error);
  }

  return [...byId.values()];
}

/** Chi tiết tài khoản — `GET /api/v1/accounts/{id}` (`D-24b`). */
export async function fetchAccount(accountId: string): Promise<AccountItem> {
  try {
    const { data } = await apiClient.get<AccountItem>(`/api/v1/accounts/${accountId}`);
    return data;
  } catch (error) {
    throw toAdminError(error);
  }
}

/**
 * Đổi trạng thái tài khoản — `PATCH /api/v1/accounts/{id}/status` (`D-24c`).
 *
 * Body `{ status, reason? }` — `status ∈ {active, locked, disabled}`.
 * `reason` tuỳ chọn; nếu có thì ≤ 500 ký tự. Thành công 204.
 */
export async function updateAccountStatus(
  accountId: string,
  status: 'active' | 'locked' | 'disabled',
  reason?: string,
): Promise<void> {
  try {
    await apiClient.patch(`/api/v1/accounts/${accountId}/status`, {
      status,
      ...(reason ? { reason } : {}),
    });
  } catch (error) {
    throw toAdminError(error);
  }
}

/** Kết quả đặt lại mật khẩu: BE trả body PHẲNG, không bọc ApiResponse. */
export interface ResetAccountPasswordResult {
  /** Có khi BE sinh mật khẩu tạm và trả về cho admin copy cho người dùng. */
  temporaryPassword?: string;
}

/**
 * Tạo tài khoản — `POST /api/v1/accounts` (`D-29`).
 *
 * `username` + mật khẩu tạm do **BE sinh** (gửi qua email). Thành công 201
 * trả về item vừa tạo kèm `temporaryPassword` để admin có thể copy/hiện cho
 * người dùng trong phiên này; 409 khi email/username đã tồn tại.
 */
export async function createAccount(
  payload: AccountCreatePayload,
): Promise<AccountItem & { temporaryPassword: string }> {
  try {
    const { data } = await apiClient.post<AccountItem & { temporaryPassword: string }>(
      '/api/v1/accounts',
      payload,
    );
    return data;
  } catch (error) {
    throw toAdminError(error);
  }
}

/**
 * Đổi vai trò tài khoản — `PATCH /api/v1/accounts/{id}/role` (`D-30`).
 *
 * Body `{ role }` — role backend gốc, không nhận `SUPER_ADMIN`. Thành công 204;
 * 409 khi admin tự đổi vai trò của chính mình.
 */
export async function updateAccountRole(accountId: string, role: string): Promise<void> {
  try {
    await apiClient.patch(`/api/v1/accounts/${accountId}/role`, { role });
  } catch (error) {
    throw toAdminError(error);
  }
}

/**
 * Đặt lại mật khẩu — `POST /api/v1/accounts/{id}/reset-password` (`D-31`).
 *
 * - Không truyền `newPassword` → BE sinh mật khẩu tạm + gửi email người dùng,
 *   trả HTTP 200 với body PHẲNG `{ temporaryPassword }` để admin copy ngay.
 * - Truyền `newPassword` (≥ 12 ký tự, ≤ 72 byte UTF-8) → BE đặt thẳng mật khẩu
 *   mới; body trả về có thể rỗng (`{}`).
 *
 * ⚠️ Request dùng `new_password` (snake_case) theo contract BE, response dùng
 * `temporaryPassword` (camelCase). Không đọc `data.data` — BE không bọc envelope.
 */
export async function resetAccountPassword(
  accountId: string,
  newPassword?: string,
): Promise<ResetAccountPasswordResult> {
  try {
    const { data } = await apiClient.post<ResetAccountPasswordResult>(
      `/api/v1/accounts/${accountId}/reset-password`,
      {
        ...(newPassword ? { new_password: newPassword } : {}),
      },
    );
    return data ?? {};
  } catch (error) {
    throw toAdminError(error);
  }
}

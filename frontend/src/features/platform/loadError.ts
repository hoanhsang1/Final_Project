import { isAxiosError } from 'axios';
import { getApiCode } from './errorCodes';

/**
 * Câu chữ cho trạng thái **lỗi tải dữ liệu** — một nguồn duy nhất cho mọi màn.
 *
 * Vì sao có file này: trước đây mỗi màn hard-code "Kiểm tra kết nối máy chủ rồi thử
 * lại" cho MỌI lỗi, kể cả 403 (thiếu quyền) hay 500 (máy chủ hỏng) → người dùng bị
 * dẫn sang chẩn đoán sai (tưởng mất mạng) và không biết phải làm gì. Kiểm thử hộp
 * đen gặp đúng ca này khi tài khoản còn mật khẩu tạm.
 *
 * Luật: nói **nguyên nhân** theo mã/HTTP status, không lộ chi tiết kỹ thuật, không
 * khẳng định "mất kết nối" khi thực chất là lỗi quyền/phía máy chủ.
 */
export const LOAD_ERROR_MESSAGE = {
  /** Không có response: mất mạng, DNS, timeout. */
  NETWORK: 'Không kết nối được máy chủ. Kiểm tra mạng rồi thử lại.',
  SESSION: 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.',
  PASSWORD: 'Bạn cần đổi mật khẩu tạm trước khi xem dữ liệu này.',
  FORBIDDEN: 'Bạn không có quyền xem dữ liệu này. Liên hệ quản trị viên nếu cần.',
  NOT_FOUND: 'Không tìm thấy dữ liệu cần xem.',
  CONFLICT: 'Dữ liệu vừa được người khác thay đổi. Hãy tải lại rồi thử tiếp.',
  RATE_LIMIT: 'Bạn thao tác quá nhanh. Chờ một lát rồi thử lại.',
  SERVICE_DOWN: 'Dịch vụ đang tạm thời không phản hồi. Vui lòng thử lại sau ít phút.',
  SERVER: 'Máy chủ đang gặp sự cố. Vui lòng thử lại sau.',
  UNKNOWN: 'Không tải được dữ liệu. Vui lòng thử lại.',
} as const;

/** HTTP status từ lỗi axios thô (`response.status`) hoặc từ `ApiError`/`AdminApiError`. */
function statusOf(error: unknown): number | null {
  const err = error as { response?: { status?: unknown } | null; status?: unknown } | null;
  const raw = err?.response?.status ?? err?.status;
  return typeof raw === 'number' ? raw : null;
}

/**
 * Lỗi có mang `status` (kể cả `status: null`) — quy ước của `AdminApiError`/
 * `OwnerApiError`: `null` nghĩa là "không có response". Có thuộc tính này thì
 * `status === null` đúng là lỗi mạng; không có thì đó chỉ là lỗi JS thường.
 */
function hasStatusField(error: unknown): boolean {
  return typeof error === 'object' && error !== null && 'status' in (error as object);
}

/**
 * Mã lỗi nghiệp vụ (chuỗi) — đọc từ body envelope hoặc từ thuộc tính `code` của
 * lỗi FE. KHÔNG nhận mã số, KHÔNG nhận `code` kỹ thuật của axios (`ERR_BAD_RESPONSE`):
 * các mã đó không khớp bảng dưới nên tự rơi về nhánh theo HTTP status.
 */
function codeOf(error: unknown): string | null {
  const fromBody = getApiCode(error);
  if (fromBody) {
    return fromBody;
  }
  const raw = (error as { code?: unknown } | null)?.code;
  return typeof raw === 'string' && !raw.startsWith('ERR_') ? raw : null;
}

/**
 * Dịch lỗi tải dữ liệu thành câu tiếng Việt nói đúng nguyên nhân.
 *
 * Ưu tiên mã nghiệp vụ trước (mã nói rõ hơn HTTP status), rồi mới tới status,
 * cuối cùng mới là câu chung — không bao giờ mặc định là "mất kết nối".
 */
export function describeLoadError(error: unknown): string {
  // Không có đối tượng lỗi (vd màn tự quyết định thiếu dữ liệu mà query không
  // báo lỗi) → không được đoán là "mất kết nối".
  if (error === null || error === undefined) {
    return LOAD_ERROR_MESSAGE.UNKNOWN;
  }

  const code = codeOf(error);
  switch (code) {
    case 'PASSWORD_CHANGE_REQUIRED':
      return LOAD_ERROR_MESSAGE.PASSWORD;
    case 'IDENTITY_UNAVAILABLE':
      return LOAD_ERROR_MESSAGE.SERVICE_DOWN;
    case 'FORBIDDEN':
      return LOAD_ERROR_MESSAGE.FORBIDDEN;
    default:
      break;
  }

  const status = statusOf(error);
  // Không có status: CHỈ lỗi axios (mất mạng/timeout) hoặc lỗi FE khai báo
  // `status: null` mới là "không kết nối được máy chủ". Một `TypeError` thường
  // (lỗi xử lý dữ liệu phía FE) không được đổ cho mạng người dùng.
  if (status === null) {
    return isAxiosError(error) || hasStatusField(error)
      ? LOAD_ERROR_MESSAGE.NETWORK
      : LOAD_ERROR_MESSAGE.UNKNOWN;
  }
  if (status === 401) {
    return LOAD_ERROR_MESSAGE.SESSION;
  }
  if (status === 403) {
    return LOAD_ERROR_MESSAGE.FORBIDDEN;
  }
  if (status === 404) {
    return LOAD_ERROR_MESSAGE.NOT_FOUND;
  }
  if (status === 409) {
    return LOAD_ERROR_MESSAGE.CONFLICT;
  }
  if (status === 429) {
    return LOAD_ERROR_MESSAGE.RATE_LIMIT;
  }
  if (status === 503) {
    return LOAD_ERROR_MESSAGE.SERVICE_DOWN;
  }
  if (status >= 500) {
    return LOAD_ERROR_MESSAGE.SERVER;
  }
  return LOAD_ERROR_MESSAGE.UNKNOWN;
}

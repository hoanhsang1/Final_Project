import { apiClient, REFRESH_TOKEN_KEY } from '../../lib/api';
import { ApiError, getApiCode } from '../platform/errorCodes';
import type { LoginRequest, LoginResponse, RegisterRequest, RegisterResponse } from './types';

// Re-export để caller luồng đăng nhập có thể bắt đúng class mà không cần biết nơi định nghĩa.
export { ApiError };

/**
 * Gọi API đăng nhập thật.
 *
 * Contract (đã kiểm chứng qua gateway :8080):
 * - POST /api/v1/auth/login
 * - Thành công 200 → trả thẳng LoginResponse (KHÔNG bọc ApiResponse)
 * - Lỗi 401 → {"success":false,"message":"Invalid username or password","data":null}
 * - Lỗi 403 → {"success":false,"message":"Account is not active",...} (validateAccount)
 *
 * ⚠️ Thiếu/rỗng field hiện trả 500 "Đã xảy ra lỗi hệ thống", KHÔNG phải 400 —
 * do GlobalExceptionHandler của backend chưa bắt MethodArgumentNotValidException.
 * Đã báo Sang. FE tự validate trước khi gửi nên bình thường sẽ không chạm nhánh này.
 *
 * Ném `ApiError` giữ `code`/`status` (vd `LOGIN_RATE_LIMITED`/429) để luồng sau
 * xử lý tiếp, nhưng message vẫn là copy tiếng Việt của `getAuthErrorMessage`
 * (NFR-REL-001: khi lỗi thì KHÔNG được hiện thành công).
 */
export async function login(request: LoginRequest): Promise<LoginResponse> {
  try {
    const { data } = await apiClient.post<LoginResponse>('/api/v1/auth/login', request);
    return data;
  } catch (error) {
    throw new ApiError(getAuthErrorMessage(error), {
      code: getApiCode(error),
      status: httpStatusOf(error) ?? undefined,
    });
  }
}

/**
 * Bảng dịch message backend (tiếng Anh) sang tiếng Việt.
 *
 * Backend trả message tiếng Anh; yêu cầu dự án là UI copy tiếng Việt.
 * Chỉ dịch những message ĐÃ đối chiếu với source backend + kiểm chứng thực nghiệm.
 * Message lạ → fallback tiếng Việt chung, KHÔNG hiện thẳng tiếng Anh cho người dùng cuối.
 *
 * Nguồn: AuthService.java, RefreshTokenService.java (IdentityService).
 * Các message này có thể đổi khi Sang sửa backend → khi đó cập nhật lại bảng này.
 */
const MESSAGE_VI: Record<string, string> = {
  // --- 401: lỗi xác thực ---
  // MSG-LOGIN-10: cố ý gộp "sai tên đăng nhập HOẶC sai mật khẩu" — backend đã trả
  // CÙNG một message cho cả hai ca (username không tồn tại và sai mật khẩu) để chống dò tài khoản.
  'Invalid username or password': 'Sai tên đăng nhập hoặc mật khẩu.',
  'Invalid or expired refresh token': 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.',
  'Account not found': 'Không tìm thấy tài khoản.',

  // --- 403: lỗi nghiệp vụ (AuthService.validateAccount) ---
  // BR-04: dùng chữ "Vô hiệu hoá", KHÔNG dùng "Xoá".
  'Account is not active': 'Tài khoản đã bị vô hiệu hoá.',
  'Account has no assigned roles': 'Tài khoản chưa được gán vai trò. Vui lòng liên hệ quản trị viên.',
  'Invalid SUPER_ADMIN account configuration': 'Cấu hình tài khoản quản trị không hợp lệ.',
  'Organization is required': 'Tài khoản chưa thuộc tổ chức nào.',
  'Organization not found': 'Không tìm thấy tổ chức của tài khoản.',
  'Organization is not active': 'Tổ chức đã bị vô hiệu hoá.',
};

/**
 * Rút message lỗi thân thiện (tiếng Việt) từ axios error.
 *
 * Ưu tiên dịch `response.data.message` mà backend trả về; nếu lỗi mạng hoặc
 * response không có body lỗi thì dùng thông báo mặc định.
 */
export function getAuthErrorMessage(error: unknown): string {
  const err = error as {
    isAxiosError?: boolean;
    response?: { data?: { message?: string } | null };
    request?: unknown;
  };

  const serverMessage = err?.response?.data?.message;
  if (typeof serverMessage === 'string' && serverMessage.length > 0) {
    // Message đã có trong bảng dịch → dùng bản tiếng Việt.
    if (MESSAGE_VI[serverMessage]) {
      return MESSAGE_VI[serverMessage];
    }
    // Backend có thể đã trả tiếng Việt sẵn (vd "Đã xảy ra lỗi hệ thống") → giữ nguyên.
    if (/[àáảãạăâđêôơư]/i.test(serverMessage)) {
      return serverMessage;
    }
    // Message tiếng Anh chưa biết → không hiện thẳng cho người dùng cuối.
    return 'Không thể thực hiện yêu cầu lúc này. Vui lòng thử lại.';
  }

  // Không có response → lỗi mạng / backend chưa chạy.
  if (err?.request) {
    return 'Không kết nối được máy chủ. Vui lòng kiểm tra kết nối và thử lại.';
  }

  return 'Đã xảy ra lỗi. Vui lòng thử lại.';
}

/**
 * Gọi API đăng ký tổ chức mới.
 *
 * Contract (POST /api/v1/auth/register → HTTP 201):
 * - Body: RegisterRequest (organizationName, orgType, username, email, password, modules)
 * - Thành công 201 → RegisterResponse (organizationId, accountId, organizationStatus, accountStatus, requestedModules)
 * - Lỗi 409 → "Username already exists"
 * - Lỗi 400 → "Invalid module: ..."
 *
 * Sau khi đăng ký, tổ chức ở trạng thái PENDING — cần admin duyệt mới đăng nhập được.
 */
export async function register(request: RegisterRequest): Promise<RegisterResponse> {
  try {
    const { data } = await apiClient.post<RegisterResponse>('/api/v1/auth/register', request);
    return data;
  } catch (error) {
    throw new Error(getRegisterErrorMessage(error));
  }
}

/** Dịch lỗi register từ backend sang tiếng Việt. */
function getRegisterErrorMessage(error: unknown): string {
  const err = error as {
    isAxiosError?: boolean;
    response?: { data?: { message?: string } | null };
    request?: unknown;
  };

  const serverMessage = err?.response?.data?.message;
  if (typeof serverMessage === 'string' && serverMessage.length > 0) {
    const MAP: Record<string, string> = {
      'Username already exists': 'Tên đăng nhập đã được sử dụng.',
      'Organization name already exists': 'Tên tổ chức đã tồn tại.',
    };
    if (MAP[serverMessage]) return MAP[serverMessage];
    // Tiếng Việt từ backend → giữ nguyên
    if (/[àáảãạăâđêôơư]/i.test(serverMessage)) return serverMessage;
    if (serverMessage.startsWith('Invalid module:')) {
      return 'Một số tính năng bạn chọn hiện chưa khả dụng. Vui lòng tải lại trang và thử chọn lại.';
    }
    return 'Không thể gửi đăng ký lúc này. Vui lòng thử lại.';
  }
  if (err?.request) return 'Không kết nối được máy chủ. Vui lòng kiểm tra kết nối và thử lại.';
  return 'Đã xảy ra lỗi. Vui lòng thử lại.';
}

/**
 * Lỗi của luồng quên / đặt lại mật khẩu — tách `kind` để màn hình biết có nên
 * mời người dùng "yêu cầu liên kết mới" hay không.
 *
 * - `expired`: token sai/hết hạn/đã dùng (HTTP 400, code `RESET_TOKEN_INVALID`)
 *   → phải xin liên kết khác.
 * - `unchanged`: mật khẩu mới trùng mật khẩu hiện tại (`PASSWORD_UNCHANGED`) →
 *   sửa ngay trong form, không phải xin liên kết mới.
 * - `invalid-password`: BE từ chối vì chính sách mật khẩu → sửa ngay trong form.
 * - `unavailable`: endpoint chưa có ở môi trường đang chạy (HTTP 404) → nói thật
 *   là chưa dùng được, KHÔNG giả thành công (`NFR-REL-001`).
 * - `rate-limited`: quá nhiều yêu cầu (HTTP 429).
 * - `network`: không kết nối được máy chủ.
 */
export class PasswordResetError extends Error {
  readonly kind:
    | 'expired'
    | 'unchanged'
    | 'invalid-password'
    | 'unavailable'
    | 'rate-limited'
    | 'network'
    | 'unknown';

  constructor(
    kind: PasswordResetError['kind'],
    message: string,
  ) {
    super(message);
    this.name = 'PasswordResetError';
    this.kind = kind;
  }
}

/** Trạng thái HTTP của lỗi axios (không có response → null). */
function httpStatusOf(error: unknown): number | null {
  const status = (error as { response?: { status?: number } })?.response?.status;
  return typeof status === 'number' ? status : null;
}

function hasResponse(error: unknown): boolean {
  return Boolean((error as { request?: unknown })?.request);
}

/** Dịch lỗi 2 endpoint mật khẩu sang tiếng Việt + phân loại để UI xử lý. */
function toPasswordResetError(error: unknown): PasswordResetError {
  const status = httpStatusOf(error);

  if (status === 404) {
    return new PasswordResetError(
      'unavailable',
      'Chức năng đặt lại mật khẩu chưa sẵn sàng. Vui lòng liên hệ quản trị viên hệ thống.',
    );
  }
  if (status === 429) {
    return new PasswordResetError(
      'rate-limited',
      'Bạn đã yêu cầu quá nhiều lần. Vui lòng đợi vài phút rồi thử lại.',
    );
  }
  if (status === 400) {
    // 400 không chỉ có nghĩa "token hỏng": BE còn dùng 400 cho chính sách mật
    // khẩu. Phân biệt theo `code` để không mời người dùng xin liên kết mới khi
    // thứ duy nhất sai là mật khẩu họ vừa gõ.
    const code = getApiCode(error);
    if (code === 'PASSWORD_UNCHANGED') {
      return new PasswordResetError('unchanged', 'Mật khẩu mới phải khác mật khẩu hiện tại.');
    }
    if (
      code === 'PASSWORD_TOO_SHORT' ||
      code === 'PASSWORD_TOO_LONG' ||
      code === 'NEW_PASSWORD_INVALID' ||
      code === 'INVALID_KEY'
    ) {
      return new PasswordResetError(
        'invalid-password',
        'Mật khẩu mới không hợp lệ. Vui lòng nhập từ 12 ký tự và tối đa 72 byte.',
      );
    }
    return new PasswordResetError(
      'expired',
      'Liên kết đặt lại mật khẩu không hợp lệ hoặc đã hết hạn. Vui lòng yêu cầu liên kết mới.',
    );
  }
  if (status === null && hasResponse(error)) {
    return new PasswordResetError(
      'network',
      'Không kết nối được máy chủ. Vui lòng kiểm tra mạng rồi thử lại.',
    );
  }
  if (status !== null && status >= 500) {
    return new PasswordResetError(
      'unknown',
      'Máy chủ đang gặp sự cố. Vui lòng thử lại sau ít phút.',
    );
  }
  // Message lạ (tiếng Anh chưa đối chiếu) → không hiện thẳng cho người dùng cuối.
  return new PasswordResetError(
    'unknown',
    'Không thể thực hiện yêu cầu lúc này. Vui lòng thử lại.',
  );
}

/**
 * Yêu cầu gửi liên kết đặt lại mật khẩu — `POST /api/v1/auth/forgot-password`.
 *
 * Contract đề xuất cho BE (`D-32`): body `{ email }` → **202** kể cả khi email
 * không tồn tại (chống dò tài khoản). FE vì thế luôn hiện cùng một thông báo
 * trung tính, không xác nhận email có trong hệ thống hay không.
 *
 * BE trả 202 kể cả khi email không tồn tại; 404 (môi trường chưa triển khai)
 * thành `PasswordResetError.kind = 'unavailable'`.
 */
export async function requestPasswordReset(email: string): Promise<void> {
  try {
    await apiClient.post('/api/v1/auth/forgot-password', { email });
  } catch (error) {
    throw toPasswordResetError(error);
  }
}

/**
 * Đặt mật khẩu mới bằng token trong email — `POST /api/v1/auth/reset-password`.
 *
 * Contract đề xuất cho BE (`D-33`): body `{ token, new_password }` → **204**;
 * token sai/hết hạn/dùng rồi → **400** (BE lưu `token_hash` + `expires_at` +
 * `used_at` trong bảng `password_reset_token`).
 */
export async function resetPassword(token: string, newPassword: string): Promise<void> {
  try {
    await apiClient.post('/api/v1/auth/reset-password', {
      token,
      new_password: newPassword,
    });
  } catch (error) {
    throw toPasswordResetError(error);
  }
}

/**
 * Đổi mật khẩu khi đang đăng nhập (bắt buộc sau khi dùng mật khẩu tạm) —
 * `POST /api/v1/auth/change-password`, body `{ currentPassword, newPassword }`.
 *
 * - 204 → không có body, caller xoá session và cho đăng nhập lại bằng mật khẩu mới.
 * - 403 `PASSWORD_CHANGE_REQUIRED` (code Chuỗi) → FE giữ nguyên flag/ep chế độ đổi mật khẩu.
 * - `ApiError` giữ `code`/`status` để các luồng khác (SessionWatcher, LoginPage)
 *   nhận diện mà không phải parse message.
 * - Lỗi 429 (vd đổi mật khẩu quá nhiều lần) cũng giữ `code` để UI hiện copy riêng.
 */
export async function changePassword(currentPassword: string, newPassword: string): Promise<void> {
  try {
    await apiClient.post('/api/v1/auth/change-password', {
      currentPassword,
      newPassword,
    });
  } catch (error) {
    throw new ApiError(getAuthErrorMessage(error), {
      code: getApiCode(error),
      status: httpStatusOf(error) ?? undefined,
    });
  }
}

/**
 * Đăng xuất — `POST /api/v1/auth/logout` (204, không body).
 *
 * `D-13`: Sprint 1 mới chỉ xoá token phía client, refresh token vẫn sống ở BE tới 7 ngày.
 * Sprint 2 (console quản trị) gọi API này để BE thu hồi refresh token.
 *
 * ⚠️ **Body BẮT BUỘC** `{ refreshToken }` — BE dùng `@Valid @RequestBody LogoutRequest`
 * với `@NotBlank String refreshToken` (`AuthController.logout`, `LogoutRequest.java`).
 * Gửi body rỗng → Spring ném `HttpMessageNotReadableException` → 400/500 → BE KHÔNG
 * thu hồi token, trong khi FE đã xoá token local → refresh token vẫn dùng được.
 *
 * Cố ý KHÔNG bọc lỗi thành `Error` tiếng Việt: lỗi logout không được chặn người dùng
 * thoát phiên — caller vẫn phải xoá session và điều hướng về trang đăng nhập.
 */
export async function logout(): Promise<void> {
  const refreshToken = localStorage.getItem(REFRESH_TOKEN_KEY);
  // Không có refresh token → không có gì để thu hồi ở BE.
  if (!refreshToken) return;
  await apiClient.post('/api/v1/auth/logout', { refreshToken });
}

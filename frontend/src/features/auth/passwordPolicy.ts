/**
 * Chính sách mật khẩu dùng chung cho đăng ký và đặt lại mật khẩu — khớp
 * `PasswordPolicy` của IdentityService.
 *
 * ⚠️ BE giới hạn **72 byte UTF-8** (BCrypt chỉ băm 72 byte đầu), không phải 72
 * ký tự. Mật khẩu có dấu tiếng Việt dài 72 ký tự vượt 72 byte và bị BE từ chối,
 * nên FE phải đo bằng byte để báo lỗi ngay tại ô nhập.
 */
export const MIN_PASSWORD_LENGTH = 12;

/** Số byte UTF-8 của mật khẩu — đơn vị BE dùng cho giới hạn trên. */
export const MAX_PASSWORD_BYTES = 72;

export function passwordByteLength(value: string): number {
  return new TextEncoder().encode(value).length;
}

/**
 * Câu lỗi tiếng Việt cho mật khẩu mới, hoặc `undefined` khi hợp lệ.
 *
 * Trả `undefined` cho chuỗi rỗng để caller tự quyết định câu "Vui lòng nhập…"
 * của từng form.
 */
export function validatePassword(value: string): string | undefined {
  if (!value) return 'Vui lòng nhập mật khẩu';
  if (value.length < MIN_PASSWORD_LENGTH) {
    return `Mật khẩu cần ít nhất ${MIN_PASSWORD_LENGTH} ký tự`;
  }
  if (passwordByteLength(value) > MAX_PASSWORD_BYTES) {
    return 'Mật khẩu quá dài (tối đa 72 byte, khoảng 72 ký tự không dấu)';
  }
  return undefined;
}

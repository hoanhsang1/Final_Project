import { describeLoadError, LOAD_ERROR_MESSAGE } from './loadError';

/** Lỗi axios thô: `response` có khi máy chủ trả lời, không có khi mất mạng/timeout. */
function httpError(status: number, code?: string) {
  return { response: { status, data: code ? { code } : {} } };
}

describe('describeLoadError — nói đúng nguyên nhân theo mã lỗi', () => {
  it('không có response (mất mạng/timeout) → nói về kết nối', () => {
    expect(describeLoadError({ isAxiosError: true, message: 'Network Error' })).toBe(
      LOAD_ERROR_MESSAGE.NETWORK,
    );
    // `AdminApiError`/`OwnerApiError` dùng `status: null` cho lỗi mạng.
    expect(describeLoadError({ name: 'AdminApiError', status: null })).toBe(
      LOAD_ERROR_MESSAGE.NETWORK,
    );
  });

  it('lỗi JS thường hoặc không có đối tượng lỗi → câu chung, KHÔNG đổ cho mạng', () => {
    expect(describeLoadError(new TypeError('x is undefined'))).toBe(LOAD_ERROR_MESSAGE.UNKNOWN);
    expect(describeLoadError(null)).toBe(LOAD_ERROR_MESSAGE.UNKNOWN);
    expect(describeLoadError(undefined)).toBe(LOAD_ERROR_MESSAGE.UNKNOWN);
  });

  it('403 do chưa đổi mật khẩu tạm → nói về mật khẩu, KHÔNG nói mất kết nối', () => {
    const message = describeLoadError(httpError(403, 'PASSWORD_CHANGE_REQUIRED'));

    expect(message).toBe(LOAD_ERROR_MESSAGE.PASSWORD);
    expect(message).not.toMatch(/kết nối/i);
  });

  it('403 thiếu quyền → nói về quyền', () => {
    expect(describeLoadError(httpError(403))).toBe(LOAD_ERROR_MESSAGE.FORBIDDEN);
    expect(describeLoadError(httpError(403, 'FORBIDDEN'))).toBe(LOAD_ERROR_MESSAGE.FORBIDDEN);
  });

  it('lỗi 5xx → nói máy chủ gặp sự cố, không đổ cho mạng người dùng', () => {
    expect(describeLoadError(httpError(500))).toBe(LOAD_ERROR_MESSAGE.SERVER);
    expect(describeLoadError(httpError(502))).toBe(LOAD_ERROR_MESSAGE.SERVER);
    expect(describeLoadError(httpError(503))).toBe(LOAD_ERROR_MESSAGE.SERVICE_DOWN);
  });

  it('mã nghiệp vụ được ưu tiên hơn HTTP status', () => {
    expect(describeLoadError(httpError(500, 'IDENTITY_UNAVAILABLE'))).toBe(
      LOAD_ERROR_MESSAGE.SERVICE_DOWN,
    );
    expect(describeLoadError(httpError(500, 'FORBIDDEN'))).toBe(LOAD_ERROR_MESSAGE.FORBIDDEN);
  });

  it('các status còn lại có câu riêng', () => {
    expect(describeLoadError(httpError(401))).toBe(LOAD_ERROR_MESSAGE.SESSION);
    expect(describeLoadError(httpError(404))).toBe(LOAD_ERROR_MESSAGE.NOT_FOUND);
    expect(describeLoadError(httpError(409))).toBe(LOAD_ERROR_MESSAGE.CONFLICT);
    expect(describeLoadError(httpError(429))).toBe(LOAD_ERROR_MESSAGE.RATE_LIMIT);
    expect(describeLoadError(httpError(400))).toBe(LOAD_ERROR_MESSAGE.UNKNOWN);
  });

  it('đọc được status từ lỗi FE đã chuẩn hoá (ApiError/AdminApiError)', () => {
    expect(describeLoadError({ name: 'AdminApiError', status: 403 })).toBe(
      LOAD_ERROR_MESSAGE.FORBIDDEN,
    );
    expect(describeLoadError({ name: 'ApiError', status: 503 })).toBe(
      LOAD_ERROR_MESSAGE.SERVICE_DOWN,
    );
  });

  it('không lộ mã kỹ thuật của axios ra câu chữ', () => {
    const message = describeLoadError({ code: 'ERR_BAD_RESPONSE', response: { status: 500 } });

    expect(message).toBe(LOAD_ERROR_MESSAGE.SERVER);
    expect(message).not.toMatch(/ERR_/);
  });
});

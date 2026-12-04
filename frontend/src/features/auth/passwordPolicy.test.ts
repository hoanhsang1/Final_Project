import { describe, expect, it } from 'vitest';
import { MAX_PASSWORD_BYTES, MIN_PASSWORD_LENGTH, passwordByteLength, validatePassword } from './passwordPolicy';

describe('passwordPolicy', () => {
  it('chặn mật khẩu ngắn hơn 12 ký tự', () => {
    expect(validatePassword('a'.repeat(MIN_PASSWORD_LENGTH - 1))).toBe(
      `Mật khẩu cần ít nhất ${MIN_PASSWORD_LENGTH} ký tự`,
    );
    expect(validatePassword('a'.repeat(MIN_PASSWORD_LENGTH))).toBeUndefined();
  });

  it('báo thiếu khi rỗng', () => {
    expect(validatePassword('')).toBe('Vui lòng nhập mật khẩu');
  });

  it('đo theo byte UTF-8, không theo ký tự', () => {
    const vietnamese = 'ă'.repeat(40); // 2 byte/ký tự → 80 byte
    expect(vietnamese.length).toBeLessThan(MAX_PASSWORD_BYTES);
    expect(passwordByteLength(vietnamese)).toBeGreaterThan(MAX_PASSWORD_BYTES);
    expect(validatePassword(vietnamese)).toBe(
      'Mật khẩu quá dài (tối đa 72 byte, khoảng 72 ký tự không dấu)',
    );
  });

  it('nhận mật khẩu 72 byte đúng bằng giới hạn', () => {
    expect(validatePassword('a'.repeat(MAX_PASSWORD_BYTES))).toBeUndefined();
    expect(validatePassword('a'.repeat(MAX_PASSWORD_BYTES + 1))).not.toBeUndefined();
  });
});

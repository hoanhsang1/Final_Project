import { describe, expect, it } from 'vitest';
import { formatDate, formatDateTime } from './format';

describe('format — ngày giờ theo giờ Việt Nam', () => {
  it('formatDateTime đổi mốc UTC sang giờ Việt Nam', () => {
    expect(formatDateTime('2026-11-28T08:00:00Z')).toBe('28/11/2026 15:00');
    expect(formatDateTime('2026-11-28T20:30:00+07:00')).toBe('28/11/2026 20:30');
  });

  it('formatDateTime giữ nguyên chuỗi không kèm múi giờ (giờ địa phương của trường)', () => {
    expect(formatDateTime('2026-12-01T07:30:00')).toBe('01/12/2026 07:30');
  });

  it('formatDate xử lý ngày thuần và mốc UTC', () => {
    expect(formatDate('2026-01-02')).toBe('02/01/2026');
    expect(formatDate('2026-01-01T20:00:00Z')).toBe('02/01/2026');
  });

  it('giá trị thiếu hoặc không hợp lệ trả dấu gạch', () => {
    expect(formatDateTime('')).toBe('—');
    expect(formatDateTime(null)).toBe('—');
    expect(formatDateTime('không phải ngày')).toBe('—');
    expect(formatDate(null)).toBe('—');
    expect(formatDate('rác')).toBe('—');
  });
});

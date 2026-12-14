import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fetchAllStudents, fetchAllTeachers } from './sprint4Api';

/**
 * Mock tầng HTTP (axios client) — kiểm tra bước gom trang + lọc trùng của
 * `fetchAllStudents`/`fetchAllTeachers`. Đây là chặn trước cho rủi ro B16
 * (`/api/students` join `class_student`, `/api/teachers` join `department_member`).
 */
const mockGet = vi.fn();

vi.mock('../../lib/api', () => ({
  apiClient: {
    get: (...args: unknown[]) => mockGet(...args),
  },
}));

const STUDENT = {
  id: 's-1',
  studentCode: 'HS001',
  fullName: 'Nguyễn Văn A',
  status: 'active',
  classId: 'c-1',
  classCode: 'L10A',
  className: 'Lớp 10A',
  createdAt: '2026-11-01T03:00:00Z',
  updatedAt: '2026-11-02T03:00:00Z',
};

const TEACHER = {
  userId: 't-1',
  staffCode: 'GV001',
  fullName: 'Trần Thị B',
  email: 'b@example.edu.vn',
  teachingStatus: 'DANG_DAY',
  classCount: 1,
  noClass: false,
};

beforeEach(() => {
  mockGet.mockReset();
});

describe('fetchAllStudents', () => {
  it('gom đủ trang và bỏ dòng trùng id, chỉ gửi bộ lọc (không gửi page/size của UI)', async () => {
    // 3 dòng cho 2 học sinh: `s-1` nằm ở 2 lớp → BE trả 2 dòng cùng `id`.
    mockGet
      .mockResolvedValueOnce({
        data: { items: [STUDENT, { ...STUDENT }], total: 2, page: 1, size: 100 },
      })
      .mockResolvedValueOnce({
        data: { items: [{ ...STUDENT, id: 's-2', studentCode: 'HS002' }], total: 2 },
      });

    const result = await fetchAllStudents({ q: 'An', status: 'active' });

    expect(result.map((item) => item.id)).toEqual(['s-1', 's-2']);
    expect(mockGet).toHaveBeenNthCalledWith(1, '/api/students', {
      params: { q: 'An', status: 'active', page: 1, size: 100 },
    });
    expect(mockGet).toHaveBeenNthCalledWith(2, '/api/students', {
      params: { q: 'An', status: 'active', page: 2, size: 100 },
    });
  });

  it('dừng khi gặp trang rỗng dù `total` của BE còn lớn hơn', async () => {
    mockGet
      .mockResolvedValueOnce({ data: { items: [STUDENT], total: 5 } })
      .mockResolvedValueOnce({ data: { items: [], total: 5 } });

    await expect(fetchAllStudents()).resolves.toHaveLength(1);
    expect(mockGet).toHaveBeenCalledTimes(2);
  });
});

describe('fetchAllTeachers', () => {
  it('bỏ dòng trùng userId khi một giáo viên thuộc 2 phòng ban', async () => {
    // BE đếm `COUNT(*)` trên join `department_member` → `total` = số DÒNG (3),
    // dù chỉ có 2 người. Vòng lặp phải đi tiếp tới khi gặp trang rỗng.
    mockGet
      .mockResolvedValueOnce({
        data: { items: [TEACHER, { ...TEACHER }], total: 3, page: 1, size: 100 },
      })
      .mockResolvedValueOnce({
        data: { items: [{ ...TEACHER, userId: 't-2', fullName: 'Lê Văn C' }], total: 3 },
      })
      .mockResolvedValueOnce({ data: { items: [], total: 3 } });

    const result = await fetchAllTeachers({ teachingStatus: 'DANG_DAY' });

    expect(result.map((item) => item.userId)).toEqual(['t-1', 't-2']);
    expect(mockGet).toHaveBeenNthCalledWith(1, '/api/teachers', {
      params: { teachingStatus: 'DANG_DAY', page: 1, size: 100 },
    });
    expect(mockGet).toHaveBeenCalledTimes(3);
  });
});

import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  addStudentToClass,
  fetchClassStudents,
  removeStudentFromClass,
  sprint4ErrorMessage,
  Sprint4ApiError,
  transferStudent,
} from './sprint4Api';

/** Mock axios client — kiểm tra contract mà không gọi PeopleService thật. */
const mockGet = vi.fn();
const mockPost = vi.fn();
const mockPut = vi.fn();
const mockDelete = vi.fn();

vi.mock('../../lib/api', () => ({
  apiClient: {
    get: (...args: unknown[]) => mockGet(...args),
    post: (...args: unknown[]) => mockPost(...args),
    put: (...args: unknown[]) => mockPut(...args),
    delete: (...args: unknown[]) => mockDelete(...args),
  },
}));

const RAW_STUDENT = {
  id: 'hs-1',
  orgId: 'org-1',
  studentCode: 'HS001',
  fullName: 'Nguyễn Văn A',
  status: 'active',
  classId: 'lop-1',
  classCode: 'LOP-01',
  className: '10A1',
  createdBy: 'u-1',
  createdAt: '2026-11-01T03:00:00Z',
  updatedAt: '2026-11-02T03:00:00Z',
};

const ITEM_STUDENT = {
  id: 'hs-1',
  studentCode: 'HS001',
  fullName: 'Nguyễn Văn A',
  dateOfBirth: null,
  email: null,
  phone: null,
  status: 'active',
  classId: 'lop-1',
  classCode: 'LOP-01',
  className: '10A1',
  accountUsername: null,
  accountCreatedAt: null,
  createdAt: '2026-11-01T03:00:00Z',
  updatedAt: '2026-11-02T03:00:00Z',
};

function axiosConflict(code: string) {
  return {
    isAxiosError: true,
    response: { status: 409, data: { code, message: code } },
  };
}

const calls: string[] = [];

beforeEach(() => {
  mockGet.mockReset();
  mockPost.mockReset();
  mockPut.mockReset();
  mockDelete.mockReset();
  calls.length = 0;
  mockGet.mockImplementation(() => {
    calls.push('get');
    return Promise.resolve({ data: [RAW_STUDENT] });
  });
  mockPut.mockImplementation(() => {
    calls.push('put');
    return Promise.resolve({ data: undefined });
  });
  mockDelete.mockImplementation(() => {
    calls.push('delete');
    return Promise.resolve({ data: undefined });
  });
});

describe('ghi danh học sinh vào lớp (D3)', () => {
  it('fetchClassStudents gọi GET /api/classes/{id}/students và map sang StudentListItem', async () => {
    await expect(fetchClassStudents('lop/1')).resolves.toEqual([ITEM_STUDENT]);
    expect(mockGet).toHaveBeenCalledWith('/api/classes/lop%2F1/students');
  });

  it('addStudentToClass gọi PUT và trả undefined', async () => {
    await expect(addStudentToClass('lop-1', 'hs-1')).resolves.toBeUndefined();
    expect(mockPut).toHaveBeenCalledWith('/api/classes/lop-1/students/hs-1');
  });

  it('removeStudentFromClass gọi DELETE và trả undefined', async () => {
    await expect(removeStudentFromClass('lop-1', 'hs-1')).resolves.toBeUndefined();
    expect(mockDelete).toHaveBeenCalledWith('/api/classes/lop-1/students/hs-1');
  });

  it('lỗi STUDENT_ALREADY_IN_CLASS có nhãn tiếng Việt riêng', () => {
    const error = new Sprint4ApiError(
      409,
      'STUDENT_ALREADY_IN_CLASS',
      'Học sinh đã thuộc lớp khác.',
    );
    expect(sprint4ErrorMessage(error)).toBe('Học sinh đã thuộc lớp khác.');
  });

  it('sprint4ErrorMessage dịch code STUDENT_ALREADY_IN_CLASS từ lỗi axios', () => {
    expect(sprint4ErrorMessage(axiosConflict('STUDENT_ALREADY_IN_CLASS'))).toBe(
      'Học sinh đã thuộc lớp khác.',
    );
  });
});

describe('chuyển lớp (D3)', () => {
  it('xoá khỏi lớp cũ rồi mới thêm vào lớp mới', async () => {
    await transferStudent('hs-1', 'lop-1', 'lop-2');

    expect(calls).toEqual(['delete', 'put']);
    expect(mockDelete).toHaveBeenCalledWith('/api/classes/lop-1/students/hs-1');
    expect(mockPut).toHaveBeenCalledWith('/api/classes/lop-2/students/hs-1');
  });

  it('thêm vào lớp mới lỗi thì khôi phục về lớp cũ và ném lỗi gốc', async () => {
    const original = axiosConflict('STUDENT_ALREADY_IN_CLASS');
    mockPut.mockImplementationOnce(() => {
      calls.push('put');
      return Promise.reject(original);
    });

    await expect(transferStudent('hs-1', 'lop-1', 'lop-2')).rejects.toMatchObject({
      code: 'STUDENT_ALREADY_IN_CLASS',
    });
    expect(calls).toEqual(['delete', 'put', 'put']);
    expect(mockPut).toHaveBeenNthCalledWith(1, '/api/classes/lop-2/students/hs-1');
    expect(mockPut).toHaveBeenNthCalledWith(2, '/api/classes/lop-1/students/hs-1');
  });

  it('xoá khỏi lớp cũ lỗi thì không thêm vào lớp mới', async () => {
    mockDelete.mockImplementationOnce(() => {
      calls.push('delete');
      return Promise.reject(new Error('mạng lỗi'));
    });

    await expect(transferStudent('hs-1', 'lop-1', 'lop-2')).rejects.toBeInstanceOf(
      Sprint4ApiError,
    );
    expect(calls).toEqual(['delete']);
    expect(mockPut).not.toHaveBeenCalled();
  });

  it('khôi phục cũng lỗi thì vẫn ném lỗi của lần thêm vào lớp mới', async () => {
    const original = axiosConflict('CLASS_NOT_EDITABLE');
    mockPut
      .mockImplementationOnce(() => {
        calls.push('put');
        return Promise.reject(original);
      })
      .mockImplementationOnce(() => {
        calls.push('put');
        return Promise.reject(new Error('rollback lỗi'));
      });

    await expect(transferStudent('hs-1', 'lop-1', 'lop-2')).rejects.toMatchObject({
      code: 'CLASS_NOT_EDITABLE',
    });
    expect(mockPut).toHaveBeenCalledTimes(2);
  });
});

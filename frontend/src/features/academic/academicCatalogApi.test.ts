import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  academicCatalogErrorMessage,
  addCurriculumSubject,
  checkSubjectCode,
  createCurriculum,
  createSubject,
  fetchCurricula,
  fetchCurriculumSubjects,
  fetchSubjects,
  removeCurriculumSubject,
  setCurriculumActive,
  setSubjectActive,
  updateCurriculum,
  updateSubject,
} from './academicCatalogApi';

const mockGet = vi.fn();
const mockPost = vi.fn();
const mockPut = vi.fn();
const mockPatch = vi.fn();
const mockDelete = vi.fn();

vi.mock('../../lib/api', () => ({
  apiClient: {
    get: (...args: unknown[]) => mockGet(...args),
    post: (...args: unknown[]) => mockPost(...args),
    put: (...args: unknown[]) => mockPut(...args),
    patch: (...args: unknown[]) => mockPatch(...args),
    delete: (...args: unknown[]) => mockDelete(...args),
  },
}));

const SUBJECT = {
  id: 's1',
  code: 'TOAN',
  name: 'Toán',
  description: '',
  active: true,
  createdAt: '2026-11-28T00:00:00Z',
  updatedAt: '2026-11-28T00:00:00Z',
  categoryId: null,
  categoryName: null,
  roomRequirement: 'ANY',
};

const CURRICULUM = {
  id: 'c1',
  orgId: 'o1',
  code: 'CT-2026',
  name: 'Chương trình 2026',
  description: '',
  gradeLevel: '10',
  majorCode: null,
  isActive: true,
  version: 0,
  subjectCount: 1,
  createdAt: '2026-11-28T00:00:00Z',
  updatedAt: '2026-11-28T00:00:00Z',
};

describe('academicCatalogApi', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockGet.mockResolvedValue({ data: [] });
    mockPost.mockResolvedValue({ data: SUBJECT });
    mockPut.mockResolvedValue({ data: SUBJECT });
    mockPatch.mockResolvedValue({ data: SUBJECT });
    mockDelete.mockResolvedValue({ data: undefined });
  });

  it('fetchSubjects gọi GET /api/subjects với filter', async () => {
    mockGet.mockResolvedValueOnce({ data: [SUBJECT] });

    await expect(fetchSubjects({ q: 'toan', includeInactive: true })).resolves.toEqual([SUBJECT]);
    expect(mockGet).toHaveBeenCalledWith('/api/subjects', {
      params: { q: 'toan', includeInactive: true },
    });
  });

  it('checkSubjectCode gọi /subjects/check-code với excludeId', async () => {
    mockGet.mockResolvedValueOnce({ data: { exists: false } });

    await checkSubjectCode('TOAN', 's1');
    expect(mockGet).toHaveBeenCalledWith('/api/subjects/check-code', {
      params: { code: 'TOAN', excludeId: 's1' },
    });
  });

  it('createSubject gửi SubjectRequest qua POST /api/subjects', async () => {
    const payload = {
      code: 'TOAN',
      name: 'Toán',
      description: '',
      categoryId: null,
      roomRequirement: 'ANY' as const,
      confirm: false,
    };

    await expect(createSubject(payload)).resolves.toEqual(SUBJECT);
    expect(mockPost).toHaveBeenCalledWith('/api/subjects', payload);
  });

  it('updateSubject gọi PUT /api/subjects/{id}', async () => {
    const payload = {
      code: 'TOAN',
      name: 'Toán nâng cao',
      description: '',
      categoryId: null,
      roomRequirement: 'ANY' as const,
      confirm: false,
    };

    await updateSubject('s1', payload);
    expect(mockPut).toHaveBeenCalledWith('/api/subjects/s1', payload);
  });

  it('setSubjectActive gọi PATCH status', async () => {
    await setSubjectActive('s1', false);
    expect(mockPatch).toHaveBeenCalledWith('/api/subjects/s1/status', { active: false });
  });

  it('fetchCurricula gọi GET /api/curricula với page/size', async () => {
    mockGet.mockResolvedValueOnce({ data: { items: [CURRICULUM], total: 1, page: 1, size: 20, pages: 1 } });

    await expect(fetchCurricula({ q: '2026', isActive: true, page: 1, size: 20 })).resolves.toEqual({
      items: [CURRICULUM],
      total: 1,
      page: 1,
      size: 20,
      pages: 1,
    });
    expect(mockGet).toHaveBeenCalledWith('/api/curricula', {
      params: { q: '2026', isActive: true, page: 1, size: 20 },
    });
  });

  it('updateCurriculum gửi kèm version để BE kiểm soát stale', async () => {
    mockPut.mockResolvedValueOnce({ data: CURRICULUM });

    const payload = { code: 'CT-2026', name: 'CT 2026', description: '', gradeLevel: '10', majorCode: null, version: 3 };
    await updateCurriculum('c1', payload);
    expect(mockPut).toHaveBeenCalledWith('/api/curricula/c1', payload);
  });

  it('setCurriculumActive gọi PATCH status', async () => {
    mockPatch.mockResolvedValueOnce({ data: CURRICULUM });

    await setCurriculumActive('c1', true);
    expect(mockPatch).toHaveBeenCalledWith('/api/curricula/c1/status', { active: true });
  });

  it('fetchCurriculumSubjects / add / remove dùng đúng path subjects', async () => {
    mockGet.mockResolvedValueOnce({ data: [] });
    await fetchCurriculumSubjects('c1');
    expect(mockGet).toHaveBeenCalledWith('/api/curricula/c1/subjects');

    const payload = {
      subjectId: 's1',
      sequenceNo: 1,
      requiredSessions: 20,
      sessionMinutes: 45,
      sessionsPerWeek: 2,
      theoryHours: 15,
      practiceHours: 5,
      isRequired: true,
      notes: '',
      prerequisiteSubjectIds: [],
    };
    await addCurriculumSubject('c1', payload);
    expect(mockPost).toHaveBeenCalledWith('/api/curricula/c1/subjects', payload);

    await removeCurriculumSubject('c1', 's1');
    expect(mockDelete).toHaveBeenCalledWith('/api/curricula/c1/subjects/s1');
  });

  it('createCurriculum gọi POST /api/curricula', async () => {
    mockPost.mockResolvedValueOnce({ data: CURRICULUM });
    const payload = { code: 'CT-2026', name: 'CT 2026', description: '', gradeLevel: '10', majorCode: null };

    await createCurriculum(payload);
    expect(mockPost).toHaveBeenCalledWith('/api/curricula', payload);
  });

  it('đổi lỗi SUBJECT_CODE_EXISTS sang tiếng Việt', async () => {
    mockPost.mockRejectedValueOnce({ response: { status: 409, data: { message: 'SUBJECT_CODE_EXISTS' } } });

    await expect(createSubject({ code: 'TOAN' } as never)).rejects.toThrow('đã tồn tại');
  });

  it('giữ message lỗi do BE trả về khi không có mã biết', async () => {
    expect(academicCatalogErrorMessage({ response: { status: 400, data: { message: 'Tên môn không được trống' } } }))
      .toBe('Tên môn không được trống');
  });
});

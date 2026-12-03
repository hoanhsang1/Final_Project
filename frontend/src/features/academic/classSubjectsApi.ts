import { apiClient } from '../../lib/api';
import { getApiCode } from '../platform/errorCodes';
import { isVietnameseText } from '../platform/vietnameseText';
import { ACADEMIC_ERROR_MESSAGES, MSG_ACADEMIC } from './academicCatalogMessages';
import { CLASS_SUBJECT_ERROR_MESSAGES, MSG_CLASS_SUBJECT } from './classSubjectMessages';
import type {
  ApplyClassCurriculumPayload,
  ClassSubject,
  ClassSubjectList,
  ClassSubjectPayload,
  ClassSubjectUpdatePayload,
} from './types';

/**
 * Lỗi môn-của-lớp: mã lỗi luôn là CHUỖI (`getApiCode`), câu hiển thị đã tiếng Việt.
 * Không dùng chung `AcademicCatalogApiError` để màn này không phụ thuộc file danh mục.
 */
export class ClassSubjectApiError extends Error {
  readonly code?: string;
  readonly status?: number;

  constructor(message: string, options: { code?: string; status?: number } = {}) {
    super(message);
    this.name = 'ClassSubjectApiError';
    this.code = options.code;
    this.status = options.status;
  }
}

interface ErrorInfo {
  code?: string;
  status?: number;
  message: string;
}

function errorInfo(error: unknown): ErrorInfo {
  const response = (error as { response?: { status?: number; data?: { message?: unknown } } } | null)
    ?.response;
  const raw = response?.data?.message;
  const fromBody = typeof raw === 'string' ? raw.trim() : '';
  const fromCode = getApiCode(error);
  return {
    code: fromCode ?? (CLASS_SUBJECT_ERROR_MESSAGES[fromBody] ? fromBody : undefined),
    status: response?.status,
    message: fromBody,
  };
}

function vietnameseMessage(info: ErrorInfo): string {
  if (info.code && CLASS_SUBJECT_ERROR_MESSAGES[info.code]) {
    return CLASS_SUBJECT_ERROR_MESSAGES[info.code];
  }
  if (info.code && ACADEMIC_ERROR_MESSAGES[info.code]) return ACADEMIC_ERROR_MESSAGES[info.code];
  if (
    info.message &&
    !CLASS_SUBJECT_ERROR_MESSAGES[info.message] &&
    isVietnameseText(info.message)
  ) {
    return info.message;
  }
  if (info.status === undefined) return MSG_ACADEMIC.LOAD_ERROR;
  if (info.status === 401) return ACADEMIC_ERROR_MESSAGES.SESSION_EXPIRED;
  if (info.status === 403) return CLASS_SUBJECT_ERROR_MESSAGES.FORBIDDEN;
  if (info.status === 404) return CLASS_SUBJECT_ERROR_MESSAGES.CLASS_NOT_FOUND;
  if (info.status === 409) return CLASS_SUBJECT_ERROR_MESSAGES.VERSION_CONFLICT;
  return MSG_ACADEMIC.SAVE_ERROR;
}

function toClassSubjectApiError(error: unknown): ClassSubjectApiError {
  const info = errorInfo(error);
  return new ClassSubjectApiError(vietnameseMessage(info), {
    code: info.code,
    status: info.status,
  });
}

async function request<T>(fn: () => Promise<{ data: T }>): Promise<T> {
  try {
    const { data } = await fn();
    return data;
  } catch (error) {
    throw toClassSubjectApiError(error);
  }
}

/** Câu lỗi cho người dùng cuối (đã tiếng Việt). */
export function classSubjectErrorMessage(error: unknown): string {
  if (error instanceof ClassSubjectApiError) return error.message;
  return vietnameseMessage(errorInfo(error));
}

const base = (classId: string) => `/api/classes/${encodeURIComponent(classId)}/subjects`;

/** `GET /api/classes/{id}/subjects`. */
export const fetchClassSubjects = (classId: string): Promise<ClassSubjectList> =>
  request(() => apiClient.get<ClassSubjectList>(base(classId)));

/** `POST /api/classes/{id}/subjects`. */
export const addClassSubject = (
  classId: string,
  payload: ClassSubjectPayload,
): Promise<ClassSubject> => request(() => apiClient.post<ClassSubject>(base(classId), payload));

/** `PUT /api/classes/{id}/subjects/{subjectId}` — gửi kèm `version` của lớp. */
export const updateClassSubject = (
  classId: string,
  subjectId: string,
  payload: ClassSubjectUpdatePayload,
): Promise<ClassSubject> =>
  request(() =>
    apiClient.put<ClassSubject>(`${base(classId)}/${encodeURIComponent(subjectId)}`, payload),
  );

/** `DELETE /api/classes/{id}/subjects/{subjectId}`. */
export const removeClassSubject = (classId: string, subjectId: string): Promise<void> =>
  request(() =>
    apiClient.delete<void>(`${base(classId)}/${encodeURIComponent(subjectId)}`),
  ).then(() => undefined);

/** `PUT /api/classes/{id}/curriculum` — áp chương trình, giữ môn nhập tay. */
export const applyClassCurriculum = (
  classId: string,
  payload: ApplyClassCurriculumPayload,
): Promise<ClassSubjectList> =>
  request(() =>
    apiClient.put<ClassSubjectList>(
      `/api/classes/${encodeURIComponent(classId)}/curriculum`,
      payload,
    ),
  );

/** Nhãn nguồn của một dòng môn. */
export function classSubjectSourceLabel(source: string): string {
  if (source === 'CURRICULUM') return MSG_CLASS_SUBJECT.SOURCE_CURRICULUM;
  if (source === 'MANUAL') return MSG_CLASS_SUBJECT.SOURCE_MANUAL;
  return MSG_CLASS_SUBJECT.SOURCE_LEGACY;
}

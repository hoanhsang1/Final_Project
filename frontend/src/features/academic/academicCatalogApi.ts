import { apiClient } from '../../lib/api';
import { getApiCode } from '../platform/errorCodes';
import { isVietnameseText } from '../platform/vietnameseText';
import { ACADEMIC_ERROR_MESSAGES, MSG_ACADEMIC } from './academicCatalogMessages';
import type {
  Curriculum,
  CurriculumPayload,
  CurriculumQuery,
  CurriculumSubject,
  CurriculumSubjectPayload,
  CurriculumUpdatePayload,
  PageResponse,
  Subject,
  SubjectCodeCheck,
  SubjectPayload,
  SubjectQuery,
} from './types';

/** Lỗi academic đã chuẩn hoá: mã lỗi luôn là CHUỖI (xem `getApiCode`). */
export class AcademicCatalogApiError extends Error {
  readonly code?: string;
  readonly status?: number;

  constructor(message: string, options: { code?: string; status?: number } = {}) {
    super(message);
    this.name = 'AcademicCatalogApiError';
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
    // Một số controller nhét mã lỗi vào `message` thay vì `code`.
    code: fromCode ?? (ACADEMIC_ERROR_MESSAGES[fromBody] ? fromBody : undefined),
    status: response?.status,
    message: fromBody,
  };
}

function vietnameseMessage(info: ErrorInfo): string {
  if (info.code && ACADEMIC_ERROR_MESSAGES[info.code]) return ACADEMIC_ERROR_MESSAGES[info.code];
  if (
    info.message &&
    !ACADEMIC_ERROR_MESSAGES[info.message] &&
    isVietnameseText(info.message)
  ) {
    return info.message;
  }
  if (info.status === undefined) return MSG_ACADEMIC.LOAD_ERROR;
  if (info.status === 401) return ACADEMIC_ERROR_MESSAGES.SESSION_EXPIRED;
  if (info.status === 403) return ACADEMIC_ERROR_MESSAGES.FORBIDDEN;
  return MSG_ACADEMIC.SAVE_ERROR;
}

function toAcademicCatalogApiError(error: unknown): AcademicCatalogApiError {
  const info = errorInfo(error);
  return new AcademicCatalogApiError(vietnameseMessage(info), { code: info.code, status: info.status });
}

async function request<T>(fn: () => Promise<{ data: T }>): Promise<T> {
  try {
    const { data } = await fn();
    return data;
  } catch (error) {
    throw toAcademicCatalogApiError(error);
  }
}

/** Câu lỗi hiển thị cho người dùng cuối (đã là tiếng Việt). */
export function academicCatalogErrorMessage(error: unknown): string {
  if (error instanceof AcademicCatalogApiError) return error.message;
  return vietnameseMessage(errorInfo(error));
}

/* ── Môn học ──────────────────────────────────────────────────────────────── */

const SUBJECTS = '/api/subjects';

export const fetchSubjects = ({ q, includeInactive }: SubjectQuery): Promise<Subject[]> =>
  request(() => apiClient.get<Subject[]>(SUBJECTS, { params: { q, includeInactive } }));


export const checkSubjectCode = (code: string, excludeId?: string): Promise<SubjectCodeCheck> =>
  request(() => apiClient.get<SubjectCodeCheck>(`${SUBJECTS}/check-code`, {
    params: { code, excludeId },
  }));

export const createSubject = (payload: SubjectPayload): Promise<Subject> =>
  request(() => apiClient.post<Subject>(SUBJECTS, payload));

export const updateSubject = (id: string, payload: SubjectPayload): Promise<Subject> =>
  request(() => apiClient.put<Subject>(`${SUBJECTS}/${encodeURIComponent(id)}`, payload));

export const setSubjectActive = (id: string, active: boolean): Promise<Subject> =>
  request(() => apiClient.patch<Subject>(`${SUBJECTS}/${encodeURIComponent(id)}/status`, { active }));

/* ── Chương trình đào tạo ─────────────────────────────────────────────────── */

const CURRICULA = '/api/curricula';

export const fetchCurricula = ({
  q,
  isActive,
  page = 1,
  size = 20,
}: CurriculumQuery): Promise<PageResponse<Curriculum>> =>
  request(() => apiClient.get<PageResponse<Curriculum>>(CURRICULA, {
    params: { q, isActive, page, size },
  }));

export const fetchCurriculum = (id: string): Promise<Curriculum> =>
  request(() => apiClient.get<Curriculum>(`${CURRICULA}/${encodeURIComponent(id)}`));

export const createCurriculum = (payload: CurriculumPayload): Promise<Curriculum> =>
  request(() => apiClient.post<Curriculum>(CURRICULA, payload));

export const updateCurriculum = (id: string, payload: CurriculumUpdatePayload): Promise<Curriculum> =>
  request(() => apiClient.put<Curriculum>(`${CURRICULA}/${encodeURIComponent(id)}`, payload));

export const setCurriculumActive = (id: string, active: boolean): Promise<Curriculum> =>
  request(() => apiClient.patch<Curriculum>(`${CURRICULA}/${encodeURIComponent(id)}/status`, { active }));

export const fetchCurriculumSubjects = (id: string): Promise<CurriculumSubject[]> =>
  request(() => apiClient.get<CurriculumSubject[]>(`${CURRICULA}/${encodeURIComponent(id)}/subjects`));

export const addCurriculumSubject = (
  id: string,
  payload: CurriculumSubjectPayload,
): Promise<CurriculumSubject> =>
  request(() => apiClient.post<CurriculumSubject>(
    `${CURRICULA}/${encodeURIComponent(id)}/subjects`, payload,
  ));

export const removeCurriculumSubject = (id: string, subjectId: string): Promise<void> =>
  request(() => apiClient.delete(
    `${CURRICULA}/${encodeURIComponent(id)}/subjects/${encodeURIComponent(subjectId)}`,
  )).then(() => undefined);

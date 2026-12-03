/** DTO phía FE cho môn học / chương trình đào tạo — khớp BE PeopleService. */

export type RoomRequirement = 'ANY' | 'COMPUTER';

export interface Subject {
  id: string;
  code: string;
  name: string;
  description: string | null;
  active: boolean;
  createdAt: string;
  updatedAt: string;
  categoryId: string | null;
  categoryName: string | null;
  roomRequirement: RoomRequirement;
}

export interface SubjectPayload {
  code: string;
  name: string;
  description?: string | null;
  categoryId?: string | null;
  roomRequirement: RoomRequirement;
  /** BE yêu cầu xác nhận khi đổi phân loại mà môn đang được dùng. */
  confirm?: boolean;
}

export interface SubjectCodeCheck {
  code: string;
  available: boolean;
  existingId: string | null;
}

export interface SubjectQuery {
  q?: string;
  includeInactive?: boolean;
}


export interface Curriculum {
  id: string;
  orgId: string;
  code: string;
  name: string;
  description: string | null;
  gradeLevel: string | null;
  majorCode: string | null;
  isActive: boolean;
  version: number;
  subjectCount: number;
  createdAt: string;
  updatedAt: string;
}

/* ── Môn của lớp (class_subject) ─────────────────────────────────────────── */

export type ClassSubjectSource = 'CURRICULUM' | 'MANUAL' | 'LEGACY';

/** `GET /api/classes/{id}/subjects` — một dòng môn của lớp. */
export interface ClassSubject {
  classId: string;
  subjectId: string;
  subjectCode: string | null;
  subjectName: string | null;
  source: ClassSubjectSource | string;
  curriculumId: string | null;
  requiredSessions: number | null;
  plannedSessions: number | null;
  sessionMinutes: number | null;
  /** D8 — NULL nghĩa là chưa đặt, BE dùng mặc định 2. */
  sessionsPerWeek: number | null;
  /** D9 — NULL nghĩa là chưa đặt, BE dùng mặc định 1. */
  stageNo: number | null;
  categoryId: string | null;
  roomRequirement: RoomRequirement | null;
  teacherId: string | null;
  teacherName: string | null;
  isPrimary: boolean;
  status: string;
}

export interface ClassSubjectList {
  classId: string;
  curriculumId: string | null;
  subjects: ClassSubject[];
}

/** `POST /api/classes/{id}/subjects`. */
export interface ClassSubjectPayload {
  subjectId: string;
  plannedSessions: number;
  sessionMinutes: number;
  sessionsPerWeek?: number;
  stageNo?: number;
  teacherId?: string | null;
}

/** `PUT /api/classes/{id}/subjects/{subjectId}` — `version` là version của LỚP. */
export interface ClassSubjectUpdatePayload {
  plannedSessions?: number;
  sessionMinutes?: number;
  sessionsPerWeek?: number;
  stageNo?: number;
  teacherId?: string | null;
  version: number;
}

/** `PUT /api/classes/{id}/curriculum` — `version` là version của LỚP. */
export interface ApplyClassCurriculumPayload {
  curriculumId: string;
  version: number;
  confirmReplace?: boolean;
  keepManualSubjects?: boolean;
}

export interface CurriculumPayload {
  code: string;
  name: string;
  description?: string | null;
  gradeLevel?: string | null;
  majorCode?: string | null;
}

export interface CurriculumUpdatePayload extends CurriculumPayload {
  version: number;
}

export interface CurriculumQuery {
  q?: string;
  isActive?: boolean;
  page?: number;
  size?: number;
}

export interface PageResponse<T> {
  items: T[];
  total: number;
  page: number;
  size: number;
  pages: number;
}

export interface CurriculumSubject {
  curriculumId: string;
  subjectId: string;
  subjectCode: string;
  subjectName: string;
  sequenceNo: number;
  requiredSessions: number;
  sessionMinutes: number;
  sessionsPerWeek: number | null;
  theoryHours: number | null;
  practiceHours: number | null;
  isRequired: boolean;
  notes: string | null;
}

export interface CurriculumSubjectPayload {
  subjectId: string;
  sequenceNo: number;
  requiredSessions: number;
  sessionMinutes: number;
  sessionsPerWeek?: number | null;
  theoryHours?: number | null;
  practiceHours?: number | null;
  isRequired?: boolean;
  notes?: string | null;
  prerequisiteSubjectIds?: string[];
}

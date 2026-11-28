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

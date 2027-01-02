import { api } from '@/services/http'
import type {
  AutoScheduleRequest,
  AutoScheduleResult,
  AvailableRoom,
  ClassSlotRule,
  ClassSlotRules,
  OrgScheduleSetting,
  PendingAvailabilityResponse,
  RoomSuggestion,
  ScheduleDraftConfirmResult,
  ScheduleDraftDetail,
  ScheduleDraftItem,
  ScheduleDraftPatch,
  ScheduleDraftRequest,
  ScheduleDraftSummary,
  ManualDraftItemRequest,
  ScheduleInput,
  ScheduleSession,
  ScheduleTimeSlot,
  ScheduleTimeSlotInput,
  TeacherAvailability,
  TeacherAvailabilityEntry,
  TeacherAvailabilityKind,
  TeacherAvailabilityRequestItem,
  TeacherConstraint,
  TeacherUnavailableTime,
  TeacherWorkloadDefault,
} from '@/features/schedule/types'

export const schedulesApi = {
  async list(
    departmentId: string,
    params: { from?: string; to?: string; classId?: string; roomId?: string },
  ): Promise<ScheduleSession[]> {
    const { data } = await api.get<ScheduleSession[]>(`/api/departments/${departmentId}/schedules`, {
      params,
    })
    return data
  },

  /** Lịch chính thức của một phòng học trên toàn tổ chức (không bao gồm draft). */
  async byRoom(
    roomId: string,
    params: { from?: string; to?: string },
  ): Promise<ScheduleSession[]> {
    const { data } = await api.get<ScheduleSession[]>(`/api/schedules/rooms/${roomId}`, {
      params,
    })
    return data
  },

  async create(departmentId: string, input: ScheduleInput): Promise<ScheduleSession> {
    const { data } = await api.post<ScheduleSession>(
      `/api/departments/${departmentId}/schedules`,
      input,
    )
    return data
  },

  async update(
    departmentId: string,
    sessionId: string,
    input: ScheduleInput,
  ): Promise<ScheduleSession> {
    const { data } = await api.put<ScheduleSession>(
      `/api/departments/${departmentId}/schedules/${sessionId}`,
      input,
    )
    return data
  },

  async cancel(departmentId: string, sessionId: string): Promise<ScheduleSession> {
    const { data } = await api.post<ScheduleSession>(
      `/api/departments/${departmentId}/schedules/${sessionId}/cancel`,
    )
    return data
  },

  async remove(departmentId: string, sessionId: string): Promise<void> {
    await api.delete(`/api/departments/${departmentId}/schedules/${sessionId}`)
  },

  async roomSuggestions(
    departmentId: string,
    params: { startTime?: string; endTime?: string; classId?: string },
  ): Promise<RoomSuggestion[]> {
    const { data } = await api.get<RoomSuggestion[]>(
      `/api/departments/${departmentId}/schedules/room-suggestions`,
      { params },
    )
    return data
  },

  async availableRooms(params: {
    dateFrom: string
    dateTo: string
    sessionDays?: number[]
  }): Promise<AvailableRoom[]> {
    const { data } = await api.get<AvailableRoom[]>('/api/schedules/available-rooms', {
      params: {
        dateFrom: params.dateFrom,
        dateTo: params.dateTo,
        sessionDays: params.sessionDays?.join(',') || undefined,
      },
    })
    return data
  },

  async mine(params: { from?: string; to?: string }): Promise<ScheduleSession[]> {
    const { data } = await api.get<ScheduleSession[]>('/api/schedules/me', { params })
    return data
  },

  /** @deprecated Tạo lịch trực tiếp không qua nháp; dùng scheduleDraftsApi thay thế. */
  async autoGenerate(departmentId: string, request: AutoScheduleRequest): Promise<AutoScheduleResult> {
    const { data } = await api.post<AutoScheduleResult>(
      `/api/departments/${departmentId}/schedules/auto-generate`,
      request,
    )
    return data
  },
}

export const scheduleDraftsApi = {
  async create(departmentId: string, request: ScheduleDraftRequest): Promise<ScheduleDraftDetail> {
    const { data } = await api.post<ScheduleDraftDetail>(
      `/api/departments/${departmentId}/schedules/drafts`,
      request,
    )
    return data
  },

  async list(departmentId: string, status?: string): Promise<ScheduleDraftSummary[]> {
    const { data } = await api.get<ScheduleDraftSummary[]>(
      `/api/departments/${departmentId}/schedules/drafts`,
      { params: { status: status || undefined } },
    )
    return data
  },

  async detail(departmentId: string, draftId: string, week: number): Promise<ScheduleDraftDetail> {
    const { data } = await api.get<ScheduleDraftDetail>(
      `/api/departments/${departmentId}/schedules/drafts/${draftId}`,
      { params: { week } },
    )
    return data
  },

  async patchItem(
    departmentId: string,
    draftId: string,
    itemId: string,
    patch: ScheduleDraftPatch,
  ): Promise<ScheduleDraftItem> {
    const { data } = await api.patch<ScheduleDraftItem>(
      `/api/departments/${departmentId}/schedules/drafts/${draftId}/items/${itemId}`,
      patch,
    )
    return data
  },

  async addManualItem(
    departmentId: string,
    draftId: string,
    input: ManualDraftItemRequest,
  ): Promise<ScheduleDraftDetail> {
    const { data } = await api.post<ScheduleDraftDetail>(
      `/api/departments/${departmentId}/schedules/drafts/${draftId}/items/manual`,
      input,
    )
    return data
  },

  /** 409 là kết quả nghiệp vụ (rollback toàn bộ) — trả về danh sách buổi lỗi thay vì ném lỗi. */
  async confirm(departmentId: string, draftId: string): Promise<ScheduleDraftConfirmResult> {
    const response = await api.post<ScheduleDraftConfirmResult>(
      `/api/departments/${departmentId}/schedules/drafts/${draftId}/confirm`,
      undefined,
      { validateStatus: (status) => status === 200 || status === 409 },
    )
    return response.data
  },

  async discard(departmentId: string, draftId: string): Promise<void> {
    await api.delete(`/api/departments/${departmentId}/schedules/drafts/${draftId}`)
  },

  async submit(departmentId: string, draftId: string, note?: string): Promise<ScheduleDraftDetail> {
    const { data } = await api.post<ScheduleDraftDetail>(
      `/api/departments/${departmentId}/schedules/drafts/${draftId}/submit`,
      { note },
    )
    return data
  },

  async approve(departmentId: string, draftId: string, note?: string): Promise<ScheduleDraftDetail> {
    const { data } = await api.post<ScheduleDraftDetail>(
      `/api/departments/${departmentId}/schedules/drafts/${draftId}/approve`,
      { note },
    )
    return data
  },

  async requestRevision(
    departmentId: string,
    draftId: string,
    note?: string,
    itemIds?: string[],
  ): Promise<ScheduleDraftDetail> {
    const { data } = await api.post<ScheduleDraftDetail>(
      `/api/departments/${departmentId}/schedules/drafts/${draftId}/request-revision`,
      { note, itemIds },
    )
    return data
  },

  async reject(departmentId: string, draftId: string, note?: string): Promise<ScheduleDraftDetail> {
    const { data } = await api.post<ScheduleDraftDetail>(
      `/api/departments/${departmentId}/schedules/drafts/${draftId}/reject`,
      { note },
    )
    return data
  },

  async publish(departmentId: string, draftId: string): Promise<ScheduleDraftConfirmResult> {
    const response = await api.post<ScheduleDraftConfirmResult>(
      `/api/departments/${departmentId}/schedules/drafts/${draftId}/publish`,
      undefined,
      { validateStatus: (status) => status === 200 || status === 409 },
    )
    return response.data
  },

  async facultyDrafts(
    facultyDepartmentId?: string,
    status?: string,
  ): Promise<ScheduleDraftSummary[]> {
    const { data } = await api.get<ScheduleDraftSummary[]>('/api/schedules/faculty-drafts', {
      params: { facultyDepartmentId, status },
    })
    return data
  },
}

export const scheduleConfigApi = {
  async timeSlots(): Promise<ScheduleTimeSlot[]> {
    const { data } = await api.get<{ slots: ScheduleTimeSlot[] }>(
      '/api/schedule-config/time-slots',
    )
    return data.slots
  },

  async saveTimeSlots(slots: ScheduleTimeSlotInput[]): Promise<ScheduleTimeSlot[]> {
    const { data } = await api.put<{ slots: ScheduleTimeSlot[] }>(
      '/api/schedule-config/time-slots',
      { slots },
    )
    return data.slots
  },

  async classRules(classId: string): Promise<ClassSlotRule[]> {
    const { data } = await api.get<ClassSlotRules>(
      `/api/schedule-config/classes/${classId}/slot-rules`,
    )
    return data.rules
  },

  async saveClassRules(classId: string, rules: ClassSlotRule[]): Promise<ClassSlotRule[]> {
    const { data } = await api.put<ClassSlotRules>(
      `/api/schedule-config/classes/${classId}/slot-rules`,
      { rules },
    )
    return data.rules
  },

  async teacherAvailability(teacherId: string): Promise<TeacherAvailabilityEntry[]> {
    const { data } = await api.get<TeacherAvailability>(
      `/api/schedule-config/teachers/${teacherId}/availability`,
    )
    return data.entries
  },

  async saveTeacherAvailability(
    teacherId: string,
    entries: TeacherAvailabilityEntry[],
  ): Promise<TeacherAvailabilityEntry[]> {
    const { data } = await api.put<TeacherAvailability>(
      `/api/schedule-config/teachers/${teacherId}/availability`,
      { entries },
    )
    return data.entries
  },

  async orgSettings(): Promise<OrgScheduleSetting> {
    const { data } = await api.get<OrgScheduleSetting>('/api/schedule-config/org-settings')
    return data
  },

  async saveOrgSettings(setting: OrgScheduleSetting): Promise<OrgScheduleSetting> {
    const { data } = await api.put<OrgScheduleSetting>('/api/schedule-config/org-settings', {
      allowedWeekdays: setting.allowedWeekdays,
      morningEndTime: setting.morningEndTime.slice(0, 5),
      afternoonEndTime: setting.afternoonEndTime.slice(0, 5),
    })
    return data
  },

  async availabilityRequests(status = 'PENDING'): Promise<PendingAvailabilityResponse> {
    const { data } = await api.get<PendingAvailabilityResponse>(
      '/api/schedules/availability-requests',
      { params: { status } },
    )
    return data
  },

  async approveWeekly(teacherId: string, id: string): Promise<void> {
    await api.patch(`/api/schedules/teachers/${teacherId}/availability/${id}/approve`)
  },

  async rejectWeekly(teacherId: string, id: string, rejectReason?: string): Promise<void> {
    await api.patch(`/api/schedules/teachers/${teacherId}/availability/${id}/reject`, {
      rejectReason: rejectReason || undefined,
    })
  },

  async approveAdHoc(teacherId: string, id: string): Promise<void> {
    await api.patch(`/api/schedules/teachers/${teacherId}/unavailable-times/${id}/approve`)
  },

  async rejectAdHoc(teacherId: string, id: string, rejectReason?: string): Promise<void> {
    await api.patch(`/api/schedules/teachers/${teacherId}/unavailable-times/${id}/reject`, {
      rejectReason: rejectReason || undefined,
    })
  },

  async myAvailability(): Promise<TeacherAvailabilityRequestItem[]> {
    const { data } = await api.get<TeacherAvailabilityRequestItem[]>(
      '/api/schedules/teachers/me/availability',
    )
    return data
  },

  async requestMyAvailability(payload: {
    weekday: number
    fromPeriod: number
    toPeriod: number
    kind: TeacherAvailabilityKind
    reason?: string
  }): Promise<TeacherAvailabilityRequestItem> {
    const { data } = await api.post<TeacherAvailabilityRequestItem>(
      '/api/schedules/teachers/me/availability',
      payload,
    )
    return data
  },

  async myUnavailableTimes(): Promise<TeacherUnavailableTime[]> {
    const { data } = await api.get<TeacherUnavailableTime[]>(
      '/api/schedules/teachers/me/unavailable-times',
    )
    return data
  },

  async requestMyUnavailableTime(payload: {
    startAt: string
    endAt: string
    reason: string
  }): Promise<TeacherUnavailableTime> {
    const { data } = await api.post<TeacherUnavailableTime>(
      '/api/schedules/teachers/me/unavailable-times',
      payload,
    )
    return data
  },

  async cancelMyUnavailableTime(id: string): Promise<void> {
    await api.delete(`/api/schedules/teachers/me/unavailable-times/${id}`)
  },

  async workloadDefaults(): Promise<TeacherWorkloadDefault[]> {
    const { data } = await api.get<TeacherWorkloadDefault[]>('/api/teachers/workload-defaults')
    return data
  },

  async saveWorkloadDefaults(defaults: TeacherWorkloadDefault[]): Promise<TeacherWorkloadDefault[]> {
    const { data } = await api.put<TeacherWorkloadDefault[]>('/api/teachers/workload-defaults', {
      defaults: defaults.map((d) => ({
        contractType: d.contractType,
        maxPeriodsPerDay: d.maxPeriodsPerDay,
        maxPeriodsPerWeek: d.maxPeriodsPerWeek,
        maxConsecutivePeriods: d.maxConsecutivePeriods,
        minBreakMinutes: d.minBreakMinutes,
      })),
    })
    return data
  },

  async teacherConstraints(userId: string): Promise<TeacherConstraint> {
    const { data } = await api.get<TeacherConstraint>(`/api/teachers/${userId}/constraints`)
    return data
  },

  async saveTeacherConstraints(
    userId: string,
    payload: {
      maxPeriodsPerDay: number | null
      maxPeriodsPerWeek: number | null
      maxConsecutivePeriods: number | null
      minBreakMinutes: number | null
      note: string | null
    },
  ): Promise<TeacherConstraint> {
    const { data } = await api.put<TeacherConstraint>(`/api/teachers/${userId}/constraints`, payload)
    return data
  },
}

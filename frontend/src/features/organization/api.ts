import { api } from '@/services/http'
import type {
  AppNotification,
  CreateMemberInput,
  CreatedMember,
  Department,
  DepartmentInput,
  DepartmentModuleImpact,
  Member,
  MemberDetail,
  OrganizationModule,
  OrganizationModuleStatus,
  Position,
  PositionCloneResult,
  PositionInput,
  Specialty,
  SpecialtyInput,
  TransferRequest,
} from '@/features/organization/types'
import type { PermissionDefinition } from '@/features/workflows/types'

export const departmentsApi = {
  async list(): Promise<Department[]> {
    const { data } = await api.get<Department[]>('/departments')
    return data
  },

  async byId(id: string): Promise<Department> {
    const { data } = await api.get<Department>(`/departments/${id}`)
    return data
  },

  async create(input: DepartmentInput): Promise<Department> {
    const { data } = await api.post<Department>('/departments', {
      name: input.name,
      description: input.description,
      moduleCodes: input.moduleCodes,
    })
    return data
  },

  async update(id: string, input: DepartmentInput): Promise<Department> {
    const { data } = await api.put<Department>(`/departments/${id}`, {
      name: input.name,
      description: input.description,
      moduleCodes: input.moduleCodes,
    })
    return data
  },

  async remove(id: string): Promise<void> {
    await api.delete(`/departments/${id}`)
  },

  async availablePermissions(id: string): Promise<PermissionDefinition[]> {
    const { data } = await api.get<PermissionDefinition[]>(
      `/departments/${id}/available-permissions`,
    )
    return data
  },

  async moduleImpact(id: string, moduleCodes: string[]): Promise<DepartmentModuleImpact> {
    const { data } = await api.get<DepartmentModuleImpact>(`/departments/${id}/module-impact`, {
      params: { moduleCodes },
    })
    return data
  },

  async members(departmentId: string): Promise<Member[]> {
    const { data } = await api.get<Member[]>(`/departments/${departmentId}/members`)
    return data
  },

  async unassignedMembers(): Promise<Member[]> {
    const { data } = await api.get<Member[]>('/members/unassigned')
    return data
  },

  async memberDetail(departmentId: string, userId: string): Promise<MemberDetail> {
    const { data } = await api.get<MemberDetail>(`/departments/${departmentId}/members/${userId}`)
    return data
  },

  async createMember(input: CreateMemberInput): Promise<CreatedMember> {
    const { departmentId, ...rest } = input
    if (!departmentId) {
      const { data } = await api.post<CreatedMember>('/members', rest)
      return data
    }
    const { data } = await api.post<CreatedMember>(`/departments/${departmentId}/members`, rest)
    return data
  },

  async provisionAccount(
    userId: string,
    input: { username: string; email: string },
  ): Promise<CreatedMember> {
    const { data } = await api.post<CreatedMember>(`/members/${userId}/account`, input)
    return data
  },

  async updatePositions(
    departmentId: string,
    userId: string,
    positionIds: string[],
    reason?: string,
  ): Promise<Member> {
    const { data } = await api.put<Member>(
      `/departments/${departmentId}/members/${userId}/positions`,
      { positionIds, reason },
    )
    return data
  },

  async resetPassword(departmentId: string, userId: string): Promise<{ temporaryPassword: string }> {
    const { data } = await api.post<{ temporaryPassword: string }>(
      `/departments/${departmentId}/members/${userId}/reset-password`,
    )
    return data
  },

  async removeMember(departmentId: string, userId: string): Promise<void> {
    await api.delete(`/departments/${departmentId}/members/${userId}`)
  },
}

export const positionsApi = {
  async list(): Promise<Position[]> {
    const { data } = await api.get<Position[]>('/positions')
    return data
  },

  async create(input: PositionInput): Promise<Position> {
    const { data } = await api.post<Position>('/positions', input)
    return data
  },

  async update(id: string, input: PositionInput): Promise<Position> {
    const { data } = await api.put<Position>(`/positions/${id}`, input)
    return data
  },

  async remove(id: string): Promise<void> {
    await api.delete(`/positions/${id}`)
  },

  async impact(id: string): Promise<{ activeHolders: number }> {
    const { data } = await api.get<{ activeHolders: number }>(`/positions/${id}/impact`)
    return data
  },

  async clone(
    id: string,
    input: { name?: string; departmentId: string },
  ): Promise<PositionCloneResult> {
    const { data } = await api.post<PositionCloneResult>(`/positions/${id}/clone`, input)
    return data
  },
}

export const specialtiesApi = {
  async list(): Promise<Specialty[]> {
    const { data } = await api.get<Specialty[]>('/specialties')
    return data
  },

  async create(input: SpecialtyInput): Promise<Specialty> {
    const { data } = await api.post<Specialty>('/specialties', input)
    return data
  },

  async update(id: string, input: SpecialtyInput): Promise<Specialty> {
    const { data } = await api.put<Specialty>(`/specialties/${id}`, input)
    return data
  },
}

export const transfersApi = {
  async inbox(): Promise<TransferRequest[]> {
    const { data } = await api.get<TransferRequest[]>('/transfer-requests/inbox')
    return data
  },
}

interface RawOrganizationModule {
  code: string
  name: string
  is_core?: boolean | number
  status?: string
  is_locked_by_admin?: boolean | number
}

export const orgModulesApi = {
  /** Chỉ OWNER gọi được: tổ chức lấy từ JWT, không truyền orgId. */
  async mine(): Promise<OrganizationModule[]> {
    const { data } = await api.get<RawOrganizationModule[]>('/api/v1/organizations/my/modules')
    return data.map((row) => ({
      code: row.code,
      name: row.name,
      isCore: row.is_core === true || row.is_core === 1,
      status: (row.status ?? 'not_registered') as OrganizationModuleStatus,
      lockedByAdmin: row.is_locked_by_admin === true || row.is_locked_by_admin === 1,
    }))
  },

  /** Bật/tắt module Optional của tổ chức hiện tại (OWNER). */
  async toggle(code: string, enabled: boolean): Promise<void> {
    await api.patch(`/api/v1/organizations/my/modules/${code}`, { enabled })
  },

  /** Trạng thái module cho mọi vai trò trong tổ chức (dùng để ẩn/hiện menu đúng). */
  async status(): Promise<RawOrganizationModule[]> {
    const { data } = await api.get<RawOrganizationModule[]>('/api/v1/modules/status')
    return data
  },
}

export const notificationsApi = {
  async list(): Promise<AppNotification[]> {
    const { data } = await api.get<AppNotification[]>('/notifications')
    return data
  },

  async markRead(id: string): Promise<void> {
    await api.post(`/notifications/${id}/read`)
  },

  async markAllRead(): Promise<{ updated: number }> {
    const { data } = await api.post<{ updated: number }>('/notifications/read-all')
    return data
  },
}

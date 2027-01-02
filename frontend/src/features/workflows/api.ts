import { api } from '@/services/http'
import type {
  ApprovalInbox,
  Delegation,
  DelegationInput,
  EffectivePermissions,
  PermissionBundle,
  PermissionDefinition,
  PermissionPackageInput,
  ResignationRequest,
  TransferDecisionInput,
  TransferRequest,
  TransferStepCode,
} from '@/features/workflows/types'

export const approvalInboxApi = {
  /** Hộp duyệt hợp nhất: điều chuyển + nghỉ việc + vòng đời lớp. */
  async get(resignationStatus?: string): Promise<ApprovalInbox> {
    const { data } = await api.get<ApprovalInbox>('/users/me/approval-inbox', {
      params: { resignationStatus: resignationStatus || undefined },
    })
    return data
  },
}

export const resignationsApi = {
  async list(departmentId: string, status?: string): Promise<ResignationRequest[]> {
    const { data } = await api.get<ResignationRequest[]>(
      `/departments/${departmentId}/resignation-requests`,
      { params: { status: status || undefined } },
    )
    return data
  },

  async create(
    departmentId: string,
    input: { userId: string; reason: string },
  ): Promise<ResignationRequest> {
    const { data } = await api.post<ResignationRequest>(
      `/departments/${departmentId}/resignation-requests`,
      input,
    )
    return data
  },

  async decide(
    departmentId: string,
    requestId: string,
    decision: 'approve' | 'reject',
    note?: string,
  ): Promise<ResignationRequest> {
    const { data } = await api.post<ResignationRequest>(
      `/departments/${departmentId}/resignation-requests/${requestId}/${decision}`,
      { note },
    )
    return data
  },

  /** Tự phục vụ: yêu cầu nghỉ việc của chính mình. */
  async createMine(userId: string, reason: string): Promise<ResignationRequest> {
    const { data } = await api.post<ResignationRequest>('/users/me/resignation-requests', {
      userId,
      reason,
    })
    return data
  },

  async mine(status?: string): Promise<ResignationRequest[]> {
    const { data } = await api.get<ResignationRequest[]>('/users/me/resignation-requests', {
      params: { status: status || undefined },
    })
    return data
  },
}

export const transferWorkflowApi = {
  async inbox(): Promise<TransferRequest[]> {
    const { data } = await api.get<TransferRequest[]>('/transfer-requests/inbox')
    return data
  },

  async mine(): Promise<TransferRequest[]> {
    const { data } = await api.get<TransferRequest[]>('/transfer-requests/mine')
    return data
  },

  async detail(id: string): Promise<TransferRequest> {
    const { data } = await api.get<TransferRequest>(`/transfer-requests/${id}`)
    return data
  },

  async create(input: {
    userId: string
    toDepartmentId: string
    reason: string
  }): Promise<TransferRequest> {
    const { data } = await api.post<TransferRequest>('/transfer-requests', input)
    return data
  },

  /** Tự phục vụ: nhân sự xin điều chuyển cho chính mình. */
  async createMine(input: {
    userId: string
    toDepartmentId: string
    reason: string
  }): Promise<TransferRequest> {
    const { data } = await api.post<TransferRequest>('/users/me/transfer-requests', input)
    return data
  },

  /** Danh mục phòng ban để chọn đích điều chuyển (không cần quyền quản lý). */
  async transferDepartments(): Promise<{ id: string; name: string }[]> {
    const { data } = await api.get<{ id: string; name: string }[]>(
      '/users/me/transfer-departments',
    )
    return data
  },

  async decide(
    id: string,
    step: TransferStepCode,
    decision: 'approve' | 'reject',
    input: TransferDecisionInput = {},
  ): Promise<TransferRequest> {
    const { data } = await api.post<TransferRequest>(
      `/transfer-requests/${id}/steps/${step}/${decision}`,
      { note: input.note },
    )
    return data
  },

  async cancel(id: string, note?: string): Promise<TransferRequest> {
    const { data } = await api.post<TransferRequest>(`/transfer-requests/${id}/cancel`, { note })
    return data
  },
}

export const delegationsApi = {
  async list(activeOnly = false): Promise<Delegation[]> {
    const { data } = await api.get<Delegation[]>('/api/delegations', {
      params: { activeOnly },
    })
    return data
  },

  async mine(): Promise<Delegation[]> {
    const { data } = await api.get<Delegation[]>('/api/delegations/me')
    return data
  },

  async create(input: DelegationInput): Promise<Delegation> {
    const { data } = await api.post<Delegation>('/api/delegations', {
      ...input,
      scope: 'ORGANIZATION',
    })
    return data
  },

  async update(id: string, input: DelegationInput): Promise<Delegation> {
    const { data } = await api.put<Delegation>(`/api/delegations/${id}`, input)
    return data
  },

  async revoke(id: string, reason?: string): Promise<Delegation> {
    const { data } = await api.post<Delegation>(`/api/delegations/${id}/revoke`, { reason })
    return data
  },
}

export const permissionsApi = {
  async catalog(): Promise<PermissionDefinition[]> {
    const { data } = await api.get<PermissionDefinition[]>('/permissions')
    return data
  },

  async bundles(): Promise<PermissionBundle[]> {
    const { data } = await api.get<PermissionBundle[]>('/permission-bundles')
    return data
  },

  async departmentAvailable(departmentId: string): Promise<PermissionDefinition[]> {
    const { data } = await api.get<PermissionDefinition[]>(
      `/departments/${departmentId}/available-permissions`,
    )
    return data
  },
}

export const permissionPackagesApi = {
  async list(params?: { q?: string; scopeType?: string; activeOnly?: boolean }): Promise<PermissionBundle[]> {
    const { data } = await api.get<PermissionBundle[]>('/api/v1/permission-packages', { params })
    return data
  },

  async create(input: PermissionPackageInput): Promise<PermissionBundle> {
    const { data } = await api.post<PermissionBundle>('/api/v1/permission-packages', input)
    return data
  },

  async update(id: string, input: PermissionPackageInput): Promise<PermissionBundle> {
    const { data } = await api.put<PermissionBundle>(`/api/v1/permission-packages/${id}`, input)
    return data
  },

  async clone(id: string, name?: string): Promise<PermissionBundle> {
    const { data } = await api.post<PermissionBundle>(`/api/v1/permission-packages/${id}/clone`, {
      name,
    })
    return data
  },

  async setStatus(id: string, active: boolean): Promise<PermissionBundle> {
    const { data } = await api.patch<PermissionBundle>(`/api/v1/permission-packages/${id}/status`, {
      active,
    })
    return data
  },
}

export const effectivePermissionsApi = {
  async me(): Promise<EffectivePermissions> {
    const { data } = await api.get<EffectivePermissions>('/users/me/permissions')
    return data
  },

  async member(departmentId: string, userId: string): Promise<EffectivePermissions> {
    const { data } = await api.get<EffectivePermissions>(
      `/departments/${departmentId}/members/${userId}/permissions`,
    )
    return data
  },
}

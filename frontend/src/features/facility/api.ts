import { api } from '@/services/http'
import type {
  ApprovedCostReport,
  ComponentRegistrationInput,
  ComponentStockReport,
  ComponentUpdateInput,
  Computer,
  ComputerComponent,
  ComputerDetail,
  ComputerIncidentReportRow,
  CreateStockIssueInput,
  DirectStockIssueInput,
  Equipment,
  EquipmentInput,
  EscalationRule,
  FacilityIssue,
  FacilityReportOverview,
  IncidentDetail,
  IncidentListItem,
  IssueInput,
  PageResponse,
  RepairCompleteInput,
  RepairCost,
  RepairDetail,
  RepairerCandidate,
  RepairerPerformanceRow,
  RepairTask,
  ReportableComputer,
  ReportableRoom,
  Room,
  RoomInput,
  StockIssueRequest,
  StockItem,
  StockItemInput,
  StockMovement,
  StockReturnInput,
  StockSummary,
} from '@/features/facility/types'

export const roomsApi = {
  async list(departmentId: string): Promise<Room[]> {
    const { data } = await api.get<Room[]>(`/api/departments/${departmentId}/facilities/rooms`)
    return data
  },

  async create(departmentId: string, input: RoomInput): Promise<Room> {
    const { data } = await api.post<Room>(`/api/departments/${departmentId}/facilities/rooms`, input)
    return data
  },

  async update(departmentId: string, roomId: string, input: RoomInput): Promise<Room> {
    const { data } = await api.put<Room>(
      `/api/departments/${departmentId}/facilities/rooms/${roomId}`,
      input,
    )
    return data
  },

  async remove(departmentId: string, roomId: string): Promise<void> {
    await api.delete(`/api/departments/${departmentId}/facilities/rooms/${roomId}`)
  },
}

export const equipmentApi = {
  async list(departmentId: string): Promise<Equipment[]> {
    const { data } = await api.get<Equipment[]>(
      `/api/departments/${departmentId}/facilities/equipment`,
    )
    return data
  },

  async create(departmentId: string, input: EquipmentInput): Promise<Equipment> {
    const { data } = await api.post<Equipment>(
      `/api/departments/${departmentId}/facilities/equipment`,
      input,
    )
    return data
  },

  async update(departmentId: string, equipmentId: string, input: EquipmentInput): Promise<Equipment> {
    const { data } = await api.put<Equipment>(
      `/api/departments/${departmentId}/facilities/equipment/${equipmentId}`,
      input,
    )
    return data
  },

  async remove(departmentId: string, equipmentId: string): Promise<void> {
    await api.delete(`/api/departments/${departmentId}/facilities/equipment/${equipmentId}`)
  },
}

export const computersApi = {
  async listByRoom(departmentId: string, roomId: string): Promise<Computer[]> {
    const { data } = await api.get<Computer[]>(
      `/api/departments/${departmentId}/facilities/rooms/${roomId}/computers`,
    )
    return data
  },

  async detail(departmentId: string, computerId: string): Promise<ComputerDetail> {
    const { data } = await api.get<ComputerDetail>(
      `/api/departments/${departmentId}/facilities/computers/${computerId}`,
    )
    return data
  },

  async registerComponent(
    departmentId: string,
    computerId: string,
    input: ComponentRegistrationInput,
  ): Promise<ComputerComponent> {
    const { data } = await api.post<ComputerComponent>(
      `/api/departments/${departmentId}/facilities/computers/${computerId}/components`,
      input,
    )
    return data
  },

  async updateComponent(
    departmentId: string,
    computerId: string,
    componentId: string,
    input: ComponentUpdateInput,
  ): Promise<ComputerComponent> {
    const { data } = await api.put<ComputerComponent>(
      `/api/departments/${departmentId}/facilities/computers/${computerId}/components/${componentId}`,
      input,
    )
    return data
  },
}

export const issuesApi = {
  async list(departmentId: string, status?: string): Promise<FacilityIssue[]> {
    const { data } = await api.get<FacilityIssue[]>(
      `/api/departments/${departmentId}/facilities/issues`,
      { params: status ? { status } : undefined },
    )
    return data
  },

  async report(departmentId: string, input: IssueInput): Promise<FacilityIssue> {
    const { data } = await api.post<FacilityIssue>(
      `/api/departments/${departmentId}/facilities/issues`,
      input,
    )
    return data
  },

  async resolve(departmentId: string, issueId: string): Promise<FacilityIssue> {
    const { data } = await api.post<FacilityIssue>(
      `/api/departments/${departmentId}/facilities/issues/${issueId}/resolve`,
    )
    return data
  },
}

export const facilityContextApi = {
  async isFacilityHead(): Promise<boolean> {
    const { data } = await api.get<{ isFacilityHead: boolean }>('/api/facility/me/facility-head')
    return Boolean(data?.isFacilityHead)
  },
}

export const orgIncidentsApi = {
  async reportableRooms(): Promise<ReportableRoom[]> {
    const { data } = await api.get<ReportableRoom[]>('/api/facility/rooms/reportable')
    return data
  },

  async reportableComputers(roomId: string): Promise<ReportableComputer[]> {
    const { data } = await api.get<ReportableComputer[]>(
      `/api/facility/rooms/${roomId}/computers/reportable`,
    )
    return data
  },

  async report(input: { equipmentId: string; description: string }): Promise<IncidentListItem> {
    const { data } = await api.post<IncidentListItem>('/api/facility/incidents', input)
    return data
  },

  async myReports(params?: {
    status?: string
    page?: number
    size?: number
  }): Promise<PageResponse<IncidentListItem>> {
    const { data } = await api.get<PageResponse<IncidentListItem>>(
      '/api/facility/incidents/my-reports',
      { params },
    )
    return data
  },

  async list(params?: {
    status?: string
    roomId?: string
    departmentId?: string
    unassignedOnly?: boolean
    escalatedOnly?: boolean
    q?: string
    page?: number
    size?: number
  }): Promise<PageResponse<IncidentListItem>> {
    const { data } = await api.get<PageResponse<IncidentListItem>>('/api/facility/incidents', {
      params,
    })
    return data
  },

  async detail(id: string): Promise<IncidentDetail> {
    const { data } = await api.get<IncidentDetail>(`/api/facility/incidents/${id}`)
    return data
  },

  async eligibleRepairers(departmentId?: string): Promise<RepairerCandidate[]> {
    const { data } = await api.get<RepairerCandidate[]>('/api/facility/repairers', {
      params: departmentId ? { departmentId } : undefined,
    })
    return data
  },

  async manualAssign(incidentId: string, assignedTo: string): Promise<IncidentListItem> {
    const { data } = await api.post<IncidentListItem>(
      `/api/facility/incidents/${incidentId}/assign`,
      { assignedTo },
    )
    return data
  },
}

export const repairsApi = {
  async my(status?: string): Promise<RepairTask[]> {
    const { data } = await api.get<RepairTask[]>('/api/facility/repairs/my', {
      params: status ? { status } : undefined,
    })
    return data
  },

  async detail(incidentId: string): Promise<RepairDetail> {
    const { data } = await api.get<RepairDetail>(`/api/facility/repairs/${incidentId}`)
    return data
  },

  async start(incidentId: string): Promise<RepairDetail> {
    const { data } = await api.post<RepairDetail>(`/api/facility/repairs/${incidentId}/start`)
    return data
  },

  async complete(incidentId: string, input: RepairCompleteInput): Promise<RepairDetail> {
    const { data } = await api.post<RepairDetail>(
      `/api/facility/repairs/${incidentId}/complete`,
      input,
    )
    return data
  },

  async unrepairable(incidentId: string, unrepairableReason: string): Promise<RepairDetail> {
    const { data } = await api.post<RepairDetail>(
      `/api/facility/repairs/${incidentId}/unrepairable`,
      { unrepairableReason },
    )
    return data
  },

  async declareCost(
    incidentId: string,
    input: { costType: string; description: string; amount: number },
  ): Promise<RepairCost> {
    const { data } = await api.post<RepairCost>(
      `/api/facility/repairs/${incidentId}/costs`,
      input,
    )
    return data
  },

  async listCosts(params?: { status?: string; incidentId?: string }): Promise<RepairCost[]> {
    const { data } = await api.get<RepairCost[]>('/api/facility/repair-costs', { params })
    return data
  },

  async approveCost(id: string, note?: string): Promise<RepairCost> {
    const { data } = await api.post<RepairCost>(`/api/facility/repair-costs/${id}/approve`, {
      note,
    })
    return data
  },

  async rejectCost(id: string, note?: string): Promise<RepairCost> {
    const { data } = await api.post<RepairCost>(`/api/facility/repair-costs/${id}/reject`, {
      note,
    })
    return data
  },
}

export const stockApi = {
  async components(params?: {
    status?: string
    type?: string
    q?: string
  }): Promise<ComputerComponent[]> {
    const { data } = await api.get<ComputerComponent[]>('/api/facility/stock/components', {
      params,
    })
    return data
  },

  async importComponents(
    items: { componentType: string; brand?: string; model?: string; serialNumber: string }[],
  ): Promise<{ created: number }> {
    const { data } = await api.post<{ created: number }>(
      '/api/facility/stock/components/import',
      { items },
    )
    return data
  },

  async items(): Promise<StockItem[]> {
    const { data } = await api.get<StockItem[]>('/api/facility/stock/items')
    return data
  },

  async createItem(input: StockItemInput): Promise<StockItem> {
    const { data } = await api.post<StockItem>('/api/facility/stock/items', input)
    return data
  },

  async updateItem(itemId: string, input: StockItemInput): Promise<StockItem> {
    const { data } = await api.put<StockItem>(`/api/facility/stock/items/${itemId}`, input)
    return data
  },

  async importItem(itemId: string, quantity: number, note?: string): Promise<StockItem> {
    const { data } = await api.post<StockItem>(`/api/facility/stock/items/${itemId}/import`, {
      quantity,
      note,
    })
    return data
  },

  async summary(): Promise<StockSummary> {
    const { data } = await api.get<StockSummary>('/api/facility/stock/summary')
    return data
  },

  async movements(params?: {
    componentId?: string
    stockItemId?: string
    from?: string
    to?: string
    page?: number
    size?: number
  }): Promise<PageResponse<StockMovement>> {
    const { data } = await api.get<PageResponse<StockMovement>>('/api/facility/stock/movements', {
      params,
    })
    return data
  },

  async issueRequests(params?: {
    status?: string
    incidentId?: string
    mineOnly?: boolean
  }): Promise<StockIssueRequest[]> {
    const { data } = await api.get<StockIssueRequest[]>('/api/facility/stock/issue-requests', {
      params,
    })
    return data
  },

  async createIssueRequest(input: CreateStockIssueInput): Promise<StockIssueRequest> {
    const { data } = await api.post<StockIssueRequest>(
      '/api/facility/stock/issue-requests',
      input,
    )
    return data
  },

  async approveIssueRequest(id: string, note?: string): Promise<StockIssueRequest> {
    const { data } = await api.post<StockIssueRequest>(
      `/api/facility/stock/issue-requests/${id}/approve`,
      { note },
    )
    return data
  },

  async rejectIssueRequest(id: string, note?: string): Promise<StockIssueRequest> {
    const { data } = await api.post<StockIssueRequest>(
      `/api/facility/stock/issue-requests/${id}/reject`,
      { note },
    )
    return data
  },

  async cancelIssueRequest(id: string): Promise<StockIssueRequest> {
    const { data } = await api.post<StockIssueRequest>(
      `/api/facility/stock/issue-requests/${id}/cancel`,
    )
    return data
  },

  async directIssue(input: DirectStockIssueInput): Promise<StockMovement> {
    const { data } = await api.post<StockMovement>('/api/facility/stock/issue', input)
    return data
  },

  async returnToStock(input: StockReturnInput): Promise<StockMovement> {
    const { data } = await api.post<StockMovement>('/api/facility/stock/return', input)
    return data
  },
}

export const facilitySettingsApi = {
  async getEscalation(): Promise<EscalationRule[]> {
    const { data } = await api.get<EscalationRule[]>('/api/facility/repair-settings')
    return data
  },

  async updateEscalation(rules: EscalationRule[]): Promise<EscalationRule[]> {
    const { data } = await api.put<EscalationRule[]>('/api/facility/repair-settings', { rules })
    return data
  },
}

export const facilityReportsApi = {
  async overview(params?: {
    departmentId?: string
    from?: string
    to?: string
  }): Promise<FacilityReportOverview> {
    const { data } = await api.get<FacilityReportOverview>('/api/facility/reports/overview', {
      params,
    })
    return data
  },

  async computers(params?: {
    departmentId?: string
    from?: string
    to?: string
    mode?: 'broken' | 'out_of_service'
    page?: number
    size?: number
  }): Promise<PageResponse<ComputerIncidentReportRow>> {
    const { data } = await api.get<PageResponse<ComputerIncidentReportRow>>(
      '/api/facility/reports/computers',
      { params },
    )
    return data
  },

  async components(params?: {
    departmentId?: string
    from?: string
    to?: string
  }): Promise<ComponentStockReport> {
    const { data } = await api.get<ComponentStockReport>('/api/facility/reports/components', {
      params,
    })
    return data
  },

  async costs(params?: {
    departmentId?: string
    from?: string
    to?: string
    page?: number
    size?: number
  }): Promise<ApprovedCostReport> {
    const { data } = await api.get<ApprovedCostReport>('/api/facility/reports/costs', { params })
    return data
  },

  async repairers(params?: {
    departmentId?: string
    from?: string
    to?: string
    page?: number
    size?: number
  }): Promise<PageResponse<RepairerPerformanceRow>> {
    const { data } = await api.get<PageResponse<RepairerPerformanceRow>>(
      '/api/facility/reports/repairers',
      { params },
    )
    return data
  },
}

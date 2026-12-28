import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import {
  computersApi,
  equipmentApi,
  facilityContextApi,
  facilityReportsApi,
  facilitySettingsApi,
  issuesApi,
  orgIncidentsApi,
  repairsApi,
  roomsApi,
  stockApi,
} from '@/features/facility/api'
import type {
  ComponentRegistrationInput,
  ComponentUpdateInput,
  CreateStockIssueInput,
  DirectStockIssueInput,
  EquipmentInput,
  EscalationRule,
  IssueInput,
  RepairCompleteInput,
  RoomInput,
  StockItemInput,
  StockReturnInput,
} from '@/features/facility/types'
import { useAuthStatus } from '@/features/auth/hooks'
import { CACHE_TTL } from '@/lib/cache-config'

export const facilityKeys = {
  rooms: (departmentId: string) => ['facilities', departmentId, 'rooms'] as const,
  equipment: (departmentId: string) => ['facilities', departmentId, 'equipment'] as const,
  issues: (departmentId: string, status: string) =>
    ['facilities', departmentId, 'issues', status] as const,
  computerDetail: (departmentId: string, computerId: string) =>
    ['facilities', departmentId, 'computer', computerId] as const,
  facilityHead: ['facility', 'me', 'head'] as const,
  orgIncidents: (params: unknown) => ['facility', 'incidents', params] as const,
  myRepairs: (status: string) => ['facility', 'repairs', 'my', status] as const,
  repairDetail: (incidentId: string) => ['facility', 'repairs', incidentId] as const,
  stockComponents: (params: unknown) => ['facility', 'stock', 'components', params] as const,
  stockItems: ['facility', 'stock', 'items'] as const,
  stockSummary: ['facility', 'stock', 'summary'] as const,
  stockMovements: (params: unknown) => ['facility', 'stock', 'movements', params] as const,
  stockIssueRequests: (params: unknown) => ['facility', 'stock', 'issue-requests', params] as const,
  repairCosts: (params: unknown) => ['facility', 'repair-costs', params] as const,
  escalationSettings: ['facility', 'repair-settings'] as const,
  reports: (kind: string, params: unknown) => ['facility', 'reports', kind, params] as const,
}

export function useRooms(departmentId: string | null, enabled = true) {
  return useQuery({
    queryKey: facilityKeys.rooms(departmentId ?? ''),
    queryFn: () => roomsApi.list(departmentId!),
    enabled: Boolean(departmentId) && enabled,
  })
}

export function useEquipment(departmentId: string | null, enabled = true) {
  return useQuery({
    queryKey: facilityKeys.equipment(departmentId ?? ''),
    queryFn: () => equipmentApi.list(departmentId!),
    enabled: Boolean(departmentId) && enabled,
  })
}

export function useIssues(departmentId: string | null, status = '', enabled = true) {
  return useQuery({
    queryKey: facilityKeys.issues(departmentId ?? '', status),
    queryFn: () => issuesApi.list(departmentId!, status || undefined),
    enabled: Boolean(departmentId) && enabled,
  })
}

export function useComputerDetail(departmentId: string | null, computerId: string | null) {
  return useQuery({
    queryKey: facilityKeys.computerDetail(departmentId ?? '', computerId ?? ''),
    queryFn: () => computersApi.detail(departmentId!, computerId!),
    enabled: Boolean(departmentId && computerId),
  })
}

export function useIsFacilityHead() {
  const status = useAuthStatus()
  return useQuery({
    queryKey: facilityKeys.facilityHead,
    queryFn: () => facilityContextApi.isFacilityHead(),
    enabled: status === 'authenticated',
    staleTime: 30_000,
  })
}

export function useReportableRooms(enabled = true) {
  return useQuery({
    queryKey: ['facility', 'reportable-rooms'],
    queryFn: () => orgIncidentsApi.reportableRooms(),
    enabled,
  })
}

export function useReportableComputers(roomId: string | null) {
  return useQuery({
    queryKey: ['facility', 'reportable-computers', roomId ?? ''],
    queryFn: () => orgIncidentsApi.reportableComputers(roomId!),
    enabled: Boolean(roomId),
  })
}

export function useOrgIncidents(params: {
  status?: string
  roomId?: string
  departmentId?: string
  unassignedOnly?: boolean
  escalatedOnly?: boolean
  q?: string
  page?: number
  size?: number
}) {
  return useQuery({
    queryKey: facilityKeys.orgIncidents(params),
    queryFn: () => orgIncidentsApi.list(params),
  })
}

export function useMyReportedIncidents(params?: { status?: string; page?: number; size?: number }) {
  return useQuery({
    queryKey: ['facility', 'my-reported-incidents', params],
    queryFn: () => orgIncidentsApi.myReports(params),
  })
}

export function useIncidentDetail(id: string | null) {
  return useQuery({
    queryKey: ['facility', 'incident', id ?? ''],
    queryFn: () => orgIncidentsApi.detail(id!),
    enabled: Boolean(id),
  })
}

export function useEligibleRepairers(departmentId?: string, enabled = true) {
  return useQuery({
    queryKey: ['facility', 'repairers', departmentId ?? 'all'],
    queryFn: () => orgIncidentsApi.eligibleRepairers(departmentId),
    enabled,
  })
}

export function useMyRepairs(status = '') {
  return useQuery({
    queryKey: facilityKeys.myRepairs(status),
    queryFn: () => repairsApi.my(status || undefined),
  })
}

export function useRepairDetail(incidentId: string | null) {
  return useQuery({
    queryKey: facilityKeys.repairDetail(incidentId ?? ''),
    queryFn: () => repairsApi.detail(incidentId!),
    enabled: Boolean(incidentId),
  })
}

export function useStockComponents(
  params?: { status?: string; type?: string; q?: string },
  enabled = true,
) {
  return useQuery({
    queryKey: facilityKeys.stockComponents(params ?? {}),
    queryFn: () => stockApi.components(params),
    enabled,
  })
}

export function useStockItems(enabled = true) {
  return useQuery({
    queryKey: facilityKeys.stockItems,
    queryFn: () => stockApi.items(),
    staleTime: CACHE_TTL.OPERATIONAL,
    enabled,
  })
}

export function useStockSummary(enabled = true) {
  return useQuery({
    queryKey: facilityKeys.stockSummary,
    queryFn: () => stockApi.summary(),
    enabled,
  })
}

export function useStockMovements(
  params: { componentId?: string; stockItemId?: string; from?: string; to?: string; page?: number; size?: number },
  enabled = true,
) {
  return useQuery({
    queryKey: facilityKeys.stockMovements(params),
    queryFn: () => stockApi.movements(params),
    enabled,
  })
}

export function useStockIssueRequests(
  params?: { status?: string; incidentId?: string; mineOnly?: boolean },
  enabled = true,
) {
  return useQuery({
    queryKey: facilityKeys.stockIssueRequests(params ?? {}),
    queryFn: () => stockApi.issueRequests(params),
    enabled,
  })
}

export function useRepairCosts(params?: { status?: string; incidentId?: string }, enabled = true) {
  return useQuery({
    queryKey: facilityKeys.repairCosts(params ?? {}),
    queryFn: () => repairsApi.listCosts(params),
    enabled,
  })
}

export function useEscalationSettings(enabled = true) {
  return useQuery({
    queryKey: facilityKeys.escalationSettings,
    queryFn: () => facilitySettingsApi.getEscalation(),
    enabled,
  })
}

export function useFacilityReports(params: {
  departmentId?: string
  from?: string
  to?: string
  computerMode?: 'broken' | 'out_of_service'
  computerPage?: number
  costPage?: number
  repairerPage?: number
}) {
  const filter = {
    departmentId: params.departmentId || undefined,
    from: params.from || undefined,
    to: params.to || undefined,
  }
  return {
    overview: useQuery({
      queryKey: facilityKeys.reports('overview', filter),
      queryFn: () => facilityReportsApi.overview(filter),
    }),
    computers: useQuery({
      queryKey: facilityKeys.reports('computers', {
        ...filter,
        mode: params.computerMode ?? 'broken',
        page: params.computerPage ?? 0,
      }),
      queryFn: () =>
        facilityReportsApi.computers({
          ...filter,
          mode: params.computerMode ?? 'broken',
          page: params.computerPage ?? 0,
          size: 10,
        }),
    }),
    components: useQuery({
      queryKey: facilityKeys.reports('components', filter),
      queryFn: () => facilityReportsApi.components(filter),
    }),
    costs: useQuery({
      queryKey: facilityKeys.reports('costs', { ...filter, page: params.costPage ?? 0 }),
      queryFn: () =>
        facilityReportsApi.costs({ ...filter, page: params.costPage ?? 0, size: 10 }),
    }),
    repairers: useQuery({
      queryKey: facilityKeys.reports('repairers', { ...filter, page: params.repairerPage ?? 0 }),
      queryFn: () =>
        facilityReportsApi.repairers({ ...filter, page: params.repairerPage ?? 0, size: 10 }),
    }),
  }
}

export function useFacilityMutations(departmentId: string | null) {
  const queryClient = useQueryClient()
  const invalidateRooms = () =>
    queryClient.invalidateQueries({ queryKey: ['facilities', departmentId ?? '', 'rooms'] })
  const invalidateEquipment = () =>
    queryClient.invalidateQueries({ queryKey: ['facilities', departmentId ?? '', 'equipment'] })
  const invalidateIssues = () =>
    queryClient.invalidateQueries({ queryKey: ['facilities', departmentId ?? '', 'issues'] })

  return {
    createRoom: useMutation({
      mutationFn: (input: RoomInput) => roomsApi.create(departmentId!, input),
      onSuccess: invalidateRooms,
    }),
    updateRoom: useMutation({
      mutationFn: ({ id, input }: { id: string; input: RoomInput }) =>
        roomsApi.update(departmentId!, id, input),
      onSuccess: invalidateRooms,
    }),
    deleteRoom: useMutation({
      mutationFn: (id: string) => roomsApi.remove(departmentId!, id),
      onSuccess: async () => {
        await invalidateRooms()
        await invalidateEquipment()
      },
    }),
    createEquipment: useMutation({
      mutationFn: (input: EquipmentInput) => equipmentApi.create(departmentId!, input),
      onSuccess: async () => {
        await invalidateEquipment()
        await invalidateRooms()
      },
    }),
    updateEquipment: useMutation({
      mutationFn: ({ id, input }: { id: string; input: EquipmentInput }) =>
        equipmentApi.update(departmentId!, id, input),
      onSuccess: async () => {
        await invalidateEquipment()
        await invalidateRooms()
      },
    }),
    deleteEquipment: useMutation({
      mutationFn: (id: string) => equipmentApi.remove(departmentId!, id),
      onSuccess: async () => {
        await invalidateEquipment()
        await invalidateRooms()
      },
    }),
    registerComponent: useMutation({
      mutationFn: ({
        computerId,
        input,
      }: {
        computerId: string
        input: ComponentRegistrationInput
      }) => computersApi.registerComponent(departmentId!, computerId, input),
      onSuccess: async (_, vars) => {
        await queryClient.invalidateQueries({
          queryKey: facilityKeys.computerDetail(departmentId ?? '', vars.computerId),
        })
        await queryClient.invalidateQueries({ queryKey: ['facility', 'stock'] })
      },
    }),
    updateComponent: useMutation({
      mutationFn: ({
        computerId,
        componentId,
        input,
      }: {
        computerId: string
        componentId: string
        input: ComponentUpdateInput
      }) => computersApi.updateComponent(departmentId!, computerId, componentId, input),
      onSuccess: async (_, vars) => {
        await queryClient.invalidateQueries({
          queryKey: facilityKeys.computerDetail(departmentId ?? '', vars.computerId),
        })
      },
    }),
    reportIssue: useMutation({
      mutationFn: (input: IssueInput) => issuesApi.report(departmentId!, input),
      onSuccess: async () => {
        await invalidateIssues()
        await invalidateEquipment()
      },
    }),
    resolveIssue: useMutation({
      mutationFn: (id: string) => issuesApi.resolve(departmentId!, id),
      onSuccess: invalidateIssues,
    }),
  }
}

export function useFacilityWorkflowMutations() {
  const queryClient = useQueryClient()
  const invalidateAll = async () => {
    await queryClient.invalidateQueries({ queryKey: ['facility'] })
    await queryClient.invalidateQueries({ queryKey: ['facilities'] })
  }

  return {
    reportOrgIncident: useMutation({
      mutationFn: (input: { equipmentId: string; description: string }) =>
        orgIncidentsApi.report(input),
      onSuccess: invalidateAll,
    }),
    manualAssign: useMutation({
      mutationFn: ({ incidentId, assignedTo }: { incidentId: string; assignedTo: string }) =>
        orgIncidentsApi.manualAssign(incidentId, assignedTo),
      onSuccess: invalidateAll,
    }),
    startRepair: useMutation({
      mutationFn: (incidentId: string) => repairsApi.start(incidentId),
      onSuccess: invalidateAll,
    }),
    completeRepair: useMutation({
      mutationFn: ({ incidentId, input }: { incidentId: string; input: RepairCompleteInput }) =>
        repairsApi.complete(incidentId, input),
      onSuccess: invalidateAll,
    }),
    markUnrepairable: useMutation({
      mutationFn: ({ incidentId, reason }: { incidentId: string; reason: string }) =>
        repairsApi.unrepairable(incidentId, reason),
      onSuccess: invalidateAll,
    }),
    declareCost: useMutation({
      mutationFn: ({
        incidentId,
        input,
      }: {
        incidentId: string
        input: { costType: string; description: string; amount: number }
      }) => repairsApi.declareCost(incidentId, input),
      onSuccess: invalidateAll,
    }),
    approveCost: useMutation({
      mutationFn: ({ id, note }: { id: string; note?: string }) => repairsApi.approveCost(id, note),
      onSuccess: invalidateAll,
    }),
    rejectCost: useMutation({
      mutationFn: ({ id, note }: { id: string; note?: string }) => repairsApi.rejectCost(id, note),
      onSuccess: invalidateAll,
    }),
    importComponents: useMutation({
      mutationFn: (
        items: { componentType: string; brand?: string; model?: string; serialNumber: string }[],
      ) => stockApi.importComponents(items),
      onSuccess: invalidateAll,
    }),
    createStockItem: useMutation({
      mutationFn: (input: StockItemInput) => stockApi.createItem(input),
      onSuccess: invalidateAll,
    }),
    updateStockItem: useMutation({
      mutationFn: ({ itemId, input }: { itemId: string; input: StockItemInput }) =>
        stockApi.updateItem(itemId, input),
      onSuccess: invalidateAll,
    }),
    importStockItem: useMutation({
      mutationFn: ({ itemId, quantity, note }: { itemId: string; quantity: number; note?: string }) =>
        stockApi.importItem(itemId, quantity, note),
      onSuccess: invalidateAll,
    }),
    createIssueRequest: useMutation({
      mutationFn: (input: CreateStockIssueInput) => stockApi.createIssueRequest(input),
      onSuccess: invalidateAll,
    }),
    approveIssueRequest: useMutation({
      mutationFn: ({ id, note }: { id: string; note?: string }) =>
        stockApi.approveIssueRequest(id, note),
      onSuccess: invalidateAll,
    }),
    rejectIssueRequest: useMutation({
      mutationFn: ({ id, note }: { id: string; note?: string }) =>
        stockApi.rejectIssueRequest(id, note),
      onSuccess: invalidateAll,
    }),
    cancelIssueRequest: useMutation({
      mutationFn: (id: string) => stockApi.cancelIssueRequest(id),
      onSuccess: invalidateAll,
    }),
    directIssue: useMutation({
      mutationFn: (input: DirectStockIssueInput) => stockApi.directIssue(input),
      onSuccess: invalidateAll,
    }),
    returnToStock: useMutation({
      mutationFn: (input: StockReturnInput) => stockApi.returnToStock(input),
      onSuccess: invalidateAll,
    }),
    updateEscalation: useMutation({
      mutationFn: (rules: EscalationRule[]) => facilitySettingsApi.updateEscalation(rules),
      onSuccess: invalidateAll,
    }),
  }
}

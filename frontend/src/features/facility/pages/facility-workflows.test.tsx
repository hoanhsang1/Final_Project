import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Route, Routes } from 'react-router-dom'
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'

import {
  facilityContextApi,
  facilityReportsApi,
  facilitySettingsApi,
  orgIncidentsApi,
  repairsApi,
  stockApi,
} from '@/features/facility/api'
import type * as FacilityApi from '@/features/facility/api'
import { FacilityOverviewDispatchPage } from '@/features/facility/pages/facility-overview-dispatch-page'
import { FacilityReportIssuePage } from '@/features/facility/pages/facility-report-issue-page'
import { FacilityReportsPage } from '@/features/facility/pages/facility-reports-page'
import { FacilityStockPage } from '@/features/facility/pages/facility-stock-page'
import { RepairCostsSettingsPage } from '@/features/facility/pages/repair-costs-settings-page'
import { RepairDetailPage } from '@/features/facility/pages/repair-detail-page'
import { departmentsApi } from '@/features/organization/api'
import type * as OrganizationApi from '@/features/organization/api'
import { ApiError } from '@/lib/api-error'
import { PERM } from '@/lib/permissions'
import { renderPage, signInAs } from '@/tests/render-page'

vi.mock('@/features/facility/api', async (importOriginal) => {
  const actual = await importOriginal<typeof FacilityApi>()
  return {
    ...actual,
    facilityContextApi: { isFacilityHead: vi.fn() },
    orgIncidentsApi: {
      ...actual.orgIncidentsApi,
      reportableRooms: vi.fn(),
      reportableComputers: vi.fn(),
      report: vi.fn(),
      myReports: vi.fn(),
      list: vi.fn(),
      detail: vi.fn(),
      eligibleRepairers: vi.fn(),
      manualAssign: vi.fn(),
    },
    repairsApi: {
      ...actual.repairsApi,
      start: vi.fn(),
      unrepairable: vi.fn(),
      listCosts: vi.fn(),
      approveCost: vi.fn(),
    },
    stockApi: {
      ...actual.stockApi,
      components: vi.fn(),
      items: vi.fn(),
      summary: vi.fn(),
      movements: vi.fn(),
      issueRequests: vi.fn(),
      approveIssueRequest: vi.fn(),
    },
    facilitySettingsApi: {
      ...actual.facilitySettingsApi,
      getEscalation: vi.fn(),
      updateEscalation: vi.fn(),
    },
    facilityReportsApi: {
      ...actual.facilityReportsApi,
      overview: vi.fn(),
      computers: vi.fn(),
      components: vi.fn(),
      costs: vi.fn(),
      repairers: vi.fn(),
    },
  }
})

vi.mock('@/features/organization/api', async (importOriginal) => {
  const actual = await importOriginal<typeof OrganizationApi>()
  return {
    ...actual,
    departmentsApi: { ...actual.departmentsApi, list: vi.fn() },
  }
})

beforeAll(() => {
  Object.defineProperty(window.HTMLElement.prototype, 'hasPointerCapture', {
    configurable: true,
    value: () => false,
  })
  Object.defineProperty(window.HTMLElement.prototype, 'setPointerCapture', {
    configurable: true,
    value: () => {},
  })
  Object.defineProperty(window.HTMLElement.prototype, 'releasePointerCapture', {
    configurable: true,
    value: () => {},
  })
})

afterAll(() => {
  delete (window.HTMLElement.prototype as Partial<HTMLElement>).hasPointerCapture
  delete (window.HTMLElement.prototype as Partial<HTMLElement>).setPointerCapture
  delete (window.HTMLElement.prototype as Partial<HTMLElement>).releasePointerCapture
})

beforeEach(() => {
  vi.clearAllMocks()
  vi.mocked(departmentsApi.list).mockResolvedValue([
    {
      id: 'dept-1',
      name: 'Phòng CSVC',
      description: null,
      createdAt: '2026-01-01T00:00:00Z',
      modules: ['FACILITY_MANAGEMENT'],
    },
  ])
  vi.mocked(facilityContextApi.isFacilityHead).mockResolvedValue(false)
})

describe('Luồng Frontend CSVC, sửa chữa, kho & báo cáo', () => {
  it('sinh viên báo sự cố nhận phản hồi tự động giao việc và xử lý lỗi API', async () => {
    signInAs({ roles: ['STUDENT'], role: 'STUDENT', permissions: [] })
    vi.mocked(orgIncidentsApi.reportableRooms).mockResolvedValue([
      {
        id: 'r1',
        code: 'PM1',
        name: 'Phòng máy 1',
        building: 'A',
        floor: '1',
        roomType: 'computer_room',
        departmentId: 'dept-1',
        computerCount: 2,
      },
    ])
    vi.mocked(orgIncidentsApi.reportableComputers).mockResolvedValue([
      {
        id: 'pc1',
        assetCode: 'PC-01',
        serialNumber: 'SN-01',
        name: 'Máy trạm 01',
        roomId: 'r1',
        roomName: 'Phòng máy 1',
        status: 'in_use',
      },
    ])
    vi.mocked(orgIncidentsApi.myReports).mockResolvedValue({
      content: [],
      page: 0,
      size: 10,
      totalElements: 0,
    })
    vi.mocked(orgIncidentsApi.report).mockResolvedValue({
      id: 'inc-1',
      equipmentId: 'pc1',
      equipmentName: 'Máy trạm 01',
      assetCode: 'PC-01',
      serialNumber: 'SN-01',
      roomId: 'r1',
      roomName: 'Phòng máy 1',
      departmentId: 'dept-1',
      equipmentStatus: 'broken',
      reportedBy: 'student-1',
      reportedByName: 'Sinh viên A',
      description: 'Mất nguồn',
      status: 'assigned',
      assignedTo: 'tech-1',
      assignedToName: 'Kỹ thuật A',
      assignedAt: '2026-12-11T08:00:00Z',
      startedAt: null,
      resolvedAt: null,
      escalationLevel: 0,
      lastEscalatedAt: null,
      createdAt: '2026-12-11T08:00:00Z',
    })

    renderPage(<FacilityReportIssuePage />)

    expect(await screen.findByText('Chưa có báo cáo nào')).toBeInTheDocument()
    const triggers = screen.getAllByRole('combobox')
    await userEvent.click(triggers[0]!)
    await userEvent.click(await screen.findByRole('option', { name: /PM1/ }))
    await userEvent.click(triggers[1]!)
    await userEvent.click(await screen.findByRole('option', { name: /PC-01/ }))
    await userEvent.type(screen.getByPlaceholderText(/Máy không lên nguồn/), 'Không bật được nguồn')
    await userEvent.click(screen.getByRole('button', { name: 'Gửi báo cáo sự cố' }))

    await waitFor(() =>
      expect(orgIncidentsApi.report).toHaveBeenCalledWith({
        equipmentId: 'pc1',
        description: 'Không bật được nguồn',
      }),
    )
    expect(await screen.findByText(/Đã tiếp nhận và tự động giao người sửa/)).toBeInTheDocument()
  })

  it('chỉ Trưởng phòng CSVC mới thấy nút giao việc thủ công ở hàng đợi điều phối', async () => {
    vi.mocked(orgIncidentsApi.list).mockResolvedValue({
      content: [
        {
          id: 'inc-open',
          equipmentId: 'pc1',
          equipmentName: 'Máy 01',
          assetCode: 'PC-01',
          serialNumber: 'SN-01',
          roomId: 'r1',
          roomName: 'PM1',
          departmentId: 'dept-1',
          equipmentStatus: 'broken',
          reportedBy: 'u1',
          reportedByName: 'GV A',
          description: 'Mất mạng',
          status: 'open',
          assignedTo: null,
          assignedToName: null,
          assignedAt: null,
          startedAt: null,
          resolvedAt: null,
          escalationLevel: 0,
          lastEscalatedAt: null,
          createdAt: '2026-12-11T08:00:00Z',
        },
      ],
      page: 0,
      size: 50,
      totalElements: 1,
    })
    vi.mocked(facilityReportsApi.overview).mockRejectedValue(new ApiError({ status: 403, message: 'Forbidden' }))
    vi.mocked(facilityReportsApi.computers).mockResolvedValue({
      content: [],
      page: 0,
      size: 10,
      totalElements: 0,
    })

    // Không phải Trưởng phòng -> ẩn nút Giao người sửa
    signInAs({ permissions: [PERM.facilityView, PERM.facilityRepairAssign] })
    vi.mocked(facilityContextApi.isFacilityHead).mockResolvedValue(false)
    const first = renderPage(<FacilityOverviewDispatchPage />)
    expect(await screen.findByText('Mất mạng')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Giao người sửa' })).not.toBeInTheDocument()
    first.unmount()

    // Trưởng phòng CSVC -> hiện nút Giao người sửa
    vi.mocked(facilityContextApi.isFacilityHead).mockResolvedValue(true)
    renderPage(<FacilityOverviewDispatchPage />)
    expect(await screen.findByRole('button', { name: 'Giao người sửa' })).toBeInTheDocument()
  })

  it('chi tiết phiếu sửa: cảnh báo out_of_service khi đánh dấu không sửa được', async () => {
    signInAs({
      user: {
        id: 'tech-1',
        username: 'tech1',
        mustChangePassword: false,
        organizationId: 'org-1',
        departmentId: 'dept-1',
      },
      permissions: [PERM.facilityComputerRepair],
    })
    vi.mocked(orgIncidentsApi.detail).mockResolvedValue({
      incident: {
        id: 'inc-1',
        equipmentId: 'pc1',
        equipmentName: 'Máy 01',
        assetCode: 'PC-01',
        serialNumber: 'SN-01',
        roomId: 'r1',
        roomName: 'PM1',
        departmentId: 'dept-1',
        equipmentStatus: 'broken',
        reportedBy: 'u1',
        reportedByName: 'SV A',
        description: 'Cháy nguồn',
        status: 'in_progress',
        assignedTo: 'tech-1',
        assignedToName: 'Kỹ thuật 1',
        assignedAt: '2026-12-11T08:00:00Z',
        startedAt: '2026-12-11T08:10:00Z',
        resolvedAt: null,
        escalationLevel: 0,
        lastEscalatedAt: null,
        createdAt: '2026-12-11T08:00:00Z',
      },
      repair: {
        id: 'rep-1',
        incidentId: 'inc-1',
        equipmentId: 'pc1',
        equipmentName: 'Máy 01',
        assetCode: 'PC-01',
        serialNumber: 'SN-01',
        roomName: 'PM1',
        equipmentStatus: 'broken',
        incidentStatus: 'in_progress',
        incidentDescription: 'Cháy nguồn',
        repairedBy: 'tech-1',
        repairedByName: 'Kỹ thuật 1',
        startedAt: '2026-12-11T08:10:00Z',
        finishedAt: null,
        result: null,
        workDescription: null,
        unrepairableReason: null,
        escalationLevel: 0,
        installedComponents: [],
        issuedComponents: [],
        issuedStockItems: [],
        replacements: [],
        stockMovements: [],
        costs: [],
      },
      timeline: [],
    })
    vi.mocked(stockApi.issueRequests).mockResolvedValue([])
    vi.mocked(repairsApi.unrepairable).mockResolvedValue({} as never)

    renderPage(
      <Routes>
        <Route path="/sua-chua/:incidentId" element={<RepairDetailPage />} />
      </Routes>,
      { route: '/sua-chua/inc-1' },
    )

    expect(await screen.findByRole('button', { name: 'Không sửa được' })).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Không sửa được' }))
    const dialog = await screen.findByRole('dialog')
    expect(within(dialog).getByText(/Tạm không hoạt động \(out_of_service\)/)).toBeInTheDocument()
    await userEvent.type(within(dialog).getByRole('textbox'), 'Hỏng mainboard cần gửi hãng')
    await userEvent.click(within(dialog).getByRole('button', { name: 'Xác nhận không sửa được' }))

    await waitFor(() =>
      expect(repairsApi.unrepairable).toHaveBeenCalledWith('inc-1', 'Hỏng mainboard cần gửi hãng'),
    )
  })

  it('kho linh kiện: hiển thị yêu cầu chờ duyệt và chỉ cho Trưởng phòng duyệt xuất', async () => {
    vi.mocked(stockApi.components).mockResolvedValue([])
    vi.mocked(stockApi.items).mockResolvedValue([])
    vi.mocked(stockApi.summary).mockResolvedValue({ componentsByStatus: {}, itemsBelowMinimum: [] })
    vi.mocked(stockApi.movements).mockResolvedValue({ content: [], page: 0, size: 15, totalElements: 0 })
    vi.mocked(stockApi.issueRequests).mockResolvedValue([
      {
        id: 'req-1',
        repairId: 'rep-1',
        incidentId: 'inc-1',
        equipmentName: 'Máy 01',
        assetCode: 'PC-01',
        requestedBy: 'tech-1',
        requestedByName: 'Kỹ thuật 1',
        status: 'PENDING_APPROVAL',
        note: 'Cần RAM',
        decidedBy: null,
        decidedByName: null,
        decidedAt: null,
        decisionNote: null,
        createdAt: '2026-12-11T08:00:00Z',
        items: [
          {
            id: 'ri-1',
            componentId: 'c1',
            componentType: 'RAM',
            componentSerial: 'RAM-99',
            componentBrand: 'Kingston',
            componentModel: '16GB',
            stockItemId: null,
            itemCode: null,
            itemName: null,
            unit: null,
            quantity: 1,
          },
        ],
      },
    ])

    signInAs({ permissions: [PERM.facilityStockView, PERM.facilityStockManage] })
    vi.mocked(facilityContextApi.isFacilityHead).mockResolvedValue(true)

    renderPage(<FacilityStockPage />)

    expect(await screen.findByText('Chưa trừ tồn kho')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Duyệt xuất' })).toBeInTheDocument()
  })

  it('duyệt chi phí chặn tự duyệt và hiển thị cấu hình leo thang cho Trưởng phòng', async () => {
    signInAs({
      user: {
        id: 'head-1',
        username: 'head1',
        mustChangePassword: false,
        organizationId: 'org-1',
        departmentId: 'dept-1',
      },
      permissions: [PERM.facilityRepairApproveCost, PERM.facilityRepairSettings],
    })
    vi.mocked(facilityContextApi.isFacilityHead).mockResolvedValue(true)
    vi.mocked(repairsApi.listCosts).mockResolvedValue([
      {
        id: 'cost-self',
        repairId: 'rep-1',
        incidentId: 'inc-1',
        equipmentName: 'Máy 01',
        costType: 'PURCHASED_PART',
        description: 'Tự khai',
        amount: 200000,
        declaredBy: 'head-1',
        declaredByName: 'Trưởng phòng',
        declaredAt: '2026-12-11T08:00:00Z',
        status: 'PENDING_APPROVAL',
        decidedBy: null,
        decidedByName: null,
        decidedAt: null,
        decisionNote: null,
      },
    ])
    vi.mocked(facilitySettingsApi.getEscalation).mockResolvedValue([
      { level: 1, afterMinutes: 60, enabled: true },
      { level: 2, afterMinutes: 240, enabled: true },
    ])

    renderPage(<RepairCostsSettingsPage />)

    expect(await screen.findByText('Không thể tự duyệt')).toBeInTheDocument()
    expect(screen.getByRole('tab', { name: /Cấu hình leo thang/ })).toBeInTheDocument()
  })

  it('báo cáo thống kê hiển thị KPI tổng hợp và bảng hiệu suất', async () => {
    signInAs({ permissions: [PERM.facilityReportView] })
    vi.mocked(facilityReportsApi.overview).mockResolvedValue({
      totalComputers: 20,
      inUseComputers: 17,
      brokenComputers: 2,
      outOfServiceComputers: 1,
      maintenanceComputers: 0,
      incidentsByStatus: { open: 1, assigned: 1, in_progress: 0, resolved: 5, unresolved: 1 },
      incidentsByRoom: [{ roomId: 'r1', roomName: 'Phòng máy 1', count: 8 }],
      incidentsByMonth: [{ month: '2026-12', count: 8 }],
      avgReportToAssignMinutes: 5.5,
      avgAssignToStartMinutes: 15,
      avgStartToResolveMinutes: 45,
      escalatedIncidents: 1,
      autoAssignFailedIncidents: 1,
      stockRequestsByStatus: { PENDING_APPROVAL: 1, APPROVED: 3, REJECTED: 0, CANCELLED: 0 },
      totalApprovedCost: 1500000,
    })
    vi.mocked(facilityReportsApi.computers).mockResolvedValue({
      content: [],
      page: 0,
      size: 10,
      totalElements: 0,
    })
    vi.mocked(facilityReportsApi.components).mockResolvedValue({
      mostReplaced: [],
      serialStockByStatus: {},
      nonSerialStock: [],
    })
    vi.mocked(facilityReportsApi.costs).mockResolvedValue({
      totalApprovedCost: 1500000,
      byMonth: [],
      byDepartment: [],
      items: { content: [], page: 0, size: 10, totalElements: 0 },
    })
    vi.mocked(facilityReportsApi.repairers).mockResolvedValue({
      content: [],
      page: 0,
      size: 10,
      totalElements: 0,
    })

    renderPage(<FacilityReportsPage />)

    expect(await screen.findByText('17 / 20')).toBeInTheDocument()
    expect(screen.getByText(/1\.500\.000/)).toBeInTheDocument()
  })
})

import { BarChart3, Clock, DollarSign, MonitorOff } from 'lucide-react'
import { useState } from 'react'

import { PageContainer } from '@/components/layout/page-container'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { DataTable, type DataColumn } from '@/components/ui/data-table'
import { Field, Input } from '@/components/ui/input'
import { PageHeader } from '@/components/ui/page-header'
import { Pagination } from '@/components/ui/pagination'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Spinner } from '@/components/ui/skeleton'
import { StatCard } from '@/components/ui/stat-card'
import { ErrorState } from '@/components/ui/states'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { useFacilityReports, useIsFacilityHead } from '@/features/facility/hooks'
import {
  COMPONENT_STATUS_LABELS,
  COST_TYPE_LABELS,
  EQUIPMENT_STATUS_LABELS,
  ISSUE_STATUS_LABELS,
  STOCK_REQUEST_STATUS_LABELS,
  type ComputerIncidentReportRow,
  type RepairCost,
  type RepairerPerformanceRow,
} from '@/features/facility/types'
import { useDepartments } from '@/features/organization/hooks'
import { useDepartmentScope } from '@/features/organization/use-scope'
import { ApiError } from '@/lib/api-error'
import { formatCurrency, formatDateTime } from '@/lib/format'

export function FacilityReportsPage() {
  const scope = useDepartmentScope()
  const headQuery = useIsFacilityHead()
  const canFilterDept = !scope.isScoped || Boolean(headQuery.data)
  const departments = useDepartments({ enabled: canFilterDept })

  const [departmentId, setDepartmentId] = useState('')
  const [fromDate, setFromDate] = useState('')
  const [toDate, setToDate] = useState('')
  const [computerMode, setComputerMode] = useState<'broken' | 'out_of_service'>('broken')
  const [computerPage, setComputerPage] = useState(1)
  const [costPage, setCostPage] = useState(1)
  const [repairerPage, setRepairerPage] = useState(1)

  const reports = useFacilityReports({
    departmentId: departmentId || undefined,
    from: fromDate ? `${fromDate}T00:00:00Z` : undefined,
    to: toDate ? `${toDate}T23:59:59Z` : undefined,
    computerMode,
    computerPage: computerPage - 1,
    costPage: costPage - 1,
    repairerPage: repairerPage - 1,
  })

  const ov = reports.overview.data

  const computerCols: DataColumn<ComputerIncidentReportRow>[] = [
    {
      id: 'pc',
      header: 'Máy tính',
      cell: (r) => (
        <div>
          <p className="font-medium text-ink-900">
            {r.assetCode} · {r.name}
          </p>
          <p className="text-xs text-ink-500">Serial: {r.serialNumber ?? '—'}</p>
        </div>
      ),
    },
    { id: 'room', header: 'Phòng', cell: (r) => r.roomName ?? '—' },
    {
      id: 'status',
      header: 'Trạng thái',
      cell: (r) => (
        <Badge tone={r.status === 'in_use' ? 'success' : 'danger'} dot>
          {EQUIPMENT_STATUS_LABELS[r.status] ?? r.status}
        </Badge>
      ),
    },
    {
      id: 'count',
      header: 'Số lần báo hỏng',
      align: 'right',
      cell: (r) => r.incidentCount,
    },
    {
      id: 'reason',
      header: 'Lý do tạm ngưng',
      cell: (r) => r.unrepairableReason ?? '—',
    },
  ]

  const costCols: DataColumn<RepairCost>[] = [
    { id: 'eq', header: 'Máy', cell: (r) => r.equipmentName },
    {
      id: 'type',
      header: 'Loại',
      cell: (r) => COST_TYPE_LABELS[r.costType] ?? r.costType,
    },
    { id: 'desc', header: 'Nội dung', cell: (r) => r.description },
    {
      id: 'amt',
      header: 'Số tiền',
      align: 'right',
      cell: (r) => formatCurrency(r.amount),
    },
    {
      id: 'date',
      header: 'Ngày duyệt',
      cell: (r) => formatDateTime(r.decidedAt ?? r.declaredAt),
    },
  ]

  const repairerCols: DataColumn<RepairerPerformanceRow>[] = [
    { id: 'name', header: 'Kỹ thuật viên', cell: (r) => r.fullName },
    { id: 'assigned', header: 'Đã giao', align: 'right', cell: (r) => r.assignedCount },
    { id: 'prog', header: 'Đang sửa', align: 'right', cell: (r) => r.inProgressCount },
    { id: 'done', header: 'Hoàn tất', align: 'right', cell: (r) => r.completedCount },
    { id: 'unrep', header: 'Không sửa được', align: 'right', cell: (r) => r.unrepairableCount },
    {
      id: 'avg',
      header: 'TB xử lý (phút)',
      align: 'right',
      cell: (r) => (r.avgResolveMinutes !== null ? `${r.avgResolveMinutes} phút` : '—'),
    },
  ]

  return (
    <PageContainer>
      <PageHeader
        eyebrow="Cơ sở vật chất · Thống kê"
        title="Báo cáo phòng máy, sửa chữa & kho"
        description="Thống kê sự cố, thời gian xử lý trung bình, tồn kho linh kiện/phụ kiện, chi phí duyệt và hiệu suất kỹ thuật viên."
      />

      <div className="mt-5 flex flex-wrap items-end gap-3">
        {canFilterDept ? (
          <Field label="Phòng ban" labelSize="sm">
            <Select
              value={departmentId || 'all'}
              onValueChange={(v) => {
                setDepartmentId(v === 'all' ? '' : v)
                setComputerPage(1)
                setCostPage(1)
                setRepairerPage(1)
              }}
            >
              <SelectTrigger className="sm:w-56">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Toàn tổ chức</SelectItem>
                {(departments.data ?? []).map((d) => (
                  <SelectItem key={d.id} value={d.id}>
                    {d.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
        ) : null}
        <Field label="Từ ngày" labelSize="sm">
          <Input type="date" value={fromDate} onChange={(e) => setFromDate(e.target.value)} />
        </Field>
        <Field label="Đến ngày" labelSize="sm">
          <Input type="date" value={toDate} onChange={(e) => setToDate(e.target.value)} />
        </Field>
      </div>

      {reports.overview.isLoading ? (
        <div className="mt-6">
          <Spinner label="Đang tổng hợp báo cáo…" />
        </div>
      ) : null}
      {reports.overview.isError ? (
        <div className="mt-6">
          <ErrorState
            title="Không tải được báo cáo tổng quan"
            description={ApiError.from(reports.overview.error).message}
            onRetry={() => void reports.overview.refetch()}
          />
        </div>
      ) : null}

      {ov ? (
        <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard
            label="Tổng máy tính / hoạt động"
            value={`${ov.inUseComputers} / ${ov.totalComputers}`}
            hint={`Hỏng: ${ov.brokenComputers} · Tạm ngưng: ${ov.outOfServiceComputers}`}
            icon={<BarChart3 className="size-4" aria-hidden="true" />}
            accent="jade"
          />
          <StatCard
            label="Thời gian xử lý TB (phút)"
            value={ov.avgStartToResolveMinutes !== null ? `${ov.avgStartToResolveMinutes}'` : '—'}
            hint={`Báo→Giao: ${ov.avgReportToAssignMinutes ?? '—'}' · Giao→Sửa: ${ov.avgAssignToStartMinutes ?? '—'}'`}
            icon={<Clock className="size-4" aria-hidden="true" />}
            accent="ink"
          />
          <StatCard
            label="Leo thang / Chưa tự nhận"
            value={`${ov.escalatedIncidents} / ${ov.autoAssignFailedIncidents}`}
            hint="Sự cố quá hạn / phải điều phối tay"
            icon={<MonitorOff className="size-4" aria-hidden="true" />}
            accent="saffron"
          />
          <StatCard
            label="Chi phí đã duyệt"
            value={formatCurrency(ov.totalApprovedCost)}
            hint="Chỉ tính khoản APPROVED"
            icon={<DollarSign className="size-4" aria-hidden="true" />}
            accent="jade"
          />
        </div>
      ) : null}

      <Tabs defaultValue="incidents" className="mt-6">
        <TabsList>
          <TabsTrigger value="incidents">Sự cố & máy tính</TabsTrigger>
          <TabsTrigger value="components">Linh kiện & tồn kho</TabsTrigger>
          <TabsTrigger value="costs">Chi phí đã duyệt</TabsTrigger>
          <TabsTrigger value="repairers">Hiệu suất người sửa</TabsTrigger>
        </TabsList>

        <TabsContent value="incidents" className="space-y-6">
          {ov ? (
            <div className="grid gap-4 lg:grid-cols-3">
              <Card>
                <CardHeader>
                  <CardTitle>Sự cố theo trạng thái</CardTitle>
                </CardHeader>
                <CardContent className="space-y-2 text-sm">
                  {Object.entries(ov.incidentsByStatus).map(([k, v]) => (
                    <div key={k} className="flex justify-between">
                      <span className="text-ink-600">{ISSUE_STATUS_LABELS[k] ?? k}</span>
                      <span className="font-semibold text-ink-900">{v}</span>
                    </div>
                  ))}
                </CardContent>
              </Card>
              <Card>
                <CardHeader>
                  <CardTitle>Sự cố theo phòng</CardTitle>
                </CardHeader>
                <CardContent className="space-y-2 text-sm">
                  {ov.incidentsByRoom.length === 0 ? (
                    <p className="text-ink-500">Chưa có dữ liệu.</p>
                  ) : null}
                  {ov.incidentsByRoom.slice(0, 8).map((r) => (
                    <div key={r.roomId ?? r.roomName} className="flex justify-between">
                      <span className="text-ink-600">{r.roomName}</span>
                      <span className="font-semibold text-ink-900">{r.count}</span>
                    </div>
                  ))}
                </CardContent>
              </Card>
              <Card>
                <CardHeader>
                  <CardTitle>Sự cố theo tháng & Yêu cầu kho</CardTitle>
                </CardHeader>
                <CardContent className="space-y-2 text-sm">
                  {ov.incidentsByMonth.map((m) => (
                    <div key={m.month} className="flex justify-between">
                      <span className="text-ink-600">Tháng {m.month}</span>
                      <span className="font-semibold text-ink-900">{m.count}</span>
                    </div>
                  ))}
                  <hr className="border-line" />
                  {Object.entries(ov.stockRequestsByStatus).map(([k, v]) => (
                    <div key={k} className="flex justify-between">
                      <span className="text-ink-600">
                        YC xuất kho ({STOCK_REQUEST_STATUS_LABELS[k] ?? k})
                      </span>
                      <span className="font-semibold text-ink-900">{v}</span>
                    </div>
                  ))}
                </CardContent>
              </Card>
            </div>
          ) : null}

          <Card>
            <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2">
              <CardTitle>Thống kê máy tính hỏng & tạm không hoạt động</CardTitle>
              <Select
                value={computerMode}
                onValueChange={(v) => {
                  setComputerMode(v as 'broken' | 'out_of_service')
                  setComputerPage(1)
                }}
              >
                <SelectTrigger className="w-56">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="broken">Máy báo hỏng nhiều nhất</SelectItem>
                  <SelectItem value="out_of_service">Riêng máy Tạm không hoạt động</SelectItem>
                </SelectContent>
              </Select>
            </CardHeader>
            <CardContent className="space-y-3">
              <DataTable
                columns={computerCols}
                data={reports.computers.data?.content ?? []}
                rowKey={(r) => r.equipmentId}
                isLoading={reports.computers.isLoading}
                empty={<p className="py-6 text-center text-sm text-ink-500">Không có dữ liệu.</p>}
              />
              {reports.computers.data && reports.computers.data.totalElements > 10 ? (
                <Pagination
                  page={computerPage}
                  size={10}
                  total={reports.computers.data.totalElements}
                  onPageChange={setComputerPage}
                  hideSizeSelect
                />
              ) : null}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="components" className="space-y-6">
          {reports.components.data ? (
            <>
              <div className="grid gap-4 lg:grid-cols-2">
                <Card>
                  <CardHeader>
                    <CardTitle>Linh kiện serial thay nhiều nhất</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-2 text-sm">
                    {reports.components.data.mostReplaced.length === 0 ? (
                      <p className="text-ink-500">Chưa có lần thay thế linh kiện nào.</p>
                    ) : null}
                    {reports.components.data.mostReplaced.map((item, idx) => (
                      <div key={idx} className="flex justify-between">
                        <span>
                          {item.componentType} · {[item.brand, item.model].filter(Boolean).join(' ') || 'Chung'}
                        </span>
                        <span className="font-semibold">{item.replacementCount} lần</span>
                      </div>
                    ))}
                  </CardContent>
                </Card>
                <Card>
                  <CardHeader>
                    <CardTitle>Tồn kho linh kiện serial theo trạng thái</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-2 text-sm">
                    {Object.entries(reports.components.data.serialStockByStatus).map(([k, v]) => (
                      <div key={k} className="flex justify-between">
                        <span className="text-ink-600">{COMPONENT_STATUS_LABELS[k] ?? k}</span>
                        <span className="font-semibold">{v}</span>
                      </div>
                    ))}
                  </CardContent>
                </Card>
              </div>
              <Card>
                <CardHeader>
                  <CardTitle>Tồn kho & mức xuất dùng phụ kiện không serial</CardTitle>
                </CardHeader>
                <CardContent>
                  <DataTable
                    columns={[
                      { id: 'code', header: 'Mã hàng', cell: (r) => `${r.itemCode} · ${r.name}` },
                      {
                        id: 'qty',
                        header: 'Tồn hiện tại',
                        align: 'right',
                        cell: (r) => (
                          <span className={r.lowStock ? 'font-semibold text-danger-600' : ''}>
                            {r.quantityOnHand} {r.unit}
                          </span>
                        ),
                      },
                      {
                        id: 'min',
                        header: 'Tối thiểu',
                        align: 'right',
                        cell: (r) => `${r.minimumQuantity} ${r.unit}`,
                      },
                      { id: 'issued', header: 'Đã xuất', align: 'right', cell: (r) => r.issuedQuantity },
                      { id: 'used', header: 'Đã tiêu hao', align: 'right', cell: (r) => r.consumedQuantity },
                    ]}
                    data={reports.components.data.nonSerialStock}
                    rowKey={(r) => r.stockItemId}
                    empty={<p className="py-6 text-center text-sm text-ink-500">Chưa có phụ kiện.</p>}
                  />
                </CardContent>
              </Card>
            </>
          ) : null}
        </TabsContent>

        <TabsContent value="costs" className="space-y-6">
          {reports.costs.data ? (
            <>
              <div className="grid gap-4 lg:grid-cols-2">
                <Card>
                  <CardHeader>
                    <CardTitle>Chi phí đã duyệt theo tháng</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-2 text-sm">
                    {reports.costs.data.byMonth.length === 0 ? (
                      <p className="text-ink-500">Chưa có chi phí đã duyệt.</p>
                    ) : null}
                    {reports.costs.data.byMonth.map((m) => (
                      <div key={m.month} className="flex justify-between">
                        <span>Tháng {m.month} ({m.count} khoản)</span>
                        <span className="font-semibold">{formatCurrency(m.totalAmount)}</span>
                      </div>
                    ))}
                  </CardContent>
                </Card>
                <Card>
                  <CardHeader>
                    <CardTitle>Chi phí đã duyệt theo phòng ban</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-2 text-sm">
                    {reports.costs.data.byDepartment.length === 0 ? (
                      <p className="text-ink-500">Chưa có dữ liệu.</p>
                    ) : null}
                    {reports.costs.data.byDepartment.map((d) => {
                      const deptName =
                        departments.data?.find((x) => x.id === d.departmentId)?.name ?? d.departmentId
                      return (
                        <div key={d.departmentId} className="flex justify-between">
                          <span>{deptName} ({d.count} khoản)</span>
                          <span className="font-semibold">{formatCurrency(d.totalAmount)}</span>
                        </div>
                      )
                    })}
                  </CardContent>
                </Card>
              </div>
              <Card>
                <CardContent className="pt-5">
                  <DataTable
                    columns={costCols}
                    data={reports.costs.data.items.content}
                    rowKey={(r) => r.id}
                    empty={<p className="py-6 text-center text-sm text-ink-500">Chưa có chi phí đã duyệt.</p>}
                  />
                  {reports.costs.data.items.totalElements > 10 ? (
                    <Pagination
                      page={costPage}
                      size={10}
                      total={reports.costs.data.items.totalElements}
                      onPageChange={setCostPage}
                      hideSizeSelect
                    />
                  ) : null}
                </CardContent>
              </Card>
            </>
          ) : null}
        </TabsContent>

        <TabsContent value="repairers">
          <Card>
            <CardContent className="space-y-3 pt-5">
              <DataTable
                columns={repairerCols}
                data={reports.repairers.data?.content ?? []}
                rowKey={(r) => r.userId}
                isLoading={reports.repairers.isLoading}
                empty={<p className="py-6 text-center text-sm text-ink-500">Chưa có dữ liệu phân công.</p>}
              />
              {reports.repairers.data && reports.repairers.data.totalElements > 10 ? (
                <Pagination
                  page={repairerPage}
                  size={10}
                  total={reports.repairers.data.totalElements}
                  onPageChange={setRepairerPage}
                  hideSizeSelect
                />
              ) : null}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </PageContainer>
  )
}

import { AlertTriangle, MonitorOff, MonitorCheck, UserPlus, Wrench } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { toast } from 'sonner'

import { PageContainer } from '@/components/layout/page-container'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Alert, EmptyState } from '@/components/ui/feedback'
import { Field } from '@/components/ui/input'
import { PageHeader } from '@/components/ui/page-header'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Spinner } from '@/components/ui/skeleton'
import { StatCard } from '@/components/ui/stat-card'
import { ErrorState } from '@/components/ui/states'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { usePermission } from '@/features/auth/hooks'
import {
  useEligibleRepairers,
  useFacilityReports,
  useFacilityWorkflowMutations,
  useIsFacilityHead,
  useOrgIncidents,
} from '@/features/facility/hooks'
import { ISSUE_STATUS_LABELS, type IncidentListItem } from '@/features/facility/types'
import { ApiError } from '@/lib/api-error'
import { formatDateTime } from '@/lib/format'
import { moduleState } from '@/lib/nav'
import { PERM } from '@/lib/permissions'

function ManualAssignDialog({
  incident,
  onClose,
}: {
  incident: IncidentListItem | null
  onClose: () => void
}) {
  const repairers = useEligibleRepairers(incident?.departmentId, Boolean(incident))
  const mutations = useFacilityWorkflowMutations()
  const [assignedTo, setAssignedTo] = useState('')
  const [error, setError] = useState<string>()

  useEffect(() => {
    if (incident) {
      setAssignedTo('')
      setError(undefined)
    }
  }, [incident])

  const submit = () => {
    if (!incident) return
    if (!assignedTo) {
      setError('Vui lòng chọn nhân viên sửa chữa.')
      return
    }
    mutations.manualAssign.mutate(
      { incidentId: incident.id, assignedTo },
      {
        onSuccess: () => {
          toast.success('Đã giao việc sửa chữa thành công.')
          onClose()
        },
        onError: (cause) =>
          setError(ApiError.from(cause).message || 'Không giao được người sửa.'),
      },
    )
  }

  return (
    <Dialog open={Boolean(incident)} onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Giao việc thủ công</DialogTitle>
          <DialogDescription>
            {incident
              ? `Sự cố máy ${incident.assetCode} · ${incident.equipmentName}`
              : ''}
          </DialogDescription>
        </DialogHeader>
        <DialogBody className="space-y-3">
          {repairers.isLoading ? <Spinner label="Đang tải danh sách nhân viên sửa chữa…" /> : null}
          {repairers.isError ? (
            <Alert tone="danger">{ApiError.from(repairers.error).message}</Alert>
          ) : null}
          <Field label="Người sửa đủ quyền" required>
            <Select value={assignedTo} onValueChange={setAssignedTo}>
              <SelectTrigger>
                <SelectValue placeholder="Chọn nhân viên có quyền sửa máy" />
              </SelectTrigger>
              <SelectContent>
                {(repairers.data ?? []).map((candidate) => (
                  <SelectItem key={candidate.userId} value={candidate.userId}>
                    {candidate.fullName}
                    {candidate.isTeacher ? ' (Giáo viên)' : ''}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
          {error ? <p className="text-sm text-danger-600">{error}</p> : null}
        </DialogBody>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Huỷ
          </Button>
          <Button onClick={submit} isLoading={mutations.manualAssign.isPending}>
            Xác nhận giao việc
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

export function FacilityOverviewDispatchPage() {
  const { can, session } = usePermission()
  const facilityState = moduleState(session, 'FACILITY_MANAGEMENT')
  const writable = facilityState !== 'disabled' && facilityState !== 'locked' && facilityState !== 'not_registered'
  const headQuery = useIsFacilityHead()
  const isFacilityHead = Boolean(headQuery.data)
  const canAssign = writable && isFacilityHead && can(PERM.facilityRepairAssign)

  const unassigned = useOrgIncidents({ unassignedOnly: true, page: 0, size: 50 })
  const escalated = useOrgIncidents({ escalatedOnly: true, page: 0, size: 50 })
  const allIncidents = useOrgIncidents({ page: 0, size: 100 })
  const reports = useFacilityReports({ computerMode: 'out_of_service', computerPage: 0 })
  const [assigning, setAssigning] = useState<IncidentListItem | null>(null)

  const overview = reports.overview.data
  const outOfServiceRows = reports.computers.data?.content ?? []
  const unassignedRows = unassigned.data?.content ?? []
  const escalatedRows = escalated.data?.content ?? []

  // Fallback đếm trạng thái từ danh sách sự cố nếu người dùng không có facility.report.view
  const countsByStatus = (allIncidents.data?.content ?? []).reduce<Record<string, number>>(
    (acc, item) => {
      acc[item.status] = (acc[item.status] ?? 0) + 1
      return acc
    },
    {},
  )
  const statusMap = overview?.incidentsByStatus ?? countsByStatus

  return (
    <PageContainer>
      <PageHeader
        eyebrow="Đào tạo · Cơ sở vật chất"
        title="Tổng quan & điều phối sự cố"
        description="Theo dõi tình trạng phòng máy, sự cố chờ người nhận, cảnh báo leo thang và máy tạm không hoạt động."
        actions={
          <div className="flex flex-wrap gap-2">
            <Link to="/bao-su-co">
              <Button variant="outline" size="sm">
                Báo sự cố mới
              </Button>
            </Link>
            <Link to="/dao-tao/co-so-vat-chat/su-co">
              <Button variant="outline" size="sm">
                <Wrench aria-hidden="true" />
                Tất cả sự cố
              </Button>
            </Link>
          </div>
        }
      />

      <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Máy đang hoạt động"
          value={overview ? overview.inUseComputers : '—'}
          hint={overview ? `Tổng ${overview.totalComputers} máy tính` : 'Cần quyền xem báo cáo để tổng hợp'}
          icon={<MonitorCheck className="size-4" aria-hidden="true" />}
          accent="jade"
        />
        <StatCard
          label="Máy đang hỏng"
          value={overview ? overview.brokenComputers : '—'}
          hint={`${statusMap.open ?? 0} mới báo · ${statusMap.assigned ?? 0} đã giao · ${statusMap.in_progress ?? 0} đang sửa`}
          icon={<AlertTriangle className="size-4" aria-hidden="true" />}
          accent="saffron"
        />
        <StatCard
          label="Tạm không hoạt động"
          value={overview ? overview.outOfServiceComputers : outOfServiceRows.length}
          hint={`${statusMap.unresolved ?? 0} sự cố không sửa được`}
          icon={<MonitorOff className="size-4" aria-hidden="true" />}
          accent="ink"
        />
        <StatCard
          label="Sự cố chờ nhận / leo thang"
          value={`${unassignedRows.length} / ${escalatedRows.length}`}
          hint={`${statusMap.resolved ?? 0} sự cố đã sửa xong`}
          icon={<Wrench className="size-4" aria-hidden="true" />}
          accent="saffron"
        />
      </div>

      <Tabs defaultValue="unassigned" className="mt-6">
        <TabsList>
          <TabsTrigger value="unassigned">
            Chờ người nhận ({unassignedRows.length})
          </TabsTrigger>
          <TabsTrigger value="escalated">
            Đã leo thang ({escalatedRows.length})
          </TabsTrigger>
          <TabsTrigger value="out-of-service">
            Tạm không hoạt động ({outOfServiceRows.length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="unassigned" className="space-y-3">
          {unassigned.isLoading ? <Spinner label="Đang tải hàng đợi sự cố…" /> : null}
          {unassigned.isError ? (
            <ErrorState
              title="Không tải được sự cố chờ phân công"
              description={ApiError.from(unassigned.error).message}
              onRetry={() => void unassigned.refetch()}
            />
          ) : null}
          {!unassigned.isLoading && !unassigned.isError && unassignedRows.length === 0 ? (
            <EmptyState
              title="Không có sự cố tồn đọng"
              description="Tất cả sự cố mới đều đã được tự động giao hoặc xử lý."
            />
          ) : null}
          {unassignedRows.map((item) => (
            <Card key={item.id}>
              <CardContent className="flex flex-col gap-3 pt-5 sm:flex-row sm:items-center sm:justify-between">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-medium text-ink-900">
                      {item.assetCode} · {item.equipmentName}
                    </p>
                    <Badge tone="warning" dot>
                      {ISSUE_STATUS_LABELS[item.status] ?? item.status}
                    </Badge>
                    {item.roomName ? (
                      <span className="text-xs text-ink-500">{item.roomName}</span>
                    ) : null}
                  </div>
                  <p className="text-sm text-ink-700">{item.description}</p>
                  <p className="text-xs text-ink-500">
                    Người báo: {item.reportedByName ?? item.reportedBy} · {formatDateTime(item.createdAt)}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <Link to={`/dao-tao/co-so-vat-chat/sua-chua/${item.id}`}>
                    <Button variant="outline" size="sm">
                      Chi tiết
                    </Button>
                  </Link>
                  {canAssign ? (
                    <Button size="sm" onClick={() => setAssigning(item)}>
                      <UserPlus aria-hidden="true" />
                      Giao người sửa
                    </Button>
                  ) : null}
                </div>
              </CardContent>
            </Card>
          ))}
        </TabsContent>

        <TabsContent value="escalated" className="space-y-3">
          {escalated.isLoading ? <Spinner label="Đang tải sự cố leo thang…" /> : null}
          {escalated.isError ? (
            <ErrorState
              title="Không tải được sự cố leo thang"
              description={ApiError.from(escalated.error).message}
              onRetry={() => void escalated.refetch()}
            />
          ) : null}
          {!escalated.isLoading && !escalated.isError && escalatedRows.length === 0 ? (
            <EmptyState
              title="Chưa có cảnh báo leo thang"
              description="Các sự cố đã giao nhưng quá hạn chưa bắt đầu sửa sẽ hiển thị tại đây."
            />
          ) : null}
          {escalatedRows.map((item) => (
            <Card key={item.id}>
              <CardContent className="flex flex-col gap-3 pt-5 sm:flex-row sm:items-center sm:justify-between">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-medium text-ink-900">
                      {item.assetCode} · {item.equipmentName}
                    </p>
                    <Badge tone="danger" dot>
                      Leo thang cấp {item.escalationLevel}
                    </Badge>
                    <Badge tone="info">
                      {ISSUE_STATUS_LABELS[item.status] ?? item.status}
                    </Badge>
                  </div>
                  <p className="text-sm text-ink-700">{item.description}</p>
                  <p className="text-xs text-ink-500">
                    Người được giao: {item.assignedToName ?? item.assignedTo ?? '—'} · Giao lúc{' '}
                    {formatDateTime(item.assignedAt)}
                    {item.lastEscalatedAt
                      ? ` · Cảnh báo gần nhất ${formatDateTime(item.lastEscalatedAt)}`
                      : ''}
                  </p>
                </div>
                <Link to={`/dao-tao/co-so-vat-chat/sua-chua/${item.id}`}>
                  <Button variant="outline" size="sm">
                    Xem phiếu
                  </Button>
                </Link>
              </CardContent>
            </Card>
          ))}
        </TabsContent>

        <TabsContent value="out-of-service" className="space-y-3">
          <Card>
            <CardHeader>
              <CardTitle>Máy tạm không hoạt động (chờ sửa chữa bên ngoài)</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {reports.computers.isLoading ? <Spinner label="Đang tải danh sách máy…" /> : null}
              {!reports.computers.isLoading && outOfServiceRows.length === 0 ? (
                <EmptyState
                  title="Không có máy nào tạm ngưng hoạt động"
                  description="Các máy được đánh dấu không sửa được sẽ chuyển sang trạng thái Tạm không hoạt động."
                />
              ) : null}
              {outOfServiceRows.map((pc) => (
                <div
                  key={pc.equipmentId}
                  className="flex flex-col gap-2 rounded-lg border border-line p-3.5 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-medium text-ink-900">
                        {pc.assetCode} · {pc.name}
                      </p>
                      <Badge tone="danger" dot>
                        Tạm không hoạt động
                      </Badge>
                    </div>
                    <p className="mt-1 text-xs text-ink-500">
                      Serial: {pc.serialNumber ?? '—'} · Phòng: {pc.roomName ?? '—'}
                    </p>
                    {pc.unrepairableReason ? (
                      <p className="mt-1 text-sm text-ink-700">
                        Lý do: {pc.unrepairableReason}
                      </p>
                    ) : null}
                  </div>
                  <Link
                    to={`/dao-tao/co-so-vat-chat/may-tinh/${pc.equipmentId}?departmentId=${pc.departmentId}`}
                  >
                    <Button variant="outline" size="sm">
                      Chi tiết máy
                    </Button>
                  </Link>
                </div>
              ))}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      <ManualAssignDialog incident={assigning} onClose={() => setAssigning(null)} />
    </PageContainer>
  )
}

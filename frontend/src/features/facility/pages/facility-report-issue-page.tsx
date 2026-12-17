import { AlertTriangle, CheckCircle2, Send } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'

import { PageContainer } from '@/components/layout/page-container'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Alert, EmptyState } from '@/components/ui/feedback'
import { Field, Textarea } from '@/components/ui/input'
import { PageHeader } from '@/components/ui/page-header'
import { Pagination } from '@/components/ui/pagination'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Spinner } from '@/components/ui/skeleton'
import { ErrorState } from '@/components/ui/states'
import { useSession } from '@/features/auth/hooks'
import {
  useFacilityWorkflowMutations,
  useMyReportedIncidents,
  useReportableComputers,
  useReportableRooms,
} from '@/features/facility/hooks'
import {
  EQUIPMENT_STATUS_LABELS,
  ISSUE_STATUS_LABELS,
  type IncidentListItem,
} from '@/features/facility/types'
import { ApiError } from '@/lib/api-error'
import { formatDateTime } from '@/lib/format'
import { moduleState } from '@/lib/nav'

function statusTone(status: string) {
  switch (status) {
    case 'resolved':
      return 'success'
    case 'unresolved':
      return 'danger'
    case 'open':
      return 'warning'
    default:
      return 'info'
  }
}

export function FacilityReportIssuePage() {
  const session = useSession()
  const facilityState = moduleState(session, 'FACILITY_MANAGEMENT')
  const readOnly = facilityState === 'disabled' || facilityState === 'locked'
  const writable = !readOnly && facilityState !== 'not_registered'

  const rooms = useReportableRooms()
  const [roomId, setRoomId] = useState('')
  const computers = useReportableComputers(roomId || null)
  const [equipmentId, setEquipmentId] = useState('')
  const [description, setDescription] = useState('')
  const [formError, setFormError] = useState<string>()
  const [lastResult, setLastResult] = useState<IncidentListItem | null>(null)
  const [page, setPage] = useState(1)

  const myReports = useMyReportedIncidents({ page: page - 1, size: 10 })
  const mutations = useFacilityWorkflowMutations()

  const handleRoomChange = (nextRoomId: string) => {
    setRoomId(nextRoomId)
    setEquipmentId('')
    setFormError(undefined)
  }

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault()
    setFormError(undefined)
    if (!roomId) {
      setFormError('Vui lòng chọn phòng học hoặc phòng máy.')
      return
    }
    if (!equipmentId) {
      setFormError('Vui lòng chọn máy tính gặp sự cố.')
      return
    }
    if (!description.trim()) {
      setFormError('Vui lòng nhập mô tả sự cố.')
      return
    }
    mutations.reportOrgIncident.mutate(
      { equipmentId, description: description.trim() },
      {
        onSuccess: (created) => {
          setLastResult(created)
          setDescription('')
          setEquipmentId('')
          toast.success(
            created.status === 'assigned'
              ? `Đã tiếp nhận và giao cho ${created.assignedToName ?? 'kỹ thuật viên'}.`
              : 'Đã tiếp nhận sự cố và thông báo Trưởng phòng CSVC phân công.',
          )
        },
        onError: (cause) =>
          setFormError(ApiError.from(cause).message || 'Không gửi được báo cáo sự cố.'),
      },
    )
  }

  const reportRows = myReports.data?.content ?? []

  return (
    <PageContainer>
      <PageHeader
        eyebrow="Cá nhân · Hỗ trợ kỹ thuật"
        title="Báo sự cố máy tính"
        description="Mọi tài khoản trong tổ chức đều có thể báo hỏng máy tính. Hệ thống tự động điều phối kỹ thuật viên phù hợp."
      />

      {readOnly ? (
        <div className="mt-5">
          <Alert tone="warning">
            Module cơ sở vật chất đang ở chế độ chỉ đọc nên tạm thời không tiếp nhận báo cáo mới.
          </Alert>
        </div>
      ) : null}

      {lastResult ? (
        <div className="mt-5">
          <Alert
            tone={lastResult.status === 'assigned' ? 'success' : 'info'}
            title={
              lastResult.status === 'assigned'
                ? 'Đã tiếp nhận và tự động giao người sửa'
                : 'Đã tiếp nhận sự cố (chờ điều phối thủ công)'
            }
          >
            <div className="flex items-start gap-2 text-sm">
              {lastResult.status === 'assigned' ? (
                <CheckCircle2 className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
              ) : (
                <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
              )}
              <span>
                Máy <strong>{lastResult.equipmentName}</strong> ({lastResult.assetCode}) —{' '}
                {lastResult.status === 'assigned'
                  ? `đã giao cho ${lastResult.assignedToName ?? lastResult.assignedTo}.`
                  : 'hiện chưa có kỹ thuật viên rảnh, Trưởng phòng phụ trách CSVC đã nhận thông báo để giao việc.'}
              </span>
            </div>
          </Alert>
        </div>
      ) : null}

      <div className="mt-6 grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-5">
          <CardHeader>
            <CardTitle>Gửi báo cáo mới</CardTitle>
          </CardHeader>
          <CardContent>
            {rooms.isError ? (
              <ErrorState
                title="Không tải được danh sách phòng"
                description={ApiError.from(rooms.error).message}
                onRetry={() => void rooms.refetch()}
              />
            ) : (
              <form className="space-y-4" onSubmit={handleSubmit}>
                <Field label="Phòng" required>
                  <Select value={roomId} onValueChange={handleRoomChange} disabled={!writable}>
                    <SelectTrigger>
                      <SelectValue placeholder="Chọn phòng có máy tính" />
                    </SelectTrigger>
                    <SelectContent>
                      {(rooms.data ?? []).map((room) => (
                        <SelectItem key={room.id} value={room.id}>
                          {room.code} · {room.name} ({room.computerCount} máy)
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </Field>

                <Field label="Máy tính" required>
                  <Select
                    value={equipmentId}
                    onValueChange={(value) => {
                      setEquipmentId(value)
                      setFormError(undefined)
                    }}
                    disabled={!writable || !roomId}
                  >
                    <SelectTrigger>
                      <SelectValue
                        placeholder={roomId ? 'Chọn máy tính gặp sự cố' : 'Chọn phòng trước'}
                      />
                    </SelectTrigger>
                    <SelectContent>
                      {(computers.data ?? []).map((pc) => (
                        <SelectItem key={pc.id} value={pc.id}>
                          {pc.assetCode} · {pc.name}
                          {pc.serialNumber ? ` (SN: ${pc.serialNumber})` : ''} —{' '}
                          {EQUIPMENT_STATUS_LABELS[pc.status] ?? pc.status}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </Field>

                <Field label="Mô tả tình trạng hỏng hóc" required>
                  <Textarea
                    rows={4}
                    disabled={!writable}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Ví dụ: Máy không lên nguồn, màn hình nhấp nháy, mất kết nối mạng…"
                  />
                </Field>

                {formError ? <p className="text-sm text-danger-600">{formError}</p> : null}

                <Button
                  type="submit"
                  disabled={!writable}
                  isLoading={mutations.reportOrgIncident.isPending}
                  className="w-full"
                >
                  <Send aria-hidden="true" />
                  Gửi báo cáo sự cố
                </Button>
              </form>
            )}
          </CardContent>
        </Card>

        <Card className="lg:col-span-7">
          <CardHeader>
            <CardTitle>Sự cố tôi đã báo</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {myReports.isLoading ? <Spinner label="Đang tải danh sách sự cố…" /> : null}
            {myReports.isError ? (
              <ErrorState
                title="Không tải được lịch sử báo sự cố"
                description={ApiError.from(myReports.error).message}
                onRetry={() => void myReports.refetch()}
              />
            ) : null}
            {!myReports.isLoading && !myReports.isError && reportRows.length === 0 ? (
              <EmptyState
                title="Chưa có báo cáo nào"
                description="Các sự cố bạn gửi sẽ hiển thị tại đây kèm trạng thái xử lý."
              />
            ) : null}
            {reportRows.map((item) => (
              <div
                key={item.id}
                className="rounded-lg border border-line bg-surface p-3.5 text-sm"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-medium text-ink-900">
                    {item.assetCode} · {item.equipmentName}
                    {item.roomName ? ` (${item.roomName})` : ''}
                  </p>
                  <Badge tone={statusTone(item.status)} dot>
                    {ISSUE_STATUS_LABELS[item.status] ?? item.status}
                  </Badge>
                </div>
                <p className="mt-1 text-ink-700">{item.description}</p>
                <p className="mt-1.5 text-xs text-ink-500">
                  Báo lúc {formatDateTime(item.createdAt)}
                  {item.assignedToName ? ` · Người sửa: ${item.assignedToName}` : ''}
                  {item.resolvedAt ? ` · Xong lúc ${formatDateTime(item.resolvedAt)}` : ''}
                </p>
              </div>
            ))}
            {myReports.data && myReports.data.totalElements > 10 ? (
              <Pagination
                page={page}
                size={10}
                total={myReports.data.totalElements}
                onPageChange={setPage}
                hideSizeSelect
              />
            ) : null}
          </CardContent>
        </Card>
      </div>
    </PageContainer>
  )
}

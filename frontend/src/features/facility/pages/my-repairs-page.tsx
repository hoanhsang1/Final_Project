import { Play, Wrench } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { toast } from 'sonner'

import { PageContainer } from '@/components/layout/page-container'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Alert, EmptyState } from '@/components/ui/feedback'
import { Field } from '@/components/ui/input'
import { PageHeader } from '@/components/ui/page-header'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Spinner } from '@/components/ui/skeleton'
import { ErrorState } from '@/components/ui/states'
import { useSession } from '@/features/auth/hooks'
import { useFacilityWorkflowMutations, useMyRepairs } from '@/features/facility/hooks'
import { ISSUE_STATUS_LABELS } from '@/features/facility/types'
import { ApiError } from '@/lib/api-error'
import { formatDateTime } from '@/lib/format'
import { moduleState } from '@/lib/nav'

export function MyRepairsPage() {
  const session = useSession()
  const facilityState = moduleState(session, 'FACILITY_MANAGEMENT')
  const readOnly = facilityState === 'disabled' || facilityState === 'locked'
  const writable = !readOnly && facilityState !== 'not_registered'

  const [status, setStatus] = useState('')
  const repairs = useMyRepairs(status)
  const mutations = useFacilityWorkflowMutations()

  const rows = repairs.data ?? []

  return (
    <PageContainer>
      <PageHeader
        eyebrow="Đào tạo · Cơ sở vật chất"
        title="Việc sửa của tôi"
        description="Danh sách phiếu sửa chữa máy tính được giao cho bạn, ưu tiên hiển thị việc chưa bắt đầu."
      />

      {readOnly ? (
        <div className="mt-5">
          <Alert tone="warning">
            Module cơ sở vật chất đang ở chế độ chỉ đọc.
          </Alert>
        </div>
      ) : null}

      <div className="mt-5 flex items-end gap-3">
        <Field label="Trạng thái" labelSize="sm">
          <Select value={status || 'all'} onValueChange={(v) => setStatus(v === 'all' ? '' : v)}>
            <SelectTrigger className="sm:w-56">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Mọi trạng thái</SelectItem>
              <SelectItem value="assigned">Đã giao (chưa bắt đầu)</SelectItem>
              <SelectItem value="in_progress">Đang sửa</SelectItem>
              <SelectItem value="resolved">Đã sửa xong</SelectItem>
              <SelectItem value="unresolved">Không sửa được</SelectItem>
            </SelectContent>
          </Select>
        </Field>
      </div>

      <div className="mt-4 space-y-3">
        {repairs.isLoading ? <Spinner label="Đang tải việc sửa chữa…" /> : null}
        {repairs.isError ? (
          <ErrorState
            title="Không tải được danh sách việc sửa"
            description={ApiError.from(repairs.error).message}
            onRetry={() => void repairs.refetch()}
          />
        ) : null}
        {!repairs.isLoading && !repairs.isError && rows.length === 0 ? (
          <EmptyState
            title="Chưa có việc sửa nào"
            description="Khi có sự cố được giao cho bạn, phiếu sửa sẽ xuất hiện tại đây."
          />
        ) : null}

        {rows.map((task) => (
          <Card key={task.incidentId}>
            <CardContent className="flex flex-col gap-3 pt-5 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="font-medium text-ink-900">
                    {task.assetCode} · {task.equipmentName}
                  </p>
                  <Badge
                    tone={
                      task.incidentStatus === 'resolved'
                        ? 'success'
                        : task.incidentStatus === 'unresolved'
                          ? 'danger'
                          : task.incidentStatus === 'assigned'
                            ? 'warning'
                            : 'info'
                    }
                    dot
                  >
                    {ISSUE_STATUS_LABELS[task.incidentStatus] ?? task.incidentStatus}
                  </Badge>
                  {task.escalationLevel > 0 ? (
                    <Badge tone="danger">Leo thang cấp {task.escalationLevel}</Badge>
                  ) : null}
                </div>
                <p className="text-sm text-ink-700">{task.description}</p>
                <p className="text-xs text-ink-500">
                  {task.roomName ? `Phòng: ${task.roomName} · ` : ''}
                  Giao lúc: {formatDateTime(task.assignedAt)}
                  {task.startedAt ? ` · Bắt đầu: ${formatDateTime(task.startedAt)}` : ''}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {writable && task.incidentStatus === 'assigned' ? (
                  <Button
                    size="sm"
                    onClick={() =>
                      mutations.startRepair.mutate(task.incidentId, {
                        onSuccess: () => toast.success('Đã bắt đầu sửa chữa.'),
                        onError: (cause) => toast.error(ApiError.from(cause).message),
                      })
                    }
                    isLoading={mutations.startRepair.isPending}
                  >
                    <Play aria-hidden="true" />
                    Bắt đầu sửa
                  </Button>
                ) : null}
                <Link to={`/dao-tao/co-so-vat-chat/sua-chua/${task.incidentId}`}>
                  <Button size="sm" variant="outline">
                    <Wrench aria-hidden="true" />
                    Chi tiết phiếu sửa
                  </Button>
                </Link>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </PageContainer>
  )
}

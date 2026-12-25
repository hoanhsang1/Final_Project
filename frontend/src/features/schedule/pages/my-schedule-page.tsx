import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { CalendarDays, Plus, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'

import { PageContainer } from '@/components/layout/page-container'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { EmptyState } from '@/components/ui/feedback'
import { Field, Input } from '@/components/ui/input'
import { PageHeader } from '@/components/ui/page-header'
import { Spinner } from '@/components/ui/skeleton'
import { ErrorState } from '@/components/ui/states'
import { usePermission } from '@/features/auth/hooks'
import { scheduleConfigApi } from '@/features/schedule/api'
import { useMySchedule } from '@/features/schedule/hooks'
import {
  AVAILABILITY_STATUS_LABELS,
  SESSION_STATUS_LABELS,
} from '@/features/schedule/types'
import { errorMessage } from '@/lib/api-error'
import { formatDateTime } from '@/lib/format'
import { PERM } from '@/lib/permissions'

export function MySchedulePage() {
  const { can } = usePermission()
  const canSelfAvailability = can(PERM.scheduleAvailabilitySelf)
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')

  const params = {
    from: from ? new Date(`${from}T00:00:00`).toISOString() : undefined,
    to: to ? new Date(`${to}T23:59:59.999`).toISOString() : undefined,
  }
  const schedule = useMySchedule(params)

  return (
    <PageContainer>
      <PageHeader
        eyebrow="Cá nhân · Lịch"
        title="Lịch của tôi"
        description="Buổi học của lớp bạn dạy hoặc lớp bạn đang theo học."
      />

      <div className="mt-5 flex flex-col gap-3 sm:flex-row">
        <Field label="Từ ngày" labelSize="sm">
          <Input type="date" value={from} onChange={(event) => setFrom(event.target.value)} />
        </Field>
        <Field label="Đến ngày" labelSize="sm">
          <Input type="date" value={to} onChange={(event) => setTo(event.target.value)} />
        </Field>
      </div>

      <div className="mt-4 space-y-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <CalendarDays className="size-4 text-jade-700" aria-hidden="true" />
              Buổi học
            </CardTitle>
          </CardHeader>
          <CardContent>
            {schedule.isLoading ? <Spinner label="Đang tải lịch…" /> : null}
            {schedule.isError ? (
              <ErrorState
                title="Không tải được lịch của bạn"
                description={errorMessage(schedule.error)}
                onRetry={() => void schedule.refetch()}
              />
            ) : null}
            {schedule.data?.length === 0 ? (
              <EmptyState
                title="Chưa có buổi học"
                description="Không có buổi học nào trong khoảng thời gian đã chọn."
              />
            ) : null}
            {schedule.data?.length ? (
              <ul className="divide-y divide-line-100">
                {schedule.data.map((session) => (
                  <li key={session.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
                    <div>
                      <p className="font-medium text-ink-900">{session.className ?? 'Buổi học'}</p>
                      <p className="text-sm text-ink-600">
                        {formatDateTime(session.startTime)} → {formatDateTime(session.endTime)}
                      </p>
                    </div>
                    <Badge tone={session.status === 'cancelled' ? 'danger' : 'neutral'} dot>
                      {SESSION_STATUS_LABELS[session.status] ?? session.status}
                    </Badge>
                  </li>
                ))}
              </ul>
            ) : null}
          </CardContent>
        </Card>

        {canSelfAvailability && <MyUnavailableTimesCard />}
      </div>
    </PageContainer>
  )
}

function MyUnavailableTimesCard() {
  const qc = useQueryClient()
  const [startAt, setStartAt] = useState('')
  const [endAt, setEndAt] = useState('')
  const [reason, setReason] = useState('')

  const list = useQuery({
    queryKey: ['schedules', 'me', 'unavailable-times'],
    queryFn: scheduleConfigApi.myUnavailableTimes,
  })

  const create = useMutation({
    mutationFn: () =>
      scheduleConfigApi.requestMyUnavailableTime({
        startAt: new Date(startAt).toISOString(),
        endAt: new Date(endAt).toISOString(),
        reason: reason.trim(),
      }),
    onSuccess: () => {
      toast.success('Đã gửi yêu cầu lịch bận đột xuất (Chờ Phòng Giáo vụ duyệt)')
      setStartAt('')
      setEndAt('')
      setReason('')
      void qc.invalidateQueries({ queryKey: ['schedules', 'me', 'unavailable-times'] })
    },
    onError: (err) => toast.error(errorMessage(err)),
  })

  const cancel = useMutation({
    mutationFn: scheduleConfigApi.cancelMyUnavailableTime,
    onSuccess: () => {
      toast.success('Đã hủy yêu cầu lịch bận')
      void qc.invalidateQueries({ queryKey: ['schedules', 'me', 'unavailable-times'] })
    },
    onError: (err) => toast.error(errorMessage(err)),
  })

  return (
    <Card>
      <CardHeader>
        <CardTitle>Đăng ký lịch bận đột xuất</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <Field label="Từ thời điểm" labelSize="sm">
            <Input type="datetime-local" value={startAt} onChange={(e) => setStartAt(e.target.value)} />
          </Field>
          <Field label="Đến thời điểm" labelSize="sm">
            <Input type="datetime-local" value={endAt} onChange={(e) => setEndAt(e.target.value)} />
          </Field>
          <Field label="Lý do" labelSize="sm">
            <Input
              placeholder="Ví dụ: Họp / Công tác"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
            />
          </Field>
        </div>
        <Button
          size="sm"
          disabled={!startAt || !endAt || !reason.trim() || create.isPending}
          onClick={() => create.mutate()}
        >
          <Plus className="size-3.5" /> Gửi yêu cầu
        </Button>

        {list.data?.length ? (
          <ul className="divide-y divide-line-100">
            {list.data.map((item) => (
              <li key={item.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-sm">
                <div>
                  <p className="font-medium text-ink-900">{item.reason}</p>
                  <p className="text-xs text-ink-600">
                    {formatDateTime(item.startAt)} → {formatDateTime(item.endAt)}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Badge tone={item.status === 'APPROVED' ? 'success' : item.status === 'REJECTED' ? 'danger' : 'warning'}>
                    {AVAILABILITY_STATUS_LABELS[item.status]}
                  </Badge>
                  {item.status === 'PENDING' && (
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => cancel.mutate(item.id)}
                    >
                      <Trash2 className="size-3.5" />
                    </Button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-xs text-ink-500">Chưa có yêu cầu lịch bận đột xuất nào.</p>
        )}
      </CardContent>
    </Card>
  )
}

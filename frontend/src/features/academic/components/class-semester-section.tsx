import { CheckCircle2, Clock, XCircle } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Alert } from '@/components/ui/feedback'
import { Input } from '@/components/ui/input'
import {
  useSemesterLogs,
  useSemesterMutations,
  useSemesterProgress,
} from '@/features/academic/hooks'
import { usePermission } from '@/features/auth/hooks'
import { ApiError } from '@/lib/api-error'
import { formatDateTime } from '@/lib/format'
import { PERM } from '@/lib/permissions'

const SEMESTER_STATUS_LABELS: Record<string, string> = {
  IN_PROGRESS: 'Đang học',
  COMPLETION_REVIEW: 'Chờ Khoa kiểm tra hoàn thành',
  READY_FOR_NEXT_SEMESTER: 'Đủ điều kiện chuyển học kỳ',
  SCHEDULING_REQUESTED: 'Đã gửi yêu cầu xếp lịch kỳ tiếp',
  SCHEDULING_IN_PROGRESS: 'Phòng Giáo vụ đang xếp lịch',
  SCHEDULE_DRAFT_PENDING_FACULTY: 'Bản nháp chờ Khoa duyệt',
  SCHEDULE_REVISION_REQUIRED: 'Khoa yêu cầu chỉnh sửa',
  SCHEDULE_APPROVED: 'Khoa đã duyệt lịch',
  PUBLISHED: 'Lịch kỳ tiếp đã công bố',
  COMPLETED: 'Đã hoàn tất học kỳ',
}

export function ClassSemesterSection({
  classId,
  semesterNo,
}: {
  classId: string
  semesterNo: number
}) {
  const { can, isOwner } = usePermission()
  const progress = useSemesterProgress(classId, semesterNo)
  const logs = useSemesterLogs(classId)
  const mutations = useSemesterMutations(classId)
  const [note, setNote] = useState('')

  const canConfirm = isOwner || can(PERM.semesterConfirmCompletion)

  if (progress.isLoading) {
    return <p className="text-xs text-ink-500">Đang kiểm tra tiến độ học kỳ...</p>
  }

  if (progress.isError || !progress.data) {
    return null
  }

  const data = progress.data

  return (
    <div className="space-y-3 rounded-lg border border-line bg-surface-muted/40 p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <h4 className="text-sm font-semibold text-ink-900">
            Tiến độ Học kỳ {data.evaluatedSemesterNo}
          </h4>
          <Badge tone={data.eligibleForNextSemester ? 'success' : 'warning'} size="sm">
            {SEMESTER_STATUS_LABELS[data.status] ?? data.status}
          </Badge>
        </div>
        <span className="text-xs text-ink-600">
          Hoàn thành {data.completedSubjects}/{data.totalSubjects} môn
        </span>
      </div>

      {!data.eligibleForNextSemester ? (
        <Alert tone="warning" title="Chưa đủ điều kiện chuyển học kỳ">
          {data.summaryReason}
        </Alert>
      ) : (
        <Alert tone="success" title="Đủ điều kiện hoàn thành học kỳ">
          Tất cả môn trong học kỳ đã thực hiện đủ buổi và đạt yêu cầu.
        </Alert>
      )}

      <div className="space-y-1.5">
        {data.subjects.map((sub) => (
          <div
            key={sub.subjectId}
            className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-line bg-surface px-2.5 py-1.5 text-xs"
          >
            <div className="flex items-center gap-2">
              {sub.completed ? (
                <CheckCircle2 className="size-3.5 text-success-600" />
              ) : (
                <XCircle className="size-3.5 text-warning-600" />
              )}
              <span className="font-medium text-ink-800">
                {sub.subjectCode ? `${sub.subjectCode} · ` : ''}
                {sub.subjectName}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-2 text-ink-600">
              <span>Đã xếp: {sub.scheduledSessions}/{sub.plannedSessions}</span>
              <span>·</span>
              <span>Đã học: {sub.executedSessions}/{sub.plannedSessions}</span>
              {sub.missingReason ? (
                <span className="text-danger-600">({sub.missingReason})</span>
              ) : null}
            </div>
          </div>
        ))}
      </div>

      {canConfirm &&
      data.status !== 'COMPLETED' &&
      data.status !== 'SCHEDULING_REQUESTED' ? (
        <div className="flex flex-wrap items-center gap-2 pt-1">
          <Input
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Ghi chú xác nhận (nếu có)..."
            className="h-8 max-w-xs text-xs"
          />
          {data.status === 'IN_PROGRESS' ? (
            <Button
              size="sm"
              variant="outline"
              isLoading={mutations.review.isPending}
              onClick={() =>
                mutations.review.mutate(
                  { semesterNo: data.evaluatedSemesterNo, note: note || undefined },
                  {
                    onSuccess: () => toast.success('Đã chuyển sang trạng thái kiểm tra hoàn thành.'),
                    onError: (e) => toast.error(ApiError.from(e).message),
                  },
                )
              }
            >
              Mở kiểm tra
            </Button>
          ) : null}
          <Button
            size="sm"
            disabled={!data.eligibleForNextSemester}
            isLoading={mutations.confirmCompletion.isPending}
            onClick={() =>
              mutations.confirmCompletion.mutate(
                {
                  semesterNo: data.evaluatedSemesterNo,
                  requestScheduling: true,
                  note: note || undefined,
                },
                {
                  onSuccess: () =>
                    toast.success(
                      'Khoa đã xác nhận hoàn thành và gửi yêu cầu xếp lịch kỳ tiếp theo đến Phòng Giáo vụ.',
                    ),
                  onError: (e) => toast.error(ApiError.from(e).message),
                },
              )
            }
          >
            Xác nhận hoàn thành &amp; Đề nghị xếp lịch HK{data.evaluatedSemesterNo + 1}
          </Button>
        </div>
      ) : null}

      {(logs.data ?? []).length > 0 ? (
        <div className="border-t border-line pt-2">
          <p className="mb-1 flex items-center gap-1 text-2xs font-medium text-ink-500">
            <Clock className="size-3" />
            Lịch sử chuyển trạng thái
          </p>
          <ul className="space-y-1 text-2xs text-ink-600">
            {(logs.data ?? []).slice(0, 5).map((log) => (
              <li key={log.id}>
                <span className="font-medium">{log.actorName ?? log.actorId}</span>:{' '}
                {SEMESTER_STATUS_LABELS[log.fromStatus ?? ''] ?? log.fromStatus ?? 'Khởi tạo'} →{' '}
                {SEMESTER_STATUS_LABELS[log.toStatus] ?? log.toStatus} · {formatDateTime(log.createdAt)}
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  )
}

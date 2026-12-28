import {
  TRANSFER_STEP_LABELS,
  TRANSFER_STEP_ORDER,
  type TransferStep,
} from '@/features/organization/types'
import { formatDateTime } from '@/lib/format'
import { cn } from '@/lib/cn'

/** Tiến độ duyệt chuyển/tiếp nhận phòng ban (không còn bước EMPLOYEE xác nhận). */
export function TransferTimeline({ steps }: { steps: TransferStep[] }) {
  const visibleOrder =
    steps.length > 0
      ? TRANSFER_STEP_ORDER.filter((code) => steps.some((item) => item.step === code))
      : TRANSFER_STEP_ORDER
  return (
    <ol className="flex flex-col gap-2">
      {visibleOrder.map((code) => {
        const step = steps.find((item) => item.step === code)
        const decision = step?.decision ?? 'PENDING'
        return (
          <li key={code} className="flex items-start gap-2 text-xs">
            <span
              className={cn(
                'mt-1 size-2 shrink-0 rounded-full',
                decision === 'APPROVED'
                  ? 'bg-success-500'
                  : decision === 'REJECTED'
                    ? 'bg-danger-500'
                    : 'bg-ink-300',
              )}
              aria-hidden="true"
            />
            <div>
              <p className="font-medium text-ink-700">
                {TRANSFER_STEP_LABELS[code]}
                {decision !== 'PENDING' ? (
                  <span className="ml-2 font-normal text-ink-400">
                    {decision === 'APPROVED' ? 'đã duyệt' : 'từ chối'}
                    {step?.decidedByName ? ` · ${step.decidedByName}` : ''}
                    {step?.decidedAt ? ` · ${formatDateTime(step.decidedAt)}` : ''}
                  </span>
                ) : (
                  <span className="ml-2 font-normal text-ink-400">đang chờ</span>
                )}
              </p>
              {step?.note ? <p className="text-ink-500">“{step.note}”</p> : null}
            </div>
          </li>
        )
      })}
    </ol>
  )
}

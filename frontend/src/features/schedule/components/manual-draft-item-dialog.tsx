import { useMemo, useState } from 'react'

import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Alert } from '@/components/ui/feedback'
import { Field, Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { useEligibleTeachers } from '@/features/academic/hooks'
import { blockedRoomIds as getBlockedRoomIds, instantOf } from '@/features/schedule/draft-utils'
import { useRoomSuggestions } from '@/features/schedule/hooks'
import type {
  ManualDraftItemRequest,
  ScheduleDraftDetail,
  ScheduleTimeSlot,
} from '@/features/schedule/types'

export interface ManualTarget {
  unscheduledId?: string
  classId: string
  subjectId: string | null
  subjectName: string | null
  reason?: string
}

interface ManualDraftItemDialogProps {
  target: ManualTarget
  detail: ScheduleDraftDetail
  timeSlots: ScheduleTimeSlot[]
  departmentId: string
  classNameOf: (classId: string) => string
  isSaving: boolean
  error: string | null
  onClose: () => void
  onSave: (input: ManualDraftItemRequest) => void
}

export function ManualDraftItemDialog({
  target,
  detail,
  timeSlots,
  departmentId,
  classNameOf,
  isSaving,
  error,
  onClose,
  onSave,
}: ManualDraftItemDialogProps) {
  const activeSlots = useMemo(
    () => timeSlots.filter((slot) => slot.isActive !== false).sort((a, b) => a.periodNo - b.periodNo),
    [timeSlots],
  )
  const [date, setDate] = useState(detail.dateFrom)
  const [startPeriod, setStartPeriod] = useState<number>(activeSlots[0]?.periodNo ?? 1)
  const [endPeriod, setEndPeriod] = useState<number>(activeSlots[1]?.periodNo ?? activeSlots[0]?.periodNo ?? 1)
  const [teacherId, setTeacherId] = useState<string>('')
  const [roomId, setRoomId] = useState<string>('')

  const range = useMemo(() => {
    const first = activeSlots.find((s) => s.periodNo === startPeriod)
    const last = activeSlots.find((s) => s.periodNo === endPeriod)
    if (!date || !first || !last || endPeriod < startPeriod) return null
    return {
      startTime: instantOf(date, first.startTime.slice(0, 5)),
      endTime: instantOf(date, last.endTime.slice(0, 5)),
    }
  }, [date, startPeriod, endPeriod, activeSlots])

  const eligibleTeachers = useEligibleTeachers(target.subjectId ?? undefined, Boolean(target.subjectId))
  const rooms = useRoomSuggestions(
    departmentId,
    {
      classId: target.classId,
      startTime: range?.startTime,
      endTime: range?.endTime,
    },
    Boolean(range),
  )

  const blockedRoomIds = useMemo(() => {
    const periods: number[] = []
    for (let p = startPeriod; p <= endPeriod; p++) periods.push(p)
    return getBlockedRoomIds(detail.items, '', date, periods)
  }, [detail.items, date, startPeriod, endPeriod])

  const availableRooms = useMemo(
    () => (rooms.data ?? []).filter((room) => !blockedRoomIds.has(room.id)),
    [rooms.data, blockedRoomIds],
  )

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Xếp thủ công buổi học</DialogTitle>
          <DialogDescription>
            {classNameOf(target.classId)} · {target.subjectName ?? 'Môn học'}
          </DialogDescription>
        </DialogHeader>
        <DialogBody className="space-y-3">
          {target.reason ? (
            <Alert tone="warning" title="Lý do chưa xếp tự động được">
              {target.reason}
            </Alert>
          ) : null}
          {error ? <Alert tone="danger" title={error} /> : null}

          <Field label="Ngày học" required>
            <Input
              type="date"
              min={detail.dateFrom}
              max={detail.dateTo}
              value={date}
              onChange={(e) => setDate(e.target.value)}
            />
          </Field>

          <div className="grid grid-cols-2 gap-3">
            <Field label="Từ tiết" required>
              <Select
                value={String(startPeriod)}
                onValueChange={(val) => {
                  const p = Number(val)
                  setStartPeriod(p)
                  if (endPeriod < p) setEndPeriod(p)
                }}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {activeSlots.map((slot) => (
                    <SelectItem key={slot.periodNo} value={String(slot.periodNo)}>
                      Tiết {slot.periodNo} ({slot.startTime.slice(0, 5)})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>

            <Field label="Đến tiết" required>
              <Select
                value={String(endPeriod)}
                onValueChange={(val) => setEndPeriod(Number(val))}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {activeSlots
                    .filter((slot) => slot.periodNo >= startPeriod)
                    .map((slot) => (
                      <SelectItem key={slot.periodNo} value={String(slot.periodNo)}>
                        Tiết {slot.periodNo} ({slot.endTime.slice(0, 5)})
                      </SelectItem>
                    ))}
                </SelectContent>
              </Select>
            </Field>
          </div>

          <Field label="Giáo viên phụ trách" required>
            <Select value={teacherId} onValueChange={setTeacherId}>
              <SelectTrigger>
                <SelectValue placeholder="Chọn giáo viên đủ điều kiện dạy môn này" />
              </SelectTrigger>
              <SelectContent>
                {(eligibleTeachers.data ?? []).map((t) => (
                  <SelectItem key={t.userId} value={t.userId}>
                    {t.fullName}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>

          <Field label="Phòng học trống" required>
            <Select value={roomId} onValueChange={setRoomId}>
              <SelectTrigger>
                <SelectValue placeholder="Chọn phòng học còn trống" />
              </SelectTrigger>
              <SelectContent>
                {availableRooms.map((r) => (
                  <SelectItem key={r.id} value={r.id}>
                    {r.code} · {r.name} ({r.capacity} chỗ)
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
        </DialogBody>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Huỷ
          </Button>
          <Button
            isLoading={isSaving}
            disabled={!range || !teacherId || !roomId}
            onClick={() => {
              if (!range) return
              onSave({
                unscheduledId: target.unscheduledId,
                classId: target.classId,
                subjectId: target.subjectId,
                teacherId,
                roomId,
                startTime: range.startTime,
                endTime: range.endTime,
              })
            }}
          >
            Thêm buổi vào lịch nháp
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

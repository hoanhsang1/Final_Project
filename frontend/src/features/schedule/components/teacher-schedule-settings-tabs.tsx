import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Check, Loader2, Save, X } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Field, Input } from '@/components/ui/input'
import { Table, TableWrap, TBody, TD, TH, THead, TR } from '@/components/ui/table'
import { scheduleConfigApi } from '@/features/schedule/api'
import {
  AVAILABILITY_STATUS_LABELS,
  TEACHER_AVAILABILITY_LABELS,
  WEEKDAY_LABELS,
  type OrgScheduleSetting,
  type TeacherWorkloadDefault,
} from '@/features/schedule/types'
import { errorMessage } from '@/lib/api-error'
import { formatDateTime } from '@/lib/format'

const ALL_WEEKDAYS = [1, 2, 3, 4, 5, 6, 7]

export function OrgSettingsTab({ canSave }: { canSave: boolean }) {
  const qc = useQueryClient()
  const query = useQuery({
    queryKey: ['schedule-config', 'org-settings'],
    queryFn: scheduleConfigApi.orgSettings,
  })
  const [draft, setDraft] = useState<OrgScheduleSetting | null>(null)
  const current: OrgScheduleSetting = draft ?? query.data ?? {
    allowedWeekdays: [1, 2, 3, 4, 5, 6],
    morningEndTime: '12:00',
    afternoonEndTime: '18:00',
  }

  const save = useMutation({
    mutationFn: scheduleConfigApi.saveOrgSettings,
    onSuccess: (saved) => {
      qc.setQueryData(['schedule-config', 'org-settings'], saved)
      setDraft(null)
      toast.success('Đã lưu cài đặt thời gian học của tổ chức')
    },
    onError: (err) => toast.error(errorMessage(err)),
  })

  function toggleDay(day: number) {
    const exists = current.allowedWeekdays.includes(day)
    const next = exists
      ? current.allowedWeekdays.filter((d) => d !== day)
      : [...current.allowedWeekdays, day].sort((a, b) => a - b)
    if (next.length === 0) return
    setDraft({ ...current, allowedWeekdays: next })
  }

  return (
    <Card className="p-6">
      <CardHeader className="p-0">
        <CardTitle>Thời gian học của tổ chức</CardTitle>
        <CardDescription>
          Mặc định Thứ 2 – Thứ 7. Hệ thống tự động suy ra ca Sáng / Chiều / Tối từ mốc giờ kết thúc ca.
        </CardDescription>
      </CardHeader>

      {query.isLoading ? (
        <div className="mt-4 flex items-center gap-2 text-sm text-ink-500">
          <Loader2 className="size-4 animate-spin" /> Đang tải cấu hình…
        </div>
      ) : (
        <div className="mt-5 space-y-5">
          <div>
            <p className="mb-2 text-sm font-medium text-ink-800">Ngày học được phép trong tuần</p>
            <div className="flex flex-wrap gap-2">
              {ALL_WEEKDAYS.map((day) => {
                const active = current.allowedWeekdays.includes(day)
                return (
                  <Button
                    key={day}
                    type="button"
                    size="sm"
                    variant={active ? 'primary' : 'outline'}
                    disabled={!canSave}
                    onClick={() => toggleDay(day)}
                  >
                    {WEEKDAY_LABELS[day]}
                  </Button>
                )
              })}
            </div>
          </div>

          <div className="grid max-w-lg grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label="Kết thúc ca Sáng (mặc định 12:00)">
              <Input
                type="time"
                disabled={!canSave}
                value={current.morningEndTime.slice(0, 5)}
                onChange={(e) => setDraft({ ...current, morningEndTime: e.target.value })}
              />
            </Field>
            <Field label="Kết thúc ca Chiều (mặc định 18:00)">
              <Input
                type="time"
                disabled={!canSave}
                value={current.afternoonEndTime.slice(0, 5)}
                onChange={(e) => setDraft({ ...current, afternoonEndTime: e.target.value })}
              />
            </Field>
          </div>

          <Button
            size="sm"
            disabled={!canSave || save.isPending}
            onClick={() => save.mutate(current)}
          >
            {save.isPending ? <Loader2 className="size-3.5 animate-spin" /> : <Save className="size-3.5" />}
            Lưu thời gian học
          </Button>
        </div>
      )}
    </Card>
  )
}

export function WorkloadDefaultsTab({ canSave }: { canSave: boolean }) {
  const qc = useQueryClient()
  const query = useQuery({
    queryKey: ['teachers', 'workload-defaults'],
    queryFn: scheduleConfigApi.workloadDefaults,
  })
  const [draft, setDraft] = useState<TeacherWorkloadDefault[] | null>(null)
  const rows: TeacherWorkloadDefault[] = draft ?? query.data ?? []

  const save = useMutation({
    mutationFn: scheduleConfigApi.saveWorkloadDefaults,
    onSuccess: (saved) => {
      qc.setQueryData(['teachers', 'workload-defaults'], saved)
      setDraft(null)
      toast.success('Đã lưu định mức tiết dạy mặc định')
    },
    onError: (err) => toast.error(errorMessage(err)),
  })

  function patchRow(index: number, patch: Partial<TeacherWorkloadDefault>) {
    setDraft(rows.map((r, i) => (i === index ? { ...r, ...patch } : r)))
  }

  return (
    <Card className="p-6">
      <CardHeader className="p-0">
        <CardTitle>Định mức tiết dạy mặc định</CardTitle>
        <CardDescription>
          Số tiết tối đa/ngày và tuần là ràng buộc cứng (Hard). Số tiết liên tiếp và thời gian nghỉ tối thiểu là ràng buộc mềm (Soft).
        </CardDescription>
      </CardHeader>

      {query.isLoading ? (
        <div className="mt-4 flex items-center gap-2 text-sm text-ink-500">
          <Loader2 className="size-4 animate-spin" /> Đang tải định mức…
        </div>
      ) : (
        <div className="mt-5 space-y-4">
          <TableWrap>
            <Table>
              <THead>
                <TR>
                  <TH>Loại hợp đồng</TH>
                  <TH>Tối đa tiết/ngày (Hard)</TH>
                  <TH>Tối đa tiết/tuần (Hard)</TH>
                  <TH>Tối đa tiết liên tiếp (Soft)</TH>
                  <TH>Nghỉ tối thiểu (phút, Soft)</TH>
                </TR>
              </THead>
              <TBody>
                {rows.map((row, idx) => (
                  <TR key={row.contractType}>
                    <TD className="font-medium">
                      {row.contractType === 'CO_HUU' ? 'Cơ hữu' : 'Thỉnh giảng'}
                    </TD>
                    <TD>
                      <Input
                        type="number"
                        min={1}
                        max={16}
                        disabled={!canSave}
                        value={row.maxPeriodsPerDay}
                        onChange={(e) => patchRow(idx, { maxPeriodsPerDay: Number(e.target.value) })}
                      />
                    </TD>
                    <TD>
                      <Input
                        type="number"
                        min={1}
                        max={80}
                        disabled={!canSave}
                        value={row.maxPeriodsPerWeek}
                        onChange={(e) => patchRow(idx, { maxPeriodsPerWeek: Number(e.target.value) })}
                      />
                    </TD>
                    <TD>
                      <Input
                        type="number"
                        min={1}
                        max={16}
                        disabled={!canSave}
                        value={row.maxConsecutivePeriods}
                        onChange={(e) => patchRow(idx, { maxConsecutivePeriods: Number(e.target.value) })}
                      />
                    </TD>
                    <TD>
                      <Input
                        type="number"
                        min={0}
                        max={180}
                        disabled={!canSave}
                        value={row.minBreakMinutes}
                        onChange={(e) => patchRow(idx, { minBreakMinutes: Number(e.target.value) })}
                      />
                    </TD>
                  </TR>
                ))}
              </TBody>
            </Table>
          </TableWrap>
          <Button
            size="sm"
            disabled={!canSave || save.isPending || rows.length === 0}
            onClick={() => save.mutate(rows)}
          >
            {save.isPending ? <Loader2 className="size-3.5 animate-spin" /> : <Save className="size-3.5" />}
            Lưu định mức mặc định
          </Button>
        </div>
      )}
    </Card>
  )
}

export function AvailabilityApprovalTab() {
  const qc = useQueryClient()
  const [status, setStatus] = useState<'PENDING' | 'APPROVED' | 'REJECTED'>('PENDING')
  const query = useQuery({
    queryKey: ['schedules', 'availability-requests', status],
    queryFn: () => scheduleConfigApi.availabilityRequests(status),
  })

  const refresh = () => qc.invalidateQueries({ queryKey: ['schedules', 'availability-requests'] })

  const approveWeekly = useMutation({
    mutationFn: ({ teacherId, id }: { teacherId: string; id: string }) =>
      scheduleConfigApi.approveWeekly(teacherId, id),
    onSuccess: () => {
      toast.success('Đã duyệt lịch bận cố định')
      void refresh()
    },
    onError: (err) => toast.error(errorMessage(err)),
  })
  const rejectWeekly = useMutation({
    mutationFn: ({ teacherId, id }: { teacherId: string; id: string }) =>
      scheduleConfigApi.rejectWeekly(teacherId, id, 'Phòng Giáo vụ từ chối'),
    onSuccess: () => {
      toast.success('Đã từ chối lịch bận cố định')
      void refresh()
    },
    onError: (err) => toast.error(errorMessage(err)),
  })
  const approveAdHoc = useMutation({
    mutationFn: ({ teacherId, id }: { teacherId: string; id: string }) =>
      scheduleConfigApi.approveAdHoc(teacherId, id),
    onSuccess: () => {
      toast.success('Đã duyệt lịch bận đột xuất')
      void refresh()
    },
    onError: (err) => toast.error(errorMessage(err)),
  })
  const rejectAdHoc = useMutation({
    mutationFn: ({ teacherId, id }: { teacherId: string; id: string }) =>
      scheduleConfigApi.rejectAdHoc(teacherId, id, 'Phòng Giáo vụ từ chối'),
    onSuccess: () => {
      toast.success('Đã từ chối lịch bận đột xuất')
      void refresh()
    },
    onError: (err) => toast.error(errorMessage(err)),
  })

  const weekly = query.data?.weekly ?? []
  const adHoc = query.data?.adHoc ?? []

  return (
    <Card className="p-6">
      <CardHeader className="p-0">
        <CardTitle>Duyệt lịch bận giáo viên</CardTitle>
        <CardDescription>
          Chỉ các đăng ký ở trạng thái <strong>Đã duyệt</strong> mới được áp dụng vào thuật toán xếp lịch tự động.
        </CardDescription>
      </CardHeader>

      <div className="mt-4 flex gap-2">
        {(['PENDING', 'APPROVED', 'REJECTED'] as const).map((s) => (
          <Button
            key={s}
            size="sm"
            variant={status === s ? 'primary' : 'outline'}
            onClick={() => setStatus(s)}
          >
            {AVAILABILITY_STATUS_LABELS[s]}
          </Button>
        ))}
      </div>

      {query.isLoading ? (
        <div className="mt-4 flex items-center gap-2 text-sm text-ink-500">
          <Loader2 className="size-4 animate-spin" /> Đang tải danh sách…
        </div>
      ) : (
        <div className="mt-5 space-y-6">
          <div>
            <h4 className="mb-2 text-sm font-semibold text-ink-800">Lịch bận cố định theo tuần ({weekly.length})</h4>
            <TableWrap>
              <Table>
                <THead>
                  <TR>
                    <TH>Mã GV</TH>
                    <TH>Thứ / Tiết</TH>
                    <TH>Loại</TH>
                    <TH>Lý do</TH>
                    <TH>Trạng thái</TH>
                    <TH>Thao tác</TH>
                  </TR>
                </THead>
                <TBody>
                  {weekly.length === 0 ? (
                    <TR>
                      <TD colSpan={6} className="py-5 text-center text-sm text-ink-500">
                        Không có yêu cầu nào.
                      </TD>
                    </TR>
                  ) : (
                    weekly.map((item) => (
                      <TR key={item.id}>
                        <TD className="text-sm font-medium text-ink-800">
                          {(item as { teacherName?: string }).teacherName ?? 'Giáo viên'}
                        </TD>
                        <TD>
                          {WEEKDAY_LABELS[item.weekday]} · Tiết {item.fromPeriod}–{item.toPeriod}
                        </TD>
                        <TD>{TEACHER_AVAILABILITY_LABELS[item.kind]}</TD>
                        <TD>{item.reason ?? '—'}</TD>
                        <TD>
                          <Badge tone={item.status === 'APPROVED' ? 'success' : item.status === 'REJECTED' ? 'danger' : 'warning'}>
                            {AVAILABILITY_STATUS_LABELS[item.status]}
                          </Badge>
                        </TD>
                        <TD>
                          {item.status === 'PENDING' ? (
                            <div className="flex gap-1.5">
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => approveWeekly.mutate({ teacherId: item.teacherId, id: item.id })}
                              >
                                <Check className="size-3.5" /> Duyệt
                              </Button>
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => rejectWeekly.mutate({ teacherId: item.teacherId, id: item.id })}
                              >
                                <X className="size-3.5" /> Từ chối
                              </Button>
                            </div>
                          ) : '—'}
                        </TD>
                      </TR>
                    ))
                  )}
                </TBody>
              </Table>
            </TableWrap>
          </div>

          <div>
            <h4 className="mb-2 text-sm font-semibold text-ink-800">Lịch bận đột xuất theo ngày/giờ ({adHoc.length})</h4>
            <TableWrap>
              <Table>
                <THead>
                  <TR>
                    <TH>Mã GV</TH>
                    <TH>Thời gian</TH>
                    <TH>Lý do</TH>
                    <TH>Trạng thái</TH>
                    <TH>Thao tác</TH>
                  </TR>
                </THead>
                <TBody>
                  {adHoc.length === 0 ? (
                    <TR>
                      <TD colSpan={5} className="py-5 text-center text-sm text-ink-500">
                        Không có yêu cầu nào.
                      </TD>
                    </TR>
                  ) : (
                    adHoc.map((item) => (
                      <TR key={item.id}>
                        <TD className="text-sm font-medium text-ink-800">
                          {(item as { teacherName?: string }).teacherName ?? 'Giáo viên'}
                        </TD>
                        <TD className="text-xs">
                          {formatDateTime(item.startAt)} → {formatDateTime(item.endAt)}
                        </TD>
                        <TD>{item.reason}</TD>
                        <TD>
                          <Badge tone={item.status === 'APPROVED' ? 'success' : item.status === 'REJECTED' ? 'danger' : 'warning'}>
                            {AVAILABILITY_STATUS_LABELS[item.status]}
                          </Badge>
                        </TD>
                        <TD>
                          {item.status === 'PENDING' ? (
                            <div className="flex gap-1.5">
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => approveAdHoc.mutate({ teacherId: item.teacherId, id: item.id })}
                              >
                                <Check className="size-3.5" /> Duyệt
                              </Button>
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => rejectAdHoc.mutate({ teacherId: item.teacherId, id: item.id })}
                              >
                                <X className="size-3.5" /> Từ chối
                              </Button>
                            </div>
                          ) : '—'}
                        </TD>
                      </TR>
                    ))
                  )}
                </TBody>
              </Table>
            </TableWrap>
          </div>
        </div>
      )}
    </Card>
  )
}

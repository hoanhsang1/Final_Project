import {
  AlertCircle,
  CalendarCog,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Loader2,
  XCircle,
} from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { toast } from 'sonner'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { ConfirmDialog } from '@/components/ui/confirm-dialog'
import { Field, Input } from '@/components/ui/input'
import { PageHeader } from '@/components/ui/page-header'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { ErrorState } from '@/components/ui/states'
import { PageContainer } from '@/components/layout/page-container'
import { useClasses, useSubjectCategories } from '@/features/academic/hooks'
import { formatRomanSemester } from '@/features/academic/types'
import { useDepartments } from '@/features/organization/hooks'
import { useDepartmentScope } from '@/features/organization/use-scope'
import { DraftItemDialog } from '@/features/schedule/components/draft-item-dialog'
import { DraftWeekGrid } from '@/features/schedule/components/draft-week-grid'
import {
  ManualDraftItemDialog,
  type ManualTarget,
} from '@/features/schedule/components/manual-draft-item-dialog'
import {
  useAvailableRooms,
  useScheduleDraftDetail,
  useScheduleDraftMutations,
  useScheduleDrafts,
  useScheduleTimeSlots,
  useSchedules,
} from '@/features/schedule/hooks'
import {
  DRAFT_STATUS_LABELS,
  WEEKDAY_LABELS,
  type ScheduleDraftConfirmResult,
  type ScheduleDraftItem,
  type ScheduleDraftPatch,
  type ScheduleDraftStatus,
} from '@/features/schedule/types'
import { ApiError } from '@/lib/api-error'
import { PERM } from '@/lib/permissions'
import { usePermission } from '@/features/auth/hooks'

function today(): string {
  return new Date().toISOString().slice(0, 10)
}

function plusDays(days: number): string {
  const date = new Date()
  date.setDate(date.getDate() + days)
  return date.toISOString().slice(0, 10)
}

const STATUS_TONES: Record<ScheduleDraftStatus, 'neutral' | 'success' | 'danger' | 'warning' | 'info'> = {
  DRAFT: 'neutral',
  PENDING_FACULTY_REVIEW: 'warning',
  REVISION_REQUIRED: 'warning',
  FACULTY_APPROVED: 'info',
  PUBLISHED: 'success',
  CONFIRMED: 'success',
  REJECTED: 'danger',
  DISCARDED: 'danger',
  EXPIRED: 'danger',
}

export function AutoSchedulePage() {
  const { can } = usePermission()
  const scope = useDepartmentScope()
  const departments = useDepartments()
  const faculties = useSubjectCategories()
  const schedulingDepartments = useMemo(
    () => (departments.data ?? []).filter((d) => d.modules.includes('SCHEDULE_MANAGEMENT')),
    [departments.data],
  )
  const [departmentId, setDepartmentId] = useState<string>(scope.departmentId ?? '')
  const [selectedFacultyId, setSelectedFacultyId] = useState<string>('')
  const effectiveDepartmentId = scope.isScoped
    ? scope.departmentId
    : (departmentId && schedulingDepartments.some((d) => d.id === departmentId)
        ? departmentId
        : schedulingDepartments[0]?.id) || ''

  // ---- Form tạo lịch nháp ----
  const [selectedClassIds, setSelectedClassIds] = useState<string[]>([])
  const [selectedSemesterNo, setSelectedSemesterNo] = useState<string>('1')
  const [selectedRoomIds, setSelectedRoomIds] = useState<string[]>([])
  const [roomBuildingFilter, setRoomBuildingFilter] = useState<string>('all')
  const [roomTypeFilter, setRoomTypeFilter] = useState<string>('all')
  const [dateFrom, setDateFrom] = useState(today())
  const [dateTo, setDateTo] = useState(plusDays(28))
  const [sessionDays, setSessionDays] = useState<number[]>([1, 2, 3, 4, 5])

  // ---- Lịch nháp đang mở ----
  const [activeDraftId, setActiveDraftId] = useState<string | null>(null)
  const [week, setWeek] = useState(1)
  const [classFilter, setClassFilter] = useState('all')
  const [teacherFilter, setTeacherFilter] = useState('all')
  const [onlyExceptions, setOnlyExceptions] = useState(false)
  const [editing, setEditing] = useState<ScheduleDraftItem | null>(null)
  const [saveError, setSaveError] = useState<string | null>(null)
  const [manualTarget, setManualTarget] = useState<ManualTarget | null>(null)
  const [manualError, setManualError] = useState<string | null>(null)
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [discardOpen, setDiscardOpen] = useState(false)
  const [confirmFailures, setConfirmFailures] = useState<ScheduleDraftConfirmResult['failed']>([])

  // Chỉ tải lớp thuộc Khoa (subject_category) đã chọn (không gộp lớp nhiều Khoa trong 1 đợt).
  const classes = useClasses(
    {
      page: 1,
      size: 100,
      selectable: true,
      hasSubjects: true,
      categoryId: selectedFacultyId || undefined,
    },
    Boolean(selectedFacultyId),
  )
  const existingSchedules = useSchedules(
    effectiveDepartmentId || null,
    useMemo(
      () => ({
        from: `${dateFrom}T00:00:00.000Z`,
        to: `${dateTo}T23:59:59.999Z`,
      }),
      [dateFrom, dateTo],
    ),
  )
  const availableRooms = useAvailableRooms(
    { dateFrom, dateTo, sessionDays },
    Boolean(selectedFacultyId) && Boolean(dateFrom) && Boolean(dateTo),
  )
  const timeSlots = useScheduleTimeSlots()
  const drafts = useScheduleDrafts(effectiveDepartmentId || null)
  const detail = useScheduleDraftDetail(effectiveDepartmentId || null, activeDraftId, week)
  const mutations = useScheduleDraftMutations(effectiveDepartmentId || null)

  function changeDepartment(id: string) {
    setDepartmentId(id)
    setSelectedClassIds([])
    setActiveDraftId(null)
    setWeek(1)
    setConfirmFailures([])
    setConfirmOpen(false)
    setDiscardOpen(false)
  }

  function changeFaculty(id: string) {
    setSelectedFacultyId(id)
    setSelectedClassIds([])
  }

  const classSessionCountById = useMemo(() => {
    const map = new Map<string, number>()
    for (const s of existingSchedules.data ?? []) {
      if (s.status !== 'cancelled') {
        map.set(s.classId, (map.get(s.classId) ?? 0) + 1)
      }
    }
    return map
  }, [existingSchedules.data])

  const classItems = useMemo(() => classes.data?.items ?? [], [classes.data])
  const classNameById = useMemo(
    () => new Map(classItems.map((item) => [item.id, `${item.classCode} · ${item.name}`])),
    [classItems],
  )
  const classNameOf = (classId: string, item?: ScheduleDraftItem) => {
    if (item?.classCode && item?.className) return `${item.classCode} · ${item.className}`
    if (item?.className) return item.className
    return classNameById.get(classId) ?? 'Lớp học chưa xác định'
  }
  const slots = timeSlots.data ?? []
  const configMissing = timeSlots.isSuccess && slots.length === 0
  const canCreate = can(PERM.scheduleCreate)
  const canReview = can(PERM.scheduleFacultyReview) || canCreate
  const canPublish = can(PERM.schedulePublish) || canCreate
  const detailData = detail.data
  const canEdit =
    canCreate &&
    (detailData?.status === 'DRAFT' ||
      detailData?.status === 'REVISION_REQUIRED' ||
      detailData?.status === 'PENDING_FACULTY_REVIEW')

  const teachersInDraft = useMemo(() => {
    const map = new Map<string, string>()
    detailData?.items.forEach((item) => {
      if (item.teacherId) map.set(item.teacherId, item.teacherName ?? item.teacherId.slice(0, 8))
    })
    return Array.from(map.entries())
  }, [detailData])

  const filteredItems = useMemo(
    () =>
      (detailData?.items ?? []).filter(
        (item) =>
          (classFilter === 'all' || item.classId === classFilter) &&
          (teacherFilter === 'all' || item.teacherId === teacherFilter) &&
          (!onlyExceptions || item.exception),
      ),
    [detailData, classFilter, teacherFilter, onlyExceptions],
  )

  function toggleClass(id: string) {
    setSelectedClassIds((prev) => {
      const removing = prev.includes(id)
      const next = removing ? prev.filter((value) => value !== id) : [...prev, id]
      if (!removing && prev.length === 0) {
        const picked = classItems.find((c) => c.id === id)
        if (picked?.currentSemesterNo && picked.currentSemesterNo > 0) {
          setSelectedSemesterNo(String(picked.currentSemesterNo))
        }
      }
      return next
    })
  }

  function toggleDay(day: number) {
    setSessionDays((prev) =>
      prev.includes(day) ? prev.filter((value) => value !== day) : [...prev, day].sort(),
    )
  }

  function createDraft() {
    if (!effectiveDepartmentId) return
    const parsedSemester = parseInt(selectedSemesterNo, 10)
    mutations.create.mutate(
      {
        classIds: selectedClassIds,
        dateFrom,
        dateTo,
        sessionDays: sessionDays.length > 0 ? sessionDays : undefined,
        roomIds: selectedRoomIds.length > 0 ? selectedRoomIds : undefined,
        facultyDepartmentId: selectedFacultyId || undefined,
        semesterNo: Number.isFinite(parsedSemester) && parsedSemester > 0 ? parsedSemester : 1,
      },
      {
        onSuccess: (created) => {
          setActiveDraftId(created.id)
          setWeek(1)
          setClassFilter('all')
          setTeacherFilter('all')
          setConfirmFailures([])
          toast.success(`Đã tạo lịch nháp với ${created.totalItems} buổi dự kiến.`)
        },
        onError: (error) => toast.error(ApiError.from(error).message),
      },
    )
  }

  function openDraft(id: string) {
    setActiveDraftId(id)
    setWeek(1)
    setClassFilter('all')
    setTeacherFilter('all')
    setConfirmFailures([])
  }

  function saveItem(patch: ScheduleDraftPatch) {
    if (!activeDraftId || !editing) return
    setSaveError(null)
    mutations.patchItem.mutate(
      { draftId: activeDraftId, itemId: editing.id, patch },
      {
        onSuccess: () => {
          setEditing(null)
          toast.success('Đã cập nhật buổi học trong lịch nháp.')
        },
        onError: (error) => setSaveError(ApiError.from(error).message),
      },
    )
  }

  function confirmDraft() {
    if (!activeDraftId) return
    mutations.confirm.mutate(activeDraftId, {
      onSuccess: (result) => {
        setConfirmOpen(false)
        if (result.failed.length > 0) {
          setConfirmFailures(result.failed)
          toast.error('Không xác nhận được lịch nháp. Toàn bộ thay đổi đã được hoàn tác.')
        } else {
          setConfirmFailures([])
          toast.success(`Đã xác nhận ${result.created} buổi học vào lịch chính thức.`)
        }
      },
      onError: (error) => toast.error(ApiError.from(error).message),
    })
  }

  function discardDraft() {
    if (!activeDraftId) return
    mutations.discard.mutate(activeDraftId, {
      onSuccess: () => {
        setDiscardOpen(false)
        setActiveDraftId(null)
        toast.success('Đã huỷ lịch nháp.')
      },
      onError: (error) => toast.error(ApiError.from(error).message),
    })
  }

  const draftClassBreakdown = useMemo(() => {
    if (!detailData) return null
    if (detailData.classProgress && detailData.classProgress.length > 0) {
      const completeClasses = detailData.classProgress.filter((c) => c.complete).length
      const partialClasses = detailData.classProgress.filter(
        (c) => !c.complete && c.subjects.some((s) => s.totalScheduled > 0),
      ).length
      return {
        totalClasses: detailData.classProgress.length,
        completeClasses,
        partialClasses,
      }
    }
    const scheduledIds = new Set(detailData.items.map((item) => item.classId))
    const unscheduledIds = new Set(detailData.unscheduled.map((item) => item.classId))
    let completeClasses = 0
    let partialClasses = 0
    for (const cid of detailData.classIds) {
      if (scheduledIds.has(cid) && !unscheduledIds.has(cid)) completeClasses++
      else if (scheduledIds.has(cid) && unscheduledIds.has(cid)) partialClasses++
    }
    return {
      totalClasses: detailData.classIds.length,
      completeClasses,
      partialClasses,
    }
  }, [detailData])

  const canRun =
    canCreate &&
    Boolean(effectiveDepartmentId) &&
    Boolean(selectedFacultyId) &&
    selectedClassIds.length > 0

  return (
    <PageContainer>
      <PageHeader
        eyebrow="Đào tạo › Lịch học"
        title="Xếp lịch tự động"
        description="Tạo lịch nháp cho nhiều lớp, xem lưới tuần, sửa tay nếu cần rồi xác nhận mới ghi vào lịch chính thức."
      />

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <div>
          <Field label="1 · Chọn Khoa" labelSize="sm" required>
            <Select value={selectedFacultyId} onValueChange={changeFaculty}>
              <SelectTrigger className="sm:w-80" aria-label="Chọn Khoa">
                <SelectValue placeholder="Chọn Khoa để tải danh sách lớp" />
              </SelectTrigger>
              <SelectContent>
                {(faculties.data ?? []).map((faculty) => (
                  <SelectItem key={faculty.id} value={faculty.id}>
                    {faculty.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
          <p className="mt-1 text-xs text-ink-500">
            Mỗi đợt xếp lịch chỉ xử lý các lớp thuộc cùng một Khoa.
          </p>
        </div>

        {!scope.isScoped && (
          <div>
            <Field label="Đơn vị lưu lịch nháp (Phòng ban)" labelSize="sm">
              <Select value={effectiveDepartmentId ?? ''} onValueChange={changeDepartment}>
                <SelectTrigger className="sm:w-80">
                  <SelectValue placeholder="Chọn phòng ban" />
                </SelectTrigger>
                <SelectContent>
                  {schedulingDepartments.map((department) => (
                    <SelectItem key={department.id} value={department.id}>
                      {department.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
          </div>
        )}

        <div className="flex flex-wrap gap-3">
          <Field label="Học kỳ cần xếp" labelSize="sm">
            <Select value={selectedSemesterNo} onValueChange={setSelectedSemesterNo}>
              <SelectTrigger className="w-44" aria-label="Học kỳ cần xếp">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {[1, 2, 3, 4, 5, 6].map((sem) => (
                  <SelectItem key={sem} value={String(sem)}>
                    Học kỳ {formatRomanSemester(sem)} (HK{sem})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
          <Field label="Từ ngày" labelSize="sm">
            <Input type="date" value={dateFrom} onChange={(event) => setDateFrom(event.target.value)} />
          </Field>
          <Field label="Đến ngày" labelSize="sm">
            <Input type="date" value={dateTo} onChange={(event) => setDateTo(event.target.value)} />
          </Field>
        </div>

        <div>
          <p className="mb-1.5 text-sm font-medium text-ink-700">Các thứ được phép xếp</p>
          <div className="flex flex-wrap gap-2">
            {[1, 2, 3, 4, 5, 6, 7].map((day) => (
              <button
                key={day}
                type="button"
                onClick={() => toggleDay(day)}
                className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                  sessionDays.includes(day)
                    ? 'border-jade-700 bg-jade-700 text-white'
                    : 'border-line-strong bg-surface text-ink-700 hover:border-jade-400'
                }`}
              >
                {WEEKDAY_LABELS[day]}
              </button>
            ))}
          </div>
        </div>

        {selectedFacultyId ? (
          <div className="lg:col-span-2">
            <p className="mb-1.5 text-sm font-medium text-ink-700">
              Phòng học khả dụng trong khoảng {dateFrom} → {dateTo}{' '}
              <span className="text-xs font-normal text-ink-500">
                (ẩn phòng đã kín toàn bộ khung giờ; bỏ trống = tự chọn tất cả phòng còn chỗ)
              </span>
            </p>
            {availableRooms.isLoading ? (
              <p className="text-xs text-ink-500">Đang kiểm tra lịch phòng trên toàn khoảng ngày...</p>
            ) : availableRooms.isError ? (
              <p className="text-xs text-danger-600">Không tải được danh sách phòng khả dụng.</p>
            ) : (availableRooms.data ?? []).length === 0 ? (
              <p className="text-xs text-warning-600">
                Tất cả phòng học đã kín lịch trong khoảng thời gian này.
              </p>
            ) : (
              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <Select value={roomBuildingFilter} onValueChange={setRoomBuildingFilter}>
                    <SelectTrigger className="h-8 w-40 text-xs" aria-label="Lọc phòng theo tòa khu">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">Mọi tòa / khu</SelectItem>
                      {Array.from(
                        new Set(
                          (availableRooms.data ?? [])
                            .map((r) => r.building)
                            .filter((b): b is string => Boolean(b?.trim())),
                        ),
                      )
                        .sort()
                        .map((building) => (
                          <SelectItem key={building} value={building}>
                            {building}
                          </SelectItem>
                        ))}
                    </SelectContent>
                  </Select>
                  <Select value={roomTypeFilter} onValueChange={setRoomTypeFilter}>
                    <SelectTrigger className="h-8 w-48 text-xs" aria-label="Lọc phòng theo chức năng">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">Mọi chức năng phòng</SelectItem>
                      <SelectItem value="classroom">Phòng học lý thuyết</SelectItem>
                      <SelectItem value="computer_room">Phòng máy / Thực hành</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="flex max-h-40 flex-wrap gap-2 overflow-y-auto rounded-lg border border-line p-2.5">
                  {(availableRooms.data ?? [])
                    .filter(
                      (room) =>
                        (roomBuildingFilter === 'all' || room.building === roomBuildingFilter) &&
                        (roomTypeFilter === 'all' || room.roomType === roomTypeFilter),
                    )
                    .map((room) => {
                      const checked = selectedRoomIds.includes(room.id)
                      return (
                        <label
                          key={room.id}
                          className="flex cursor-pointer items-center gap-2 rounded-md border border-line bg-surface px-2.5 py-1.5 text-xs hover:border-jade-400"
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() =>
                              setSelectedRoomIds((prev) =>
                                prev.includes(room.id)
                                  ? prev.filter((id) => id !== room.id)
                                  : [...prev, room.id],
                              )
                            }
                          />
                          <span className="font-medium text-ink-800">{room.code}</span>
                          {room.building ? (
                            <span className="text-ink-400">· {room.building}</span>
                          ) : null}
                          <span className="text-ink-500">({room.capacity} chỗ)</span>
                          <Badge
                            tone={room.availabilityStatus === 'AVAILABLE' ? 'success' : 'warning'}
                            size="sm"
                          >
                            {room.availabilityStatus === 'AVAILABLE'
                              ? 'Còn trống'
                              : `Còn ${room.freeSlots}/${room.totalSlots} tiết`}
                          </Badge>
                        </label>
                      )
                    })}
                </div>
              </div>
            )}
          </div>
        ) : null}

        <div className="lg:col-span-2">
          <p className="mb-1.5 text-sm font-medium text-ink-700">
            2 · Chọn lớp thuộc Khoa cần xếp lịch
            {selectedClassIds.length > 0 && (
              <span className="ml-2 rounded-full bg-jade-100 px-2 py-0.5 text-xs font-semibold text-jade-800">
                {selectedClassIds.length} đã chọn
              </span>
            )}
          </p>
          {!selectedFacultyId ? (
            <div className="rounded-lg border border-dashed border-line-strong bg-surface-muted px-4 py-6 text-center text-sm text-ink-500">
              Vui lòng chọn Khoa ở bước 1 để hiển thị các lớp thuộc Khoa đó.
            </div>
          ) : classes.isLoading || classes.isFetching ? (
            <p className="text-sm text-ink-500">Đang tải danh sách lớp của Khoa...</p>
          ) : classes.isError ? (
            <p className="py-4 text-center text-sm text-danger-600">
              Không tải được danh sách lớp. Vui lòng tải lại trang.
            </p>
          ) : (
            <div className="flex max-h-64 flex-col gap-1 overflow-y-auto rounded-lg border border-line p-2">
              {classItems.map((schoolClass) => {
                const existingCount = classSessionCountById.get(schoolClass.id) ?? 0
                return (
                  <label
                    key={schoolClass.id}
                    className="flex cursor-pointer flex-wrap items-center justify-between gap-2 rounded-md px-2.5 py-2 hover:bg-ink-50"
                  >
                    <div className="flex items-center gap-2.5">
                      <input
                        type="checkbox"
                        className="size-4 rounded border-line-strong"
                        checked={selectedClassIds.includes(schoolClass.id)}
                        onChange={() => toggleClass(schoolClass.id)}
                      />
                      <div>
                        <p className="text-sm font-medium text-ink-900">
                          {schoolClass.classCode} · {schoolClass.name}
                        </p>
                        <p className="text-2xs text-ink-500">
                          {schoolClass.curriculumName ?? 'Chưa gán CTĐT'}
                          {` · Đang ở HK ${formatRomanSemester(schoolClass.currentSemesterNo ?? 1)}`}
                          {schoolClass.academicYear ? ` · ${schoolClass.academicYear}` : ''}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      {existingCount > 0 ? (
                        <>
                          <Badge tone="warning" size="sm">
                            Xếp lịch một phần ({existingCount} buổi)
                          </Badge>
                          <Link
                            to="/lich-hoc"
                            onClick={(event) => event.stopPropagation()}
                            className="text-2xs font-medium text-jade-700 hover:underline"
                          >
                            Xem lịch
                          </Link>
                        </>
                      ) : (
                        <Badge tone="neutral" size="sm">
                          Chưa xếp lịch
                        </Badge>
                      )}
                    </div>
                  </label>
                )
              })}
              {classItems.length === 0 && (
                <p className="py-4 text-center text-sm text-ink-500">
                  Khoa này chưa có lớp nào được gán chương trình đào tạo kèm môn học.{' '}
                  <Link to="/dao-tao/lop-hoc" className="font-medium text-jade-700 underline">
                    Gán chương trình cho lớp
                  </Link>{' '}
                  rồi quay lại xếp lịch.
                </p>
              )}
            </div>
          )}
        </div>
      </div>

      <div className="mt-6 flex flex-wrap items-center gap-3">
        <Button size="md" disabled={!canRun || mutations.create.isPending} onClick={createDraft}>
          {mutations.create.isPending ? (
            <>
              <Loader2 className="size-4 animate-spin" />
              Đang tạo lịch nháp...
            </>
          ) : (
            <>
              <CalendarCog className="size-4" />
              Tạo lịch nháp
            </>
          )}
        </Button>
        {!canCreate && <p className="text-sm text-danger-500">Bạn không có quyền xếp lịch.</p>}
        {!effectiveDepartmentId && (
          <p className="text-sm text-ink-500">Chọn phòng ban để lưu lịch nháp.</p>
        )}
        {configMissing && (
          <p className="flex items-center gap-1.5 text-sm text-warning-600">
            <AlertCircle className="size-4" />
            Chưa cấu hình khung tiết.
            <Link to="/dao-tao/cau-hinh-lich" className="font-medium text-jade-700 hover:underline">
              Mở cấu hình lịch
            </Link>
          </p>
        )}
      </div>

      {confirmFailures.length > 0 && (
        <div className="mt-6 rounded-xl border border-danger-100 bg-danger-50 px-4 py-3">
          <p className="mb-2 flex items-center gap-1.5 text-sm font-semibold text-danger-500">
            <XCircle className="size-4" />
            Không xác nhận được — toàn bộ thay đổi đã được hoàn tác
          </p>
          <ul className="space-y-1 text-xs text-danger-500">
            {confirmFailures.map((failure) => (
              <li key={failure.itemId}>
                {classNameOf(failure.classId ?? '')} · {failure.subjectName ?? '—'} — {failure.reason}
              </li>
            ))}
          </ul>
        </div>
      )}

      {activeDraftId && detail.isLoading ? (
        <p className="mt-8 flex items-center gap-2 text-sm text-ink-500">
          <Loader2 className="size-4 animate-spin" />
          Đang tải lịch nháp...
        </p>
      ) : null}

      {activeDraftId && detail.isError ? (
        <div className="mt-8">
          <ErrorState
            title="Không tải được lịch nháp"
            description={ApiError.from(detail.error).message}
            onRetry={() => void detail.refetch()}
          />
        </div>
      ) : null}

      {activeDraftId && detailData ? (
        <section className="mt-8 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-surface px-4 py-3">
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-2">
                <h2 className="text-sm font-semibold text-ink-900">Bản nháp lịch học (Draft)</h2>
                <Badge tone={STATUS_TONES[detailData.status]}>
                  {DRAFT_STATUS_LABELS[detailData.status]}
                </Badge>
              </div>
              <div className="flex flex-wrap items-center gap-2 text-xs text-ink-600">
                <span>
                  <strong>{draftClassBreakdown?.totalClasses ?? detailData.classIds.length}</strong> lớp
                  chọn
                </span>
                <span>·</span>
                <span>
                  <strong>{draftClassBreakdown?.completeClasses ?? 0}</strong> lớp đủ môn
                </span>
                <span>·</span>
                <span>
                  <strong>{draftClassBreakdown?.partialClasses ?? 0}</strong> lớp xếp một phần
                </span>
                <span>·</span>
                <span className="text-success-600">
                  <strong>{detailData.totalItems}</strong> buổi xếp được
                </span>
                <span>·</span>
                <span>
                  <strong>{detailData.exceptionCount}</strong> ngoại lệ
                </span>
                <span>·</span>
                <span className={detailData.unscheduledCount > 0 ? 'text-danger-600' : ''}>
                  <strong>{detailData.unscheduledCount}</strong> yêu cầu chưa xếp được
                </span>
              </div>
            </div>

            <div className="flex shrink-0 flex-wrap items-center gap-2">
              <Button
                size="icon-sm"
                variant="outline"
                aria-label="Tuần trước"
                disabled={week <= 1}
                onClick={() => {
                  setWeek((value) => Math.max(1, value - 1))
                  setEditing(null)
                }}
              >
                <ChevronLeft className="size-4" />
              </Button>
              <span className="text-xs font-medium text-ink-700">
                Tuần {detailData.week}/{detailData.totalWeeks}
              </span>
              <Button
                size="icon-sm"
                variant="outline"
                aria-label="Tuần sau"
                disabled={week >= detailData.totalWeeks}
                onClick={() => {
                  setWeek((value) => Math.min(detailData.totalWeeks, value + 1))
                  setEditing(null)
                }}
              >
                <ChevronRight className="size-4" />
              </Button>

              {canCreate &&
                (detailData.status === 'DRAFT' || detailData.status === 'REVISION_REQUIRED') && (
                  <Button
                    size="sm"
                    variant="outline"
                    isLoading={mutations.submit.isPending}
                    onClick={() =>
                      mutations.submit.mutate(
                        { draftId: detailData.id },
                        {
                          onSuccess: () =>
                            toast.success('Đã gửi bản nháp đến Khoa duyệt và giữ chỗ tài nguyên.'),
                          onError: (e) => toast.error(ApiError.from(e).message),
                        },
                      )
                    }
                  >
                    Gửi Khoa duyệt
                  </Button>
                )}
              {canReview && detailData.status === 'PENDING_FACULTY_REVIEW' && (
                <>
                  <Button
                    size="sm"
                    isLoading={mutations.approve.isPending}
                    onClick={() =>
                      mutations.approve.mutate(
                        { draftId: detailData.id },
                        {
                          onSuccess: () => toast.success('Khoa đã duyệt bản nháp lịch.'),
                          onError: (e) => toast.error(ApiError.from(e).message),
                        },
                      )
                    }
                  >
                    Khoa duyệt
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    isLoading={mutations.requestRevision.isPending}
                    onClick={() =>
                      mutations.requestRevision.mutate(
                        {
                          draftId: detailData.id,
                          note: 'Khoa đề nghị Phòng Giáo vụ điều chỉnh lại một số buổi học.',
                        },
                        {
                          onSuccess: () => toast.success('Đã gửi yêu cầu chỉnh sửa về Phòng Giáo vụ.'),
                          onError: (e) => toast.error(ApiError.from(e).message),
                        },
                      )
                    }
                  >
                    Yêu cầu sửa
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    isLoading={mutations.reject.isPending}
                    onClick={() =>
                      mutations.reject.mutate(
                        { draftId: detailData.id, note: 'Khoa từ chối bản nháp.' },
                        {
                          onSuccess: () =>
                            toast.success('Khoa đã từ chối bản nháp và giải phóng tài nguyên.'),
                          onError: (e) => toast.error(ApiError.from(e).message),
                        },
                      )
                    }
                  >
                    Từ chối
                  </Button>
                </>
              )}
              {canPublish && detailData.status === 'FACULTY_APPROVED' && (
                <Button
                  size="sm"
                  isLoading={mutations.publish.isPending}
                  onClick={() =>
                    mutations.publish.mutate(detailData.id, {
                      onSuccess: (res) => {
                        if (res.failed.length > 0) {
                          setConfirmFailures(res.failed)
                          toast.error('Không công bố được bản nháp. Đã hoàn tác.')
                        } else {
                          setConfirmFailures([])
                          toast.success(`Đã công bố ${res.created} buổi học chính thức.`)
                        }
                      },
                      onError: (e) => toast.error(ApiError.from(e).message),
                    })
                  }
                >
                  <CheckCircle2 className="size-4" />
                  Công bố chính thức
                </Button>
              )}
              {canCreate && detailData.status === 'DRAFT' && (
                <Button size="sm" onClick={() => setConfirmOpen(true)}>
                  <CheckCircle2 className="size-4" />
                  Xác nhận nhanh
                </Button>
              )}
              {canCreate &&
                detailData.status !== 'CONFIRMED' &&
                detailData.status !== 'PUBLISHED' && (
                  <Button size="sm" variant="outline" onClick={() => setDiscardOpen(true)}>
                    Huỷ lịch nháp
                  </Button>
                )}
              <Button size="sm" variant="ghost" onClick={() => setActiveDraftId(null)}>
                Đóng
              </Button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Select value={classFilter} onValueChange={setClassFilter}>
              <SelectTrigger className="w-56">
                <SelectValue placeholder="Lọc theo lớp" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Tất cả lớp</SelectItem>
                {detailData.classIds.map((classId) => (
                  <SelectItem key={classId} value={classId}>
                    {classNameOf(classId)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={teacherFilter} onValueChange={setTeacherFilter}>
              <SelectTrigger className="w-56">
                <SelectValue placeholder="Lọc theo giáo viên" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Tất cả giáo viên</SelectItem>
                {teachersInDraft.map(([teacherId, name]) => (
                  <SelectItem key={teacherId} value={teacherId}>
                    {name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {detailData.exceptionCount > 0 && (
              <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-warning-200 bg-warning-50/60 px-3 py-1.5 text-xs text-warning-800">
                <input
                  type="checkbox"
                  checked={onlyExceptions}
                  onChange={(e) => setOnlyExceptions(e.target.checked)}
                />
                <span>
                  Chỉ xem buổi ngoại lệ ({detailData.exceptionCount}) — đã xếp nhưng tự đổi phòng/tiết/ngày
                </span>
              </label>
            )}
          </div>

          <DraftWeekGrid
            detail={{ ...detailData, items: filteredItems }}
            timeSlots={slots}
            classNameOf={classNameOf}
            canEdit={canEdit}
            onEdit={(item) => {
              setSaveError(null)
              setEditing(item)
            }}
          />

          {detailData.classProgress && detailData.classProgress.length > 0 && (
            <div className="space-y-3">
              <h3 className="text-sm font-semibold text-ink-900">
                Tình trạng xếp lịch theo lớp &amp; môn học (Học kỳ {formatRomanSemester(detailData.semesterNo ?? 1)})
              </h3>
              <div className="grid gap-3 md:grid-cols-2">
                {detailData.classProgress.map((cp) => (
                  <div
                    key={cp.classId}
                    className="space-y-2 rounded-xl border border-line bg-surface p-3.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-ink-900">
                        {cp.classCode && cp.className
                          ? `${cp.classCode} · ${cp.className}`
                          : classNameOf(cp.classId)}
                      </span>
                      <Badge tone={cp.complete ? 'success' : 'warning'} size="sm">
                        {cp.complete
                          ? `Đã xếp đủ lịch (${cp.completeSubjects}/${cp.totalSubjects} môn)`
                          : `Chưa đủ (${cp.completeSubjects}/${cp.totalSubjects} môn)`}
                      </Badge>
                    </div>
                    <ul className="space-y-1.5 text-xs">
                      {cp.subjects.map((sub) => (
                        <li
                          key={sub.subjectId}
                          className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-line/70 bg-surface-muted/40 px-2.5 py-1.5"
                        >
                          <div>
                            <span className="font-medium text-ink-800">{sub.subjectName}</span>
                            {sub.credits != null && (
                              <span className="ml-1.5 text-2xs text-ink-500">({sub.credits} TC)</span>
                            )}
                          </div>
                          <div className="flex items-center gap-2">
                            {sub.offCampusExempt ? (
                              <Badge tone="info" size="sm">
                                Ngoài trường / TT Doanh nghiệp (miễn xếp phòng)
                              </Badge>
                            ) : (
                              <>
                                <span
                                  className={
                                    sub.complete
                                      ? 'text-success-700'
                                      : 'font-medium text-warning-700'
                                  }
                                >
                                  {sub.totalScheduled}/{sub.plannedSessions} buổi
                                  {sub.missingSessions > 0 ? ` (thiếu ${sub.missingSessions})` : ''}
                                </span>
                                {!sub.complete && canEdit && (
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    className="h-6 px-2 text-2xs"
                                    onClick={() => {
                                      setManualError(null)
                                      setManualTarget({
                                        classId: cp.classId,
                                        subjectId: sub.subjectId,
                                        subjectName: sub.subjectName,
                                        reason:
                                          sub.missingSessions > 0
                                            ? `Môn ${sub.subjectName} đang thiếu ${sub.missingSessions} buổi học.`
                                            : 'Còn buổi chưa xếp được.',
                                      })
                                    }}
                                  >
                                    Xếp thủ công
                                  </Button>
                                )}
                              </>
                            )}
                          </div>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div>
            <h3 className="mb-2 flex items-center gap-1.5 text-sm font-semibold text-danger-500">
              <AlertCircle className="size-4" />
              Chưa xếp được ({detailData.unscheduledCount})
            </h3>
            {detailData.unscheduled.length === 0 ? (
              <p className="text-sm text-ink-500">Tất cả buổi dự kiến đều đã xếp được.</p>
            ) : (
              <ul className="divide-y divide-line rounded-xl border border-line bg-surface px-4 py-2 text-xs text-ink-700">
                {detailData.unscheduled.map((item) => (
                  <li key={item.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                    <div>
                      <span className="font-medium text-ink-900">{classNameOf(item.classId)}</span>
                      {item.subjectName ? (
                        <span className="font-medium text-jade-700"> · {item.subjectName}</span>
                      ) : null}
                      {item.sessionNo ? <span> · Buổi {item.sessionNo}</span> : null}
                      <span className="text-ink-500"> — {item.reason}</span>
                    </div>
                    {canEdit && (
                      <Button
                        size="sm"
                        variant="outline"
                        className="h-7 px-2.5 text-xs"
                        onClick={() => {
                          setManualError(null)
                          setManualTarget({
                            unscheduledId: item.id,
                            classId: item.classId,
                            subjectId: item.subjectId,
                            subjectName: item.subjectName ?? 'Môn học',
                            reason: item.reason,
                          })
                        }}
                      >
                        Xếp thủ công
                      </Button>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
      ) : (
        <section className="mt-8">
          <h2 className="mb-2 text-sm font-semibold text-ink-900">Lịch nháp gần đây</h2>
          {!effectiveDepartmentId ? (
            <p className="text-sm text-ink-500">Chọn phòng ban để xem lịch nháp.</p>
          ) : drafts.isLoading ? (
            <p className="text-sm text-ink-500">Đang tải danh sách lịch nháp...</p>
          ) : (drafts.data ?? []).length === 0 ? (
            <p className="text-sm text-ink-500">Chưa có lịch nháp nào.</p>
          ) : (
            <ul className="divide-y divide-line rounded-xl border border-line bg-surface">
              {(drafts.data ?? []).map((draft) => (
                <li key={draft.id} className="flex flex-wrap items-center gap-3 px-4 py-3 text-sm">
                  <Badge tone={STATUS_TONES[draft.status]}>
                    {DRAFT_STATUS_LABELS[draft.status]}
                  </Badge>
                  <span className="text-ink-700">
                    {draft.dateFrom} → {draft.dateTo}
                  </span>
                  <span className="text-xs text-ink-500">
                    {draft.classIds.length} lớp · {draft.itemCount} buổi · {draft.unscheduledCount} chưa
                    xếp được
                  </span>
                  <span className="text-xs text-ink-400">
                    Tạo lúc {new Date(draft.createdAt).toLocaleString('vi-VN')}
                  </span>
                  <Button
                    size="sm"
                    variant="outline"
                    className="ml-auto"
                    onClick={() => openDraft(draft.id)}
                  >
                    Mở
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      {detailData && editing && (
        <DraftItemDialog
          item={editing}
          detail={detailData}
          timeSlots={slots}
          departmentId={effectiveDepartmentId ?? ''}
          classNameOf={classNameOf}
          isSaving={mutations.patchItem.isPending}
          error={saveError}
          onClose={() => {
            setEditing(null)
            setSaveError(null)
          }}
          onSave={saveItem}
        />
      )}

      {detailData && manualTarget && (
        <ManualDraftItemDialog
          target={manualTarget}
          detail={detailData}
          timeSlots={slots}
          departmentId={effectiveDepartmentId ?? ''}
          classNameOf={classNameOf}
          isSaving={mutations.addManualItem.isPending}
          error={manualError}
          onClose={() => {
            setManualTarget(null)
            setManualError(null)
          }}
          onSave={(input) => {
            setManualError(null)
            mutations.addManualItem.mutate(
              { draftId: detailData.id, input },
              {
                onSuccess: (updated) => {
                  setManualTarget(null)
                  setWeek(updated.week)
                  toast.success('Đã xếp thủ công buổi học vào lịch nháp.')
                },
                onError: (err) => setManualError(ApiError.from(err).message),
              },
            )
          }}
        />
      )}

      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title="Xác nhận lịch nháp?"
        description="Hệ thống sẽ kiểm tra lại toàn bộ ràng buộc và ghi các buổi học vào lịch chính thức. Nếu một buổi bị trùng, toàn bộ thay đổi sẽ được hoàn tác."
        confirmLabel="Xác nhận lịch"
        tone="primary"
        isLoading={mutations.confirm.isPending}
        onConfirm={confirmDraft}
      />

      {detailData && manualTarget && (
        <ManualDraftItemDialog
          target={manualTarget}
          detail={detailData}
          timeSlots={slots}
          departmentId={effectiveDepartmentId ?? ''}
          classNameOf={classNameOf}
          isSaving={mutations.addManualItem.isPending}
          error={manualError}
          onClose={() => {
            setManualTarget(null)
            setManualError(null)
          }}
          onSave={(input) => {
            setManualError(null)
            mutations.addManualItem.mutate(
              { draftId: detailData.id, input },
              {
                onSuccess: (updated) => {
                  setManualTarget(null)
                  setWeek(updated.week)
                  toast.success('Đã xếp thủ công buổi học vào lịch nháp.')
                },
                onError: (err) => setManualError(ApiError.from(err).message),
              },
            )
          }}
        />
      )}

      <ConfirmDialog
        open={discardOpen}
        onOpenChange={setDiscardOpen}
        title="Huỷ lịch nháp?"
        description="Lịch nháp sẽ được đánh dấu đã huỷ và không thể sửa hay xác nhận nữa."
        confirmLabel="Huỷ lịch nháp"
        isLoading={mutations.discard.isPending}
        onConfirm={discardDraft}
      />
    </PageContainer>
  )
}

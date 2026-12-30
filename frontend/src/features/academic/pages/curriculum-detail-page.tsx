import {
  BookOpen,
  Calculator,
  Pencil,
  Plus,
  Trash2,
  ToggleLeft,
  ToggleRight,
} from 'lucide-react'
import { useDeferredValue, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { toast } from 'sonner'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { ConfirmDialog } from '@/components/ui/confirm-dialog'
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
import { Field, Input, Textarea } from '@/components/ui/input'
import { PageHeader } from '@/components/ui/page-header'
import { SearchInput } from '@/components/ui/search-input'
import { Spinner } from '@/components/ui/skeleton'
import { ErrorState } from '@/components/ui/states'
import { PageContainer } from '@/components/layout/page-container'
import {
  useCurriculum,
  useCurriculumMutations,
  useCurriculumSubjectMutations,
  useCurriculumSubjects,
  useSubjects,
} from '@/features/academic/hooks'
import {
  formatRomanSemester,
  KNOWLEDGE_BLOCK_LABELS,
  ROOM_REQUIREMENT_LABELS,
  type CurriculumSubject,
  type CurriculumSubjectCreateRequest,
  type CurriculumSubjectUpdateRequest,
  type KnowledgeBlock,
  type RoomRequirement,
} from '@/features/academic/types'
import { usePermission } from '@/features/auth/hooks'
import { ApiError } from '@/lib/api-error'
import { PERM } from '@/lib/permissions'

// ─── Add / Edit Subject Dialog ────────────────────────────────────────────────

type SubjectForm = {
  subjectId: string
  semesterNo: string
  stageNo: string
  sequenceNo: string
  credits: string
  knowledgeBlock: KnowledgeBlock
  theoryHours: string
  practiceHours: string
  enterpriseHours: string
  examHours: string
  sessionMinutes: string
  requiredSessions: string
  sessionsPerWeek: string
  isRequired: boolean
  notes: string
}

const EMPTY_SUBJECT_FORM: SubjectForm = {
  subjectId: '',
  semesterNo: '1',
  stageNo: '1',
  sequenceNo: '1',
  credits: '3',
  knowledgeBlock: 'SPECIALIZED',
  theoryHours: '15',
  practiceHours: '42',
  enterpriseHours: '0',
  examHours: '3',
  sessionMinutes: '90',
  requiredSessions: '29',
  sessionsPerWeek: '2',
  isRequired: true,
  notes: '',
}

function calcOnCampusSessions(
  roomRequirement: RoomRequirement | undefined,
  theoryStr: string,
  practiceStr: string,
  minutesStr: string,
): number {
  if (roomRequirement === 'OFF_CAMPUS') return 0
  const theory = Math.max(0, parseFloat(theoryStr) || 0)
  const practice = Math.max(0, parseFloat(practiceStr) || 0)
  const onCampus = theory + practice
  if (onCampus <= 0) return 0
  const mins = Math.max(45, parseInt(minutesStr, 10) || 90)
  return Math.ceil(onCampus / Math.max(1, mins / 45))
}

function SubjectFormDialog({
  open,
  onOpenChange,
  curriculumId,
  editing,
  existingSubjectIds,
  nextSequenceNo,
  defaultSemesterNo = 1,
  defaultStageNo = 1,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  curriculumId: string
  editing: CurriculumSubject | null
  existingSubjectIds: string[]
  nextSequenceNo: number
  defaultSemesterNo?: number
  defaultStageNo?: number
}) {
  const { data: subjects } = useSubjects({ includeInactive: false })
  const mutations = useCurriculumSubjectMutations(curriculumId)
  const [form, setForm] = useState<SubjectForm>(EMPTY_SUBJECT_FORM)
  const [quickSessionMode, setQuickSessionMode] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [subjectSearch, setSubjectSearch] = useState('')
  const deferredSearch = useDeferredValue(subjectSearch)

  const handleOpenChange = (val: boolean) => {
    if (val) {
      if (editing) {
        const hasGdnnData =
          editing.credits != null ||
          (editing.theoryHours ?? 0) > 0 ||
          (editing.practiceHours ?? 0) > 0 ||
          (editing.enterpriseHours ?? 0) > 0 ||
          (editing.examHours ?? 0) > 0
        setQuickSessionMode(!hasGdnnData)
        setForm({
          subjectId: editing.subjectId,
          semesterNo: String(editing.semesterNo ?? 1),
          stageNo: String(editing.stageNo ?? 1),
          sequenceNo: String(editing.sequenceNo),
          credits: editing.credits != null ? String(editing.credits) : '',
          knowledgeBlock: (editing.knowledgeBlock as KnowledgeBlock) || 'SPECIALIZED',
          theoryHours: editing.theoryHours != null ? String(editing.theoryHours) : '0',
          practiceHours: editing.practiceHours != null ? String(editing.practiceHours) : '0',
          enterpriseHours: editing.enterpriseHours != null ? String(editing.enterpriseHours) : '0',
          examHours: editing.examHours != null ? String(editing.examHours) : '0',
          sessionMinutes: String(editing.sessionMinutes || 90),
          requiredSessions: String(editing.requiredSessions),
          sessionsPerWeek: editing.sessionsPerWeek != null ? String(editing.sessionsPerWeek) : '2',
          isRequired: editing.isRequired,
          notes: editing.notes ?? '',
        })
      } else {
        setQuickSessionMode(false)
        setForm({
          ...EMPTY_SUBJECT_FORM,
          semesterNo: String(defaultSemesterNo),
          stageNo: String(defaultStageNo),
          sequenceNo: String(nextSequenceNo),
        })
      }
      setError(null)
      setSubjectSearch('')
    }
    onOpenChange(val)
  }

  const isEditing = Boolean(editing)
  const isPending = mutations.addSubject.isPending || mutations.updateSubject.isPending

  const selectedSubjectMeta = useMemo(
    () => (subjects ?? []).find((s) => s.id === (isEditing ? editing?.subjectId : form.subjectId)),
    [subjects, isEditing, editing?.subjectId, form.subjectId],
  )
  const activeRoomReq: RoomRequirement | undefined =
    selectedSubjectMeta?.roomRequirement ?? editing?.roomRequirement

  const computedTotalHours =
    (parseFloat(form.theoryHours) || 0) +
    (parseFloat(form.practiceHours) || 0) +
    (parseFloat(form.enterpriseHours) || 0) +
    (parseFloat(form.examHours) || 0)

  const suggestedSessions = calcOnCampusSessions(
    activeRoomReq,
    form.theoryHours,
    form.practiceHours,
    form.sessionMinutes,
  )

  const applySuggestedSessions = (nextForm: SubjectForm, roomReq = activeRoomReq) => {
    if (quickSessionMode) {
      setForm(nextForm)
      return
    }
    const rec = calcOnCampusSessions(
      roomReq,
      nextForm.theoryHours,
      nextForm.practiceHours,
      nextForm.sessionMinutes,
    )
    const perWeek = rec <= 0 ? 1 : Math.max(1, Math.min(5, Math.ceil(rec / 15)))
    setForm({
      ...nextForm,
      requiredSessions: String(rec),
      sessionsPerWeek: String(perWeek),
    })
  }

  const availableSubjects = (subjects ?? []).filter(
    (s) =>
      (!isEditing
        ? !existingSubjectIds.includes(s.id)
        : s.id === editing?.subjectId || !existingSubjectIds.includes(s.id)) &&
      (!deferredSearch ||
        s.name.toLowerCase().includes(deferredSearch.toLowerCase()) ||
        (s.code?.toLowerCase().includes(deferredSearch.toLowerCase()) ?? false)),
  )

  const handleSubmit = async () => {
    if (!isEditing && !form.subjectId) {
      setError('Vui lòng chọn môn học')
      return
    }
    const sequenceNo = Math.max(1, parseInt(form.sequenceNo, 10) || 1)
    const semesterNo = Math.max(1, parseInt(form.semesterNo, 10) || 1)
    const stageNo = Math.max(1, parseInt(form.stageNo, 10) || 1)
    const requiredSessions = Math.max(0, parseInt(form.requiredSessions, 10) || 0)
    const sessionMinutes = Math.max(45, parseInt(form.sessionMinutes, 10) || 90)
    const sessionsPerWeek = Math.max(1, parseInt(form.sessionsPerWeek, 10) || 2)
    const credits = !quickSessionMode && form.credits ? parseFloat(form.credits) : undefined
    const theoryHours =
      !quickSessionMode && form.theoryHours !== '' ? parseFloat(form.theoryHours) : undefined
    const practiceHours =
      !quickSessionMode && form.practiceHours !== '' ? parseFloat(form.practiceHours) : undefined
    const enterpriseHours =
      !quickSessionMode && form.enterpriseHours !== '' ? parseFloat(form.enterpriseHours) : undefined
    const examHours =
      !quickSessionMode && form.examHours !== '' ? parseFloat(form.examHours) : undefined
    const totalHours =
      !quickSessionMode && computedTotalHours > 0 ? computedTotalHours : undefined

    setError(null)
    try {
      if (isEditing && editing) {
        const input: CurriculumSubjectUpdateRequest = {
          sequenceNo,
          semesterNo,
          stageNo,
          credits,
          knowledgeBlock: form.knowledgeBlock,
          requiredSessions,
          sessionMinutes,
          sessionsPerWeek,
          totalHours,
          theoryHours,
          practiceHours,
          enterpriseHours,
          examHours,
          isRequired: form.isRequired,
          notes: form.notes.trim() || undefined,
        }
        await mutations.updateSubject.mutateAsync({ subjectId: editing.subjectId, input })
        toast.success('Đã cập nhật môn học trong chương trình')
      } else {
        const input: CurriculumSubjectCreateRequest = {
          subjectId: form.subjectId,
          sequenceNo,
          semesterNo,
          stageNo,
          credits,
          knowledgeBlock: form.knowledgeBlock,
          requiredSessions,
          sessionMinutes,
          sessionsPerWeek,
          totalHours,
          theoryHours,
          practiceHours,
          enterpriseHours,
          examHours,
          isRequired: form.isRequired,
          notes: form.notes.trim() || undefined,
        }
        await mutations.addSubject.mutateAsync(input)
        toast.success('Đã thêm môn học vào chương trình')
      }
      onOpenChange(false)
    } catch (err) {
      setError(ApiError.from(err).message || 'Đã xảy ra lỗi')
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>
            {isEditing ? 'Chỉnh sửa môn học / mô đun' : 'Thêm môn học / mô đun vào chương trình'}
          </DialogTitle>
          <DialogDescription>
            Cấu hình Học kỳ, Tín chỉ, 5 cột giờ đào tạo chuẩn GDNN và số buổi cần xếp phòng tại trường.
          </DialogDescription>
        </DialogHeader>
        <DialogBody className="max-h-[75vh] space-y-4 overflow-y-auto">
          {error && <Alert tone="danger">{error}</Alert>}

          {/* Nút gạt chế độ nhập nhanh cho Trung tâm */}
          <div className="flex items-center justify-between gap-3 rounded-xl border border-line bg-surface-muted/50 px-3.5 py-2.5">
            <div>
              <p className="text-xs font-semibold text-ink-900">
                Nhập nhanh theo số buổi (phù hợp Trung tâm / Khóa ngắn hạn)
              </p>
              <p className="text-2xs text-ink-500">
                Ẩn các ô Tín chỉ và 4 cột giờ GDNN, chỉ nhập trực tiếp số buổi và thời lượng ca học.
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={quickSessionMode}
              aria-label="Nhập nhanh theo số buổi"
              onClick={() => setQuickSessionMode((v) => !v)}
              className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full transition-colors ${
                quickSessionMode ? 'bg-jade-700' : 'bg-ink-300'
              }`}
            >
              <span
                className={`inline-block size-4 transform rounded-full bg-white shadow transition-transform ${
                  quickSessionMode ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
          </div>

          {!isEditing ? (
            <Field label="Môn học / Mô đun *">
              <SearchInput
                value={subjectSearch}
                onValueChange={setSubjectSearch}
                placeholder="Tìm kiếm theo mã hoặc tên môn học..."
                className="mb-2"
              />
              <div className="max-h-36 overflow-y-auto border border-line-200 rounded-md divide-y divide-line-100">
                {availableSubjects.length === 0 ? (
                  <div className="p-3 text-sm text-ink-500 text-center">
                    {deferredSearch ? 'Không tìm thấy môn học phù hợp' : 'Tất cả môn học đã được thêm'}
                  </div>
                ) : (
                  availableSubjects.map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      className={`w-full text-left px-3 py-2 text-sm hover:bg-ink-50 transition-colors flex items-center justify-between gap-2 ${
                        form.subjectId === s.id ? 'bg-jade-50 font-medium' : ''
                      }`}
                      onClick={() => {
                        const next = { ...form, subjectId: s.id }
                        applySuggestedSessions(next, s.roomRequirement)
                      }}
                    >
                      <div>
                        <span>{s.name}</span>
                        {s.code && <span className="ml-2 text-xs text-ink-500 font-mono">{s.code}</span>}
                      </div>
                      <span className="text-2xs text-ink-500">
                        {ROOM_REQUIREMENT_LABELS[s.roomRequirement ?? 'ANY']}
                      </span>
                    </button>
                  ))
                )}
              </div>
            </Field>
          ) : (
            <div className="rounded-lg border border-line bg-surface-muted px-3 py-2 text-sm font-medium text-ink-900">
              Môn học: <span className="text-jade-700">{editing?.subjectName}</span>
              {editing?.subjectCode && (
                <span className="ml-2 font-mono text-xs text-ink-500">{editing.subjectCode}</span>
              )}
              {activeRoomReq && (
                <span className="ml-2 text-xs font-normal text-ink-500">
                  ({ROOM_REQUIREMENT_LABELS[activeRoomReq]})
                </span>
              )}
            </div>
          )}

          {/* Học kỳ, Khối kiến thức, Tín chỉ */}
          <div className={`grid grid-cols-2 ${quickSessionMode ? 'sm:grid-cols-3' : 'sm:grid-cols-4'} gap-3`}>
            <Field label="Học kỳ / Đợt *">
              <select
                className="flex h-9 w-full rounded-md border border-line-200 bg-surface px-3 py-1 text-sm"
                value={form.semesterNo}
                onChange={(e) => setForm((f) => ({ ...f, semesterNo: e.target.value }))}
              >
                {[1, 2, 3, 4, 5, 6, 7, 8].map((sem) => (
                  <option key={sem} value={String(sem)}>
                    Học kỳ {formatRomanSemester(sem)} (HK{sem})
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Hàng song song *">
              <Input
                type="number"
                min="1"
                value={form.stageNo}
                onChange={(e) => setForm((f) => ({ ...f, stageNo: e.target.value }))}
              />
            </Field>
            {!quickSessionMode && (
              <Field label="Số tín chỉ">
                <Input
                  type="number"
                  min="0"
                  step="0.5"
                  value={form.credits}
                  onChange={(e) => setForm((f) => ({ ...f, credits: e.target.value }))}
                />
              </Field>
            )}
            <Field label="Số thứ tự">
              <Input
                type="number"
                min="1"
                value={form.sequenceNo}
                onChange={(e) => setForm((f) => ({ ...f, sequenceNo: e.target.value }))}
              />
            </Field>
          </div>

          {!quickSessionMode && (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <Field label="Khối kiến thức">
                  <select
                    className="flex h-9 w-full rounded-md border border-line-200 bg-surface px-3 py-1 text-sm"
                    value={form.knowledgeBlock}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, knowledgeBlock: e.target.value as KnowledgeBlock }))
                    }
                  >
                    {(Object.keys(KNOWLEDGE_BLOCK_LABELS) as KnowledgeBlock[]).map((k) => (
                      <option key={k} value={k}>
                        {KNOWLEDGE_BLOCK_LABELS[k]}
                      </option>
                    ))}
                  </select>
                </Field>
                <Field label="Hình thức môn">
                  <select
                    className="flex h-9 w-full rounded-md border border-line-200 bg-surface px-3 py-1 text-sm"
                    value={form.isRequired ? 'true' : 'false'}
                    onChange={(e) => setForm((f) => ({ ...f, isRequired: e.target.value === 'true' }))}
                  >
                    <option value="true">Bắt buộc</option>
                    <option value="false">Tự chọn</option>
                  </select>
                </Field>
              </div>

              {/* Cơ cấu 5 cột giờ GDNN */}
              <div className="rounded-xl border border-line bg-surface-muted/40 p-3 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-ink-800">
                    Thời gian đào tạo chuẩn GDNN (Tổng tự động: {computedTotalHours} giờ)
                  </span>
                  {form.credits && parseFloat(form.credits) > 0 && (
                    <span className="text-2xs text-ink-500">
                      Quy chế thi:{' '}
                      <strong>
                        {parseFloat(form.credits) <= 2
                          ? 'Giảng viên tự tổ chức (<= 2 TC)'
                          : 'Khoa tổ chức thi (> 2 TC)'}
                      </strong>
                    </span>
                  )}
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <Field label="Lý thuyết (giờ)">
                    <Input
                      type="number"
                      min="0"
                      step="0.5"
                      value={form.theoryHours}
                      onChange={(e) =>
                        applySuggestedSessions({ ...form, theoryHours: e.target.value })
                      }
                    />
                  </Field>
                  <Field label="TH tại trường (giờ)">
                    <Input
                      type="number"
                      min="0"
                      step="0.5"
                      value={form.practiceHours}
                      onChange={(e) =>
                        applySuggestedSessions({ ...form, practiceHours: e.target.value })
                      }
                    />
                  </Field>
                  <Field label="TT doanh nghiệp (giờ)">
                    <Input
                      type="number"
                      min="0"
                      step="0.5"
                      value={form.enterpriseHours}
                      onChange={(e) => setForm((f) => ({ ...f, enterpriseHours: e.target.value }))}
                    />
                  </Field>
                  <Field label="Thi / Kiểm tra (giờ)">
                    <Input
                      type="number"
                      min="0"
                      step="0.5"
                      value={form.examHours}
                      onChange={(e) => setForm((f) => ({ ...f, examHours: e.target.value }))}
                    />
                  </Field>
                </div>
              </div>
            </>
          )}

          {/* Quy đổi sang buổi xếp lịch */}
          <div className="rounded-xl border border-jade-200 bg-jade-50/40 p-3 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold text-jade-900">
                Thông số dùng cho Xếp lịch tự động tại trường
              </span>
              {!quickSessionMode && (
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  className="h-6 px-2 text-2xs text-jade-800"
                  onClick={() => applySuggestedSessions(form)}
                >
                  <Calculator className="mr-1 size-3" />
                  Tính lại theo giờ tại trường ({suggestedSessions} buổi)
                </Button>
              )}
            </div>
            <div className="grid grid-cols-3 gap-3">
              <Field label="Thời lượng ca (phút) *">
                <select
                  className="flex h-9 w-full rounded-md border border-line-200 bg-surface px-3 py-1 text-sm"
                  value={form.sessionMinutes}
                  onChange={(e) =>
                    applySuggestedSessions({ ...form, sessionMinutes: e.target.value })
                  }
                >
                  <option value="90">90 phút (2 tiết)</option>
                  <option value="135">135 phút (3 tiết)</option>
                  <option value="180">180 phút (4 tiết)</option>
                  <option value="45">45 phút (1 tiết)</option>
                </select>
              </Field>
              <Field label="Số buổi tại trường *">
                <Input
                  type="number"
                  min="0"
                  aria-label="Số buổi tại trường"
                  value={form.requiredSessions}
                  onChange={(e) => setForm((f) => ({ ...f, requiredSessions: e.target.value }))}
                />
              </Field>
              <Field label="Số buổi / tuần">
                <Input
                  type="number"
                  min="1"
                  max="7"
                  value={form.sessionsPerWeek}
                  onChange={(e) => setForm((f) => ({ ...f, sessionsPerWeek: e.target.value }))}
                />
              </Field>
            </div>
          </div>

          <Field label="Ghi chú">
            <Textarea
              placeholder="Ghi chú về môn học / điều kiện thực tập..."
              value={form.notes}
              onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
              rows={2}
              maxLength={500}
            />
          </Field>
        </DialogBody>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={isPending}>
            Huỷ
          </Button>
          <Button
            onClick={handleSubmit}
            isLoading={isPending}
            disabled={!isEditing && !form.subjectId}
          >
            {isEditing ? 'Cập nhật' : 'Thêm môn học'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

// ─── Main Page ────────────────────────────────────────────────────────────────

export function CurriculumDetailPage() {
  const { id } = useParams<{ id: string }>()
  const { can } = usePermission()
  const canManage = can(PERM.curriculumManage)

  const { data: curriculum, isLoading: loadingCurriculum, isError, error } = useCurriculum(id)
  const {
    data: curriculumSubjects,
    isLoading: loadingSubjects,
    isError: subjectsError,
    error: subjectsLoadError,
    refetch: refetchSubjects,
  } = useCurriculumSubjects(id)
  const mutations = useCurriculumMutations()
  const subjectMutations = useCurriculumSubjectMutations(id ?? '')

  const [selectedSemesterTab, setSelectedSemesterTab] = useState<'all' | number>('all')
  const [subjectDialogOpen, setSubjectDialogOpen] = useState(false)
  const [defaultSemesterNo, setDefaultSemesterNo] = useState(1)
  const [defaultStageNo, setDefaultStageNo] = useState(1)
  const [editingSubject, setEditingSubject] = useState<CurriculumSubject | null>(null)
  const [deletingSubject, setDeletingSubject] = useState<CurriculumSubject | null>(null)

  const subjects = useMemo(() => curriculumSubjects ?? [], [curriculumSubjects])

  const totals = useMemo(() => {
    let credits = 0
    let totalHours = 0
    let theory = 0
    let practice = 0
    let enterprise = 0
    let exam = 0
    let onCampusSessions = 0
    const semesters = new Set<number>()
    for (const s of subjects) {
      semesters.add(s.semesterNo && s.semesterNo > 0 ? s.semesterNo : 1)
      credits += s.credits ?? 0
      const th = s.theoryHours ?? 0
      const pr = s.practiceHours ?? 0
      const en = s.enterpriseHours ?? 0
      const ex = s.examHours ?? 0
      theory += th
      practice += pr
      enterprise += en
      exam += ex
      totalHours += s.totalHours != null && s.totalHours > 0 ? s.totalHours : th + pr + en + ex
      onCampusSessions += s.requiredSessions ?? 0
    }
    const semesterList = Array.from(semesters).sort((a, b) => a - b)
    return {
      credits: credits || curriculum?.totalCredits || 0,
      totalHours: totalHours || curriculum?.totalHours || 0,
      theory,
      practice,
      enterprise,
      exam,
      onCampusSessions,
      semesterList: semesterList.length > 0 ? semesterList : [1],
    }
  }, [subjects, curriculum?.totalCredits, curriculum?.totalHours])

  if (!id) return null

  const isPageLoading = loadingCurriculum || loadingSubjects

  if (isPageLoading) {
    return (
      <PageContainer>
        <div className="flex items-center justify-center h-64">
          <Spinner className="size-8" />
        </div>
      </PageContainer>
    )
  }

  if (isError || !curriculum) {
    return (
      <PageContainer>
        <ErrorState
          title="Không thể tải thông tin chương trình đào tạo"
          description={ApiError.from(error).message}
        />
      </PageContainer>
    )
  }

  if (subjectsError) {
    return (
      <PageContainer>
        <ErrorState
          title="Không tải được môn học của chương trình"
          description={ApiError.from(subjectsLoadError).message}
          onRetry={() => void refetchSubjects()}
        />
      </PageContainer>
    )
  }

  const existingSubjectIds = subjects.map((s) => s.subjectId)
  const nextSequenceNo =
    subjects.length > 0 ? Math.max(...subjects.map((s) => s.sequenceNo)) + 1 : 1

  const handleToggleActive = async () => {
    try {
      await mutations.setActive.mutateAsync({ id, active: !curriculum.isActive })
      toast.success(
        curriculum.isActive ? 'Đã ngừng kích hoạt chương trình' : 'Đã kích hoạt chương trình',
      )
    } catch (err) {
      toast.error(ApiError.from(err).message || 'Không thể thay đổi trạng thái')
    }
  }

  const handleRemoveSubject = async () => {
    if (!deletingSubject) return
    try {
      await subjectMutations.removeSubject.mutateAsync(deletingSubject.subjectId)
      toast.success('Đã xoá môn học khỏi chương trình')
      setDeletingSubject(null)
    } catch (err) {
      toast.error(ApiError.from(err).message || 'Không thể xoá môn học')
    }
  }

  const visibleSemesters =
    selectedSemesterTab === 'all'
      ? totals.semesterList
      : totals.semesterList.filter((s) => s === selectedSemesterTab)

  const moveSubjectStage = async (cs: CurriculumSubject, targetStage: number) => {
    if (targetStage < 1) return
    try {
      await subjectMutations.updateSubject.mutateAsync({
        subjectId: cs.subjectId,
        input: {
          sequenceNo: cs.sequenceNo,
          semesterNo: cs.semesterNo ?? 1,
          stageNo: targetStage,
          credits: cs.credits,
          knowledgeBlock: cs.knowledgeBlock,
          requiredSessions: cs.requiredSessions,
          sessionMinutes: cs.sessionMinutes,
          sessionsPerWeek: cs.sessionsPerWeek,
          totalHours: cs.totalHours,
          theoryHours: cs.theoryHours,
          practiceHours: cs.practiceHours,
          enterpriseHours: cs.enterpriseHours,
          examHours: cs.examHours,
          isRequired: cs.isRequired,
          notes: cs.notes,
          prerequisiteSubjectIds: cs.prerequisiteSubjectIds,
        },
      })
      toast.success(`Đã chuyển môn sang Hàng ${targetStage}`)
    } catch (err) {
      toast.error(ApiError.from(err).message || 'Không thể chuyển hàng học')
    }
  }

  const nextSemesterNumber = Math.max(...totals.semesterList) + 1

  return (
    <PageContainer>
      {/* Breadcrumb */}
      <div className="flex items-center gap-2 text-sm text-ink-500 mb-6">
        <Link to="/dao-tao/chuong-trinh-dao-tao" className="hover:text-ink-900 transition-colors">
          Chương trình đào tạo
        </Link>
        <span>/</span>
        <span className="text-ink-900">{curriculum.name}</span>
      </div>

      {/* Header */}
      <PageHeader
        eyebrow={
          <span className="inline-flex flex-wrap items-center gap-2">
            <span className="font-mono text-xs bg-ink-100 px-2 py-0.5 rounded text-ink-600">
              {curriculum.code}
            </span>
            {curriculum.majorCode && (
              <span className="font-mono text-xs bg-jade-50 px-2 py-0.5 rounded text-jade-800">
                Mã nghề: {curriculum.majorCode}
              </span>
            )}
            <Badge tone={curriculum.isActive ? 'success' : 'neutral'}>
              {curriculum.isActive ? 'Đang hoạt động' : 'Ngừng hoạt động'}
            </Badge>
          </span>
        }
        title={curriculum.name}
        description={curriculum.description ?? undefined}
        actions={
          canManage && (
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" onClick={handleToggleActive}>
                {curriculum.isActive ? (
                  <>
                    <ToggleRight className="size-4 mr-2" /> Ngừng hoạt động
                  </>
                ) : (
                  <>
                    <ToggleLeft className="size-4 mr-2" /> Kích hoạt
                  </>
                )}
              </Button>
              <Button
                onClick={() => {
                  setEditingSubject(null)
                  setDefaultSemesterNo(
                    selectedSemesterTab === 'all' ? 1 : selectedSemesterTab,
                  )
                  setDefaultStageNo(1)
                  setSubjectDialogOpen(true)
                }}
              >
                <Plus className="size-4 mr-2" />
                Thêm môn học
              </Button>
            </div>
          )
        }
      />

      {/* GDNN Overview Summary Strip */}
      <div className="mb-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-line bg-surface p-3.5 text-xs space-y-1">
          <div className="text-ink-500">Khoa &amp; Trình độ</div>
          <div className="text-sm font-semibold text-ink-900">
            {curriculum.facultyDepartmentName || 'Chưa gán Khoa'}
          </div>
          <div className="text-ink-600">
            {curriculum.gradeLevel || 'Chưa đặt trình độ'}
            {curriculum.durationText ? ` · ${curriculum.durationText}` : ''}
          </div>
        </div>

        <div className="rounded-xl border border-line bg-surface p-3.5 text-xs space-y-1">
          <div className="text-ink-500">Quy mô chương trình</div>
          <div className="text-sm font-semibold text-ink-900">
            {totals.semesterList.length} Học kỳ · {subjects.length} Môn / Mô đun
          </div>
          <div className="text-ink-600">
            Tổng khối lượng: <strong>{totals.credits}</strong> tín chỉ
          </div>
        </div>

        <div className="rounded-xl border border-line bg-surface p-3.5 text-xs space-y-1">
          <div className="text-ink-500">Cơ cấu giờ toàn khóa ({totals.totalHours} giờ)</div>
          <div className="text-ink-800">
            LT: <strong>{totals.theory}h</strong> · TH trường: <strong>{totals.practice}h</strong>
          </div>
          <div className="text-ink-600">
            TT doanh nghiệp: <strong>{totals.enterprise}h</strong> · Thi: <strong>{totals.exam}h</strong>
          </div>
        </div>

        <div className="rounded-xl border border-line bg-surface p-3.5 text-xs space-y-1">
          <div className="text-ink-500">Quỹ buổi xếp lịch tại trường</div>
          <div className="text-sm font-semibold text-jade-800">
            {totals.onCampusSessions} buổi học tại phòng
          </div>
          <div className="text-ink-600">
            {curriculum.admissionTarget
              ? `Tuyển sinh: ${curriculum.admissionTarget}`
              : `Phiên bản v${curriculum.version}`}
          </div>
        </div>
      </div>

      {/* Semester filter tabs */}
      {subjects.length > 0 && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setSelectedSemesterTab('all')}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                selectedSemesterTab === 'all'
                  ? 'bg-jade-700 text-white'
                  : 'border border-line bg-surface text-ink-700 hover:border-jade-400'
              }`}
            >
              Tất cả ({subjects.length} môn)
            </button>
            {totals.semesterList.map((sem) => {
              const count = subjects.filter((s) => (s.semesterNo ?? 1) === sem).length
              return (
                <button
                  key={sem}
                  type="button"
                  onClick={() => setSelectedSemesterTab(sem)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                    selectedSemesterTab === sem
                      ? 'bg-jade-700 text-white'
                      : 'border border-line bg-surface text-ink-700 hover:border-jade-400'
                  }`}
                >
                  Học kỳ {formatRomanSemester(sem)} ({count})
                </button>
              )
            })}
          </div>
          {canManage && (
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                setEditingSubject(null)
                setDefaultSemesterNo(nextSemesterNumber)
                setDefaultStageNo(1)
                setSubjectDialogOpen(true)
              }}
            >
              <Plus className="size-3.5 mr-1" />
              Thêm Học kỳ {formatRomanSemester(nextSemesterNumber)}
            </Button>
          )}
        </div>
      )}

      {/* Semesters & Subject learning stages */}
      {subjects.length === 0 ? (
        <div className="rounded-xl border border-dashed p-10 text-center">
          <BookOpen className="mx-auto size-10 text-ink-400 mb-3" />
          <h3 className="text-base font-semibold text-ink-900">Chưa có môn học nào</h3>
          <p className="text-sm text-ink-500 mt-1 max-w-sm mx-auto">
            Thêm môn học vào từng học kỳ để bắt đầu xây dựng lộ trình đào tạo.
          </p>
          {canManage && (
            <Button
              className="mt-4"
              onClick={() => {
                setEditingSubject(null)
                setDefaultSemesterNo(1)
                setDefaultStageNo(1)
                setSubjectDialogOpen(true)
              }}
            >
              <Plus className="size-4 mr-2" />
              Thêm môn học
            </Button>
          )}
        </div>
      ) : (
        <div className="space-y-6">
          {visibleSemesters.map((semesterNo) => {
            const semSubjects = subjects.filter((s) => (s.semesterNo ?? 1) === semesterNo)
            const semCredits = semSubjects.reduce((acc, s) => acc + (s.credits ?? 0), 0)
            const semHours = semSubjects.reduce(
              (acc, s) =>
                acc +
                (s.totalHours != null && s.totalHours > 0
                  ? s.totalHours
                  : (s.theoryHours ?? 0) +
                    (s.practiceHours ?? 0) +
                    (s.enterpriseHours ?? 0) +
                    (s.examHours ?? 0)),
              0,
            )
            const semSessions = semSubjects.reduce((acc, s) => acc + s.requiredSessions, 0)

            const stageMap = new Map<number, CurriculumSubject[]>()
            for (const cs of semSubjects) {
              const st = cs.stageNo && cs.stageNo > 0 ? cs.stageNo : 1
              const list = stageMap.get(st) ?? []
              list.push(cs)
              stageMap.set(st, list)
            }
            const stageGroups = Array.from(stageMap.entries()).sort((a, b) => a[0] - b[0])
            const nextStageInSem =
              stageGroups.length > 0 ? Math.max(...stageGroups.map(([st]) => st)) + 1 : 1

            return (
              <div
                key={semesterNo}
                className="rounded-2xl border border-line-200 bg-surface p-4 space-y-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line-100 pb-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-base font-bold text-ink-900">
                        Học kỳ {formatRomanSemester(semesterNo)} (HK{semesterNo})
                      </h2>
                      <Badge tone="brand" size="sm">
                        {semSubjects.length} môn / mô đun
                      </Badge>
                      {semCredits > 0 && (
                        <Badge tone="info" size="sm">
                          {semCredits} tín chỉ
                        </Badge>
                      )}
                      {semHours > 0 && (
                        <Badge tone="neutral" size="sm">
                          {semHours} giờ
                        </Badge>
                      )}
                      <Badge tone="success" size="sm">
                        {semSessions} buổi xếp phòng
                      </Badge>
                    </div>
                  </div>
                  {canManage && (
                    <div className="flex items-center gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          setEditingSubject(null)
                          setDefaultSemesterNo(semesterNo)
                          setDefaultStageNo(nextStageInSem)
                          setSubjectDialogOpen(true)
                        }}
                      >
                        <Plus className="size-3.5 mr-1" />
                        Thêm Hàng {nextStageInSem}
                      </Button>
                      <Button
                        size="sm"
                        onClick={() => {
                          setEditingSubject(null)
                          setDefaultSemesterNo(semesterNo)
                          setDefaultStageNo(1)
                          setSubjectDialogOpen(true)
                        }}
                      >
                        <Plus className="size-3.5 mr-1" />
                        Thêm môn vào HK {formatRomanSemester(semesterNo)}
                      </Button>
                    </div>
                  )}
                </div>

                <div className="space-y-3">
                  {stageGroups.map(([stage, stageSubjects]) => {
                    const totalSessions = stageSubjects.reduce(
                      (acc, item) => acc + item.requiredSessions,
                      0,
                    )
                    return (
                      <div
                        key={stage}
                        className="rounded-xl border border-line-100 bg-surface-muted/40 p-3.5"
                      >
                        <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-2">
                            <Badge tone="neutral" size="sm">
                              Hàng {stage} (học song song)
                            </Badge>
                            <span className="text-xs text-ink-600">
                              {stageSubjects.length} môn · {totalSessions} buổi tại trường
                            </span>
                          </div>
                        </div>

                        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                          {stageSubjects
                            .slice()
                            .sort((a, b) => a.sequenceNo - b.sequenceNo)
                            .map((cs) => {
                              const offCampus =
                                cs.roomRequirement === 'OFF_CAMPUS' || cs.requiredSessions === 0
                              const blockLabel =
                                KNOWLEDGE_BLOCK_LABELS[cs.knowledgeBlock as KnowledgeBlock] ?? null
                              return (
                                <div
                                  key={cs.subjectId}
                                  className="flex flex-col justify-between gap-2 rounded-lg border border-line bg-surface p-3"
                                >
                                  <div className="space-y-1.5">
                                    <div className="flex items-start justify-between gap-2">
                                      <div>
                                        <p className="text-sm font-semibold text-ink-900">
                                          {cs.subjectName}
                                        </p>
                                        <div className="flex flex-wrap items-center gap-1.5 mt-0.5">
                                          {cs.subjectCode && (
                                            <span className="font-mono text-2xs text-ink-500">
                                              {cs.subjectCode}
                                            </span>
                                          )}
                                          {blockLabel && (
                                            <span className="text-2xs text-jade-700">
                                              · {blockLabel}
                                            </span>
                                          )}
                                        </div>
                                      </div>
                                      <Badge tone={cs.isRequired ? 'info' : 'neutral'} size="sm">
                                        {cs.credits != null ? `${cs.credits} TC` : cs.isRequired ? 'Bắt buộc' : 'Tự chọn'}
                                      </Badge>
                                    </div>

                                    {(cs.totalHours ||
                                      cs.theoryHours ||
                                      cs.practiceHours ||
                                      cs.enterpriseHours) && (
                                      <p className="text-2xs text-ink-600">
                                        Giờ: <strong>{cs.totalHours ?? (cs.theoryHours ?? 0) + (cs.practiceHours ?? 0) + (cs.enterpriseHours ?? 0) + (cs.examHours ?? 0)}h</strong>{' '}
                                        ({cs.theoryHours ?? 0} LT · {cs.practiceHours ?? 0} TH trường
                                        {cs.enterpriseHours ? ` · ${cs.enterpriseHours} TT DN` : ''}
                                        {cs.examHours ? ` · ${cs.examHours} Thi` : ''})
                                      </p>
                                    )}

                                    <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                                      {offCampus ? (
                                        <Badge tone="warning" size="sm">
                                          Ngoài trường / Miễn xếp phòng
                                        </Badge>
                                      ) : (
                                        <Badge tone="success" size="sm">
                                          {cs.requiredSessions} buổi × {cs.sessionMinutes}p (
                                          {ROOM_REQUIREMENT_LABELS[cs.roomRequirement ?? 'ANY']})
                                        </Badge>
                                      )}
                                      {cs.examOrganizer && (
                                        <Badge tone="neutral" size="sm">
                                          {cs.examOrganizer === 'TEACHER'
                                            ? 'Thi: GV tổ chức'
                                            : 'Thi: Khoa tổ chức'}
                                        </Badge>
                                      )}
                                    </div>
                                  </div>

                                  {canManage && (
                                    <div className="flex flex-wrap items-center justify-between gap-1 border-t border-line-100 pt-2">
                                      <div className="flex items-center gap-1">
                                        <Button
                                          size="sm"
                                          variant="ghost"
                                          disabled={stage <= 1}
                                          onClick={() => void moveSubjectStage(cs, stage - 1)}
                                          title="Chuyển lên hàng trước"
                                        >
                                          ↑ Hàng {Math.max(1, stage - 1)}
                                        </Button>
                                        <Button
                                          size="sm"
                                          variant="ghost"
                                          onClick={() => void moveSubjectStage(cs, stage + 1)}
                                          title="Chuyển xuống hàng sau"
                                        >
                                          ↓ Hàng {stage + 1}
                                        </Button>
                                      </div>
                                      <div className="flex items-center gap-1">
                                        <Button
                                          variant="ghost"
                                          size="sm"
                                          onClick={() => {
                                            setEditingSubject(cs)
                                            setSubjectDialogOpen(true)
                                          }}
                                        >
                                          <Pencil className="size-3.5" />
                                        </Button>
                                        <Button
                                          variant="ghost"
                                          size="sm"
                                          className="text-danger-500"
                                          onClick={() => setDeletingSubject(cs)}
                                        >
                                          <Trash2 className="size-3.5" />
                                        </Button>
                                      </div>
                                    </div>
                                  )}
                                </div>
                              )
                            })}
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* Dialogs */}
      <SubjectFormDialog
        open={subjectDialogOpen}
        onOpenChange={setSubjectDialogOpen}
        curriculumId={id}
        editing={editingSubject}
        existingSubjectIds={existingSubjectIds}
        nextSequenceNo={nextSequenceNo}
        defaultSemesterNo={defaultSemesterNo}
        defaultStageNo={defaultStageNo}
      />

      <ConfirmDialog
        open={Boolean(deletingSubject)}
        onOpenChange={(v) => !v && setDeletingSubject(null)}
        title="Xoá môn học khỏi chương trình?"
        description={`Môn học "${deletingSubject?.subjectName}" sẽ bị xoá khỏi chương trình đào tạo này.`}
        confirmLabel="Xoá"
        tone="danger"
        onConfirm={handleRemoveSubject}
        isLoading={subjectMutations.removeSubject.isPending}
      />
    </PageContainer>
  )
}

import {
  BookOpen,
  Pencil,
  Plus,
  Trash2,
  ToggleLeft,
  ToggleRight,
} from 'lucide-react'
import { useDeferredValue, useState } from 'react'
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
import type {
  CurriculumSubject,
  CurriculumSubjectCreateRequest,
  CurriculumSubjectUpdateRequest,
} from '@/features/academic/types'
import { usePermission } from '@/features/auth/hooks'
import { ApiError } from '@/lib/api-error'
import { PERM } from '@/lib/permissions'

// ─── Add Subject Dialog ───────────────────────────────────────────────────────

type SubjectForm = {
  subjectId: string
  sequenceNo: string
  stageNo: string
  requiredSessions: string
  sessionMinutes: string
  theoryHours: string
  practiceHours: string
  isRequired: boolean
  notes: string
}

const EMPTY_SUBJECT_FORM: SubjectForm = {
  subjectId: '',
  sequenceNo: '1',
  stageNo: '1',
  requiredSessions: '30',
  sessionMinutes: '45',
  theoryHours: '',
  practiceHours: '',
  isRequired: true,
  notes: '',
}

function SubjectFormDialog({
  open,
  onOpenChange,
  curriculumId,
  editing,
  existingSubjectIds,
  nextSequenceNo,
  defaultStageNo = 1,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  curriculumId: string
  editing: CurriculumSubject | null
  existingSubjectIds: string[]
  nextSequenceNo: number
  defaultStageNo?: number
}) {
  const { data: subjects } = useSubjects({ includeInactive: false })
  const mutations = useCurriculumSubjectMutations(curriculumId)
  const [form, setForm] = useState<SubjectForm>(EMPTY_SUBJECT_FORM)
  const [error, setError] = useState<string | null>(null)
  const [subjectSearch, setSubjectSearch] = useState('')
  const deferredSearch = useDeferredValue(subjectSearch)

  const handleOpenChange = (val: boolean) => {
    if (val) {
      if (editing) {
        setForm({
          subjectId: editing.subjectId,
          sequenceNo: String(editing.sequenceNo),
          stageNo: String(editing.stageNo ?? Math.max(1, editing.sequenceNo)),
          requiredSessions: String(editing.requiredSessions),
          sessionMinutes: String(editing.sessionMinutes),
          theoryHours: editing.theoryHours != null ? String(editing.theoryHours) : '',
          practiceHours: editing.practiceHours != null ? String(editing.practiceHours) : '',
          isRequired: editing.isRequired,
          notes: editing.notes ?? '',
        })
      } else {
        setForm({
          ...EMPTY_SUBJECT_FORM,
          sequenceNo: String(nextSequenceNo),
          stageNo: String(defaultStageNo),
        })
      }
      setError(null)
      setSubjectSearch('')
    }
    onOpenChange(val)
  }

  const isEditing = Boolean(editing)
  const isPending = mutations.addSubject.isPending || mutations.updateSubject.isPending

  const availableSubjects = (subjects ?? []).filter(
    (s) =>
      (!isEditing ? !existingSubjectIds.includes(s.id) : s.id === editing?.subjectId || !existingSubjectIds.includes(s.id)) &&
      (!deferredSearch ||
        s.name.toLowerCase().includes(deferredSearch.toLowerCase()) ||
        (s.code?.toLowerCase().includes(deferredSearch.toLowerCase()) ?? false)),
  )

  const handleSubmit = async () => {
    if (!form.subjectId) {
      setError('Vui lòng chọn môn học')
      return
    }
    const sequenceNo = parseInt(form.sequenceNo) || 1
    const stageNo = Math.max(1, parseInt(form.stageNo) || 1)
    const requiredSessions = parseInt(form.requiredSessions) || 1
    const sessionMinutes = parseInt(form.sessionMinutes) || 45

    setError(null)
    try {
      if (isEditing && editing) {
        const input: CurriculumSubjectUpdateRequest = {
          sequenceNo,
          stageNo,
          requiredSessions,
          sessionMinutes,
          theoryHours: form.theoryHours ? parseFloat(form.theoryHours) : undefined,
          practiceHours: form.practiceHours ? parseFloat(form.practiceHours) : undefined,
          isRequired: form.isRequired,
          notes: form.notes.trim() || undefined,
        }
        await mutations.updateSubject.mutateAsync({ subjectId: editing.subjectId, input })
        toast.success('Đã cập nhật môn học')
      } else {
        const input: CurriculumSubjectCreateRequest = {
          subjectId: form.subjectId,
          sequenceNo,
          stageNo,
          requiredSessions,
          sessionMinutes,
          theoryHours: form.theoryHours ? parseFloat(form.theoryHours) : undefined,
          practiceHours: form.practiceHours ? parseFloat(form.practiceHours) : undefined,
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
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>{isEditing ? 'Chỉnh sửa môn học' : 'Thêm môn học vào chương trình'}</DialogTitle>
          <DialogDescription>
            Cấu hình số buổi học và thời lượng mỗi buổi.
          </DialogDescription>
        </DialogHeader>
        <DialogBody className="space-y-4">
          {error && <Alert tone="danger">{error}</Alert>}

          {/* Subject picker */}
          {!isEditing && (
            <Field label="Môn học *">
              <SearchInput
                value={subjectSearch}
                onValueChange={setSubjectSearch}
                placeholder="Tìm kiếm môn học..."
                className="mb-2"
              />
              <div className="max-h-40 overflow-y-auto border border-line-200 rounded-md divide-y divide-line-100">
                {availableSubjects.length === 0 ? (
                  <div className="p-3 text-sm text-ink-500 text-center">
                    {deferredSearch ? 'Không tìm thấy môn học phù hợp' : 'Tất cả môn học đã được thêm'}
                  </div>
                ) : (
                  availableSubjects.map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      className={`w-full text-left px-3 py-2 text-sm hover:bg-ink-50 transition-colors ${
                        form.subjectId === s.id ? 'bg-jade-50 font-medium' : ''
                      }`}
                      onClick={() => setForm((f) => ({ ...f, subjectId: s.id }))}
                    >
                      <span>{s.name}</span>
                      {s.code && (
                        <span className="ml-2 text-xs text-ink-500 font-mono">{s.code}</span>
                      )}
                    </button>
                  ))
                )}
              </div>
            </Field>
          )}

          {isEditing && (
            <div className="text-sm font-medium text-ink-900">
              Môn học: <span className="text-jade-700">{editing?.subjectName}</span>
              {editing?.subjectCode && (
                <span className="ml-2 font-mono text-xs text-ink-500">{editing.subjectCode}</span>
              )}
            </div>
          )}

          {/* Session config */}
          <div className="grid grid-cols-2 gap-3">
            <Field label="Hàng học (Giai đoạn) *">
              <Input
                type="number"
                min="1"
                value={form.stageNo}
                onChange={(e) => setForm((f) => ({ ...f, stageNo: e.target.value }))}
              />
            </Field>
            <Field label="Số thứ tự">
              <Input
                type="number"
                min="1"
                value={form.sequenceNo}
                onChange={(e) => setForm((f) => ({ ...f, sequenceNo: e.target.value }))}
              />
            </Field>
            <Field label="Số buổi học *">
              <Input
                type="number"
                min="1"
                value={form.requiredSessions}
                onChange={(e) => setForm((f) => ({ ...f, requiredSessions: e.target.value }))}
              />
            </Field>
            <Field label="Thời lượng (phút) *">
              <Input
                type="number"
                min="1"
                value={form.sessionMinutes}
                onChange={(e) => setForm((f) => ({ ...f, sessionMinutes: e.target.value }))}
              />
            </Field>
            <Field label="Bắt buộc">
              <select
                className="flex h-9 w-full rounded-md border border-line-200 bg-surface px-3 py-1 text-sm shadow-sm transition-colors"
                value={form.isRequired ? 'true' : 'false'}
                onChange={(e) => setForm((f) => ({ ...f, isRequired: e.target.value === 'true' }))}
              >
                <option value="true">Bắt buộc</option>
                <option value="false">Tự chọn</option>
              </select>
            </Field>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <Field label="Giờ lý thuyết">
              <Input
                type="number"
                min="0"
                step="0.5"
                placeholder="Không bắt buộc"
                value={form.theoryHours}
                onChange={(e) => setForm((f) => ({ ...f, theoryHours: e.target.value }))}
              />
            </Field>
            <Field label="Giờ thực hành">
              <Input
                type="number"
                min="0"
                step="0.5"
                placeholder="Không bắt buộc"
                value={form.practiceHours}
                onChange={(e) => setForm((f) => ({ ...f, practiceHours: e.target.value }))}
              />
            </Field>
          </div>

          <Field label="Ghi chú">
            <Textarea
              placeholder="Ghi chú về môn học trong chương trình..."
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
          <Button onClick={handleSubmit} isLoading={isPending} disabled={!isEditing && !form.subjectId}>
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

  const [subjectDialogOpen, setSubjectDialogOpen] = useState(false)
  const [defaultStageNo, setDefaultStageNo] = useState(1)
  const [editingSubject, setEditingSubject] = useState<CurriculumSubject | null>(null)
  const [deletingSubject, setDeletingSubject] = useState<CurriculumSubject | null>(null)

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

  const subjects = curriculumSubjects ?? []
  const existingSubjectIds = subjects.map((s) => s.subjectId)
  const nextSequenceNo = subjects.length > 0 ? Math.max(...subjects.map((s) => s.sequenceNo)) + 1 : 1

  const handleToggleActive = async () => {
    try {
      await mutations.setActive.mutateAsync({ id, active: !curriculum.isActive })
      toast.success(curriculum.isActive ? 'Đã ngừng kích hoạt chương trình' : 'Đã kích hoạt chương trình')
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

  const stageGroups = (() => {
    const map = new Map<number, CurriculumSubject[]>()
    for (const cs of subjects) {
      const st = cs.stageNo && cs.stageNo > 0 ? cs.stageNo : Math.max(1, cs.sequenceNo)
      const list = map.get(st) ?? []
      list.push(cs)
      map.set(st, list)
    }
    return Array.from(map.entries()).sort((a, b) => a[0] - b[0])
  })()
  const nextStageNo = stageGroups.length > 0 ? Math.max(...stageGroups.map(([s]) => s)) + 1 : 1

  const moveSubjectStage = async (cs: CurriculumSubject, targetStage: number) => {
    if (targetStage < 1) return
    try {
      await subjectMutations.updateSubject.mutateAsync({
        subjectId: cs.subjectId,
        input: {
          sequenceNo: cs.sequenceNo,
          stageNo: targetStage,
          requiredSessions: cs.requiredSessions,
          sessionMinutes: cs.sessionMinutes,
          sessionsPerWeek: cs.sessionsPerWeek,
          theoryHours: cs.theoryHours,
          practiceHours: cs.practiceHours,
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
          <span className="inline-flex items-center gap-2">
            <span className="font-mono text-xs bg-ink-100 px-2 py-0.5 rounded text-ink-600">{curriculum.code}</span>
            <Badge tone={curriculum.isActive ? 'success' : 'neutral'}>
              {curriculum.isActive ? 'Đang hoạt động' : 'Ngừng hoạt động'}
            </Badge>
          </span>
        }
        title={curriculum.name}
        description={curriculum.description ?? undefined}
        actions={
          canManage && (
            <div className="flex gap-2">
              <Button variant="outline" onClick={handleToggleActive}>
                {curriculum.isActive ? (
                  <><ToggleRight className="size-4 mr-2" /> Ngừng hoạt động</>
                ) : (
                  <><ToggleLeft className="size-4 mr-2" /> Kích hoạt</>
                )}
              </Button>
              <Button
                onClick={() => {
                  setEditingSubject(null)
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

      {/* Meta info */}
      {(curriculum.gradeLevel || curriculum.majorCode) && (
        <div className="flex gap-4 text-sm text-ink-500 mb-6">
          {curriculum.gradeLevel && (
            <span>
              Cấp độ: <span className="text-ink-900">{curriculum.gradeLevel}</span>
            </span>
          )}
          {curriculum.majorCode && (
            <span>
              Chuyên ngành: <span className="text-ink-900">{curriculum.majorCode}</span>
            </span>
          )}
          <span>
            Phiên bản: <span className="text-ink-900">v{curriculum.version}</span>
          </span>
        </div>
      )}

      {/* Subject learning stages */}
      <div className="mt-6">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <div>
            <h2 className="text-base font-semibold text-ink-900">
              Lộ trình học theo hàng song song ({subjects.length} môn · {stageGroups.length} hàng)
            </h2>
            <p className="text-xs text-ink-500">
              Các môn cùng một hàng được học song song; hoàn thành tất cả môn của hàng trước mới chuyển sang hàng tiếp theo.
            </p>
          </div>
          {canManage && subjects.length > 0 && (
            <Button
              size="sm"
              onClick={() => {
                setEditingSubject(null)
                setDefaultStageNo(nextStageNo)
                setSubjectDialogOpen(true)
              }}
            >
              <Plus className="size-4 mr-1" />
              Thêm hàng mới (Hàng {nextStageNo})
            </Button>
          )}
        </div>

        {subjects.length === 0 ? (
          <div className="rounded-xl border border-dashed p-10 text-center">
            <BookOpen className="mx-auto size-10 text-ink-400 mb-3" />
            <h3 className="text-base font-semibold text-ink-900">Chưa có môn học nào</h3>
            <p className="text-sm text-ink-500 mt-1 max-w-sm mx-auto">
              Thêm môn học vào chương trình để bắt đầu.
            </p>
            {canManage && (
              <Button
                className="mt-4"
                onClick={() => {
                  setEditingSubject(null)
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
          <div className="space-y-4">
            {stageGroups.map(([stage, stageSubjects]) => {
              const totalSessions = stageSubjects.reduce((acc, item) => acc + item.requiredSessions, 0)
              return (
                <div key={stage} className="rounded-xl border border-line-200 bg-surface p-4">
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-line-100 pb-2.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge tone="brand" size="md">Hàng {stage}</Badge>
                      <span className="text-xs text-ink-600">
                        {stageSubjects.length} môn học song song · Tổng {totalSessions} buổi
                      </span>
                    </div>
                    {canManage && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          setEditingSubject(null)
                          setDefaultStageNo(stage)
                          setSubjectDialogOpen(true)
                        }}
                      >
                        <Plus className="size-3.5 mr-1" />
                        Thêm môn vào Hàng {stage}
                      </Button>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-3">
                    {stageSubjects
                      .slice()
                      .sort((a, b) => a.sequenceNo - b.sequenceNo)
                      .map((cs) => (
                        <div
                          key={cs.subjectId}
                          className="flex min-w-[230px] max-w-[300px] flex-1 flex-col justify-between gap-2 rounded-lg border border-line bg-surface-muted p-3"
                        >
                          <div>
                            <div className="flex items-start justify-between gap-2">
                              <p className="text-sm font-semibold text-ink-900">{cs.subjectName}</p>
                              <Badge tone={cs.isRequired ? 'info' : 'neutral'} size="sm">
                                {cs.isRequired ? 'Bắt buộc' : 'Tự chọn'}
                              </Badge>
                            </div>
                            {cs.subjectCode ? (
                              <p className="font-mono text-2xs text-ink-500">{cs.subjectCode}</p>
                            ) : null}
                            <p className="mt-1 text-xs text-ink-600">
                              {cs.requiredSessions} buổi · {cs.sessionMinutes} phút/buổi
                            </p>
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
                      ))}
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>

      {/* Dialogs */}
      <SubjectFormDialog
        open={subjectDialogOpen}
        onOpenChange={setSubjectDialogOpen}
        curriculumId={id}
        editing={editingSubject}
        existingSubjectIds={existingSubjectIds}
        nextSequenceNo={nextSequenceNo}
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

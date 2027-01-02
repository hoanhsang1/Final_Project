import { BookOpen, ChevronRight, FileUp, Pencil, Plus, ToggleLeft, ToggleRight } from 'lucide-react'
import { useDeferredValue, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { toast } from 'sonner'

import { Badge } from '@/components/ui/badge'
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
import { Field, Input, Textarea } from '@/components/ui/input'
import { PageHeader } from '@/components/ui/page-header'
import { SearchInput } from '@/components/ui/search-input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Spinner } from '@/components/ui/skeleton'
import { ErrorState } from '@/components/ui/states'
import { PageContainer } from '@/components/layout/page-container'
import { CurriculumImportDialog } from '@/features/academic/components/curriculum-import-dialog'
import { useCurricula, useCurriculumMutations, useSubjectCategories } from '@/features/academic/hooks'
import type {
  CurriculumCreateRequest,
  CurriculumSummary,
  CurriculumUpdateRequest,
} from '@/features/academic/types'
import { usePermission } from '@/features/auth/hooks'
import { ApiError } from '@/lib/api-error'
import { PERM } from '@/lib/permissions'

// ─── Form ─────────────────────────────────────────────────────────────────────

type CurriculumForm = {
  code: string
  name: string
  description: string
  gradeLevel: string
  majorCode: string
  facultyDepartmentId: string
  admissionTarget: string
  durationText: string
}

const EMPTY_FORM: CurriculumForm = {
  code: '',
  name: '',
  description: '',
  gradeLevel: '',
  majorCode: '',
  facultyDepartmentId: '',
  admissionTarget: '',
  durationText: '',
}

function CurriculumFormDialog({
  open,
  onOpenChange,
  curriculum,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  curriculum: CurriculumSummary | null
}) {
  const mutations = useCurriculumMutations()
  const faculties = useSubjectCategories(false)
  const [form, setForm] = useState<CurriculumForm>(EMPTY_FORM)
  const [error, setError] = useState<string | null>(null)

  const handleOpenChange = (val: boolean) => {
    if (val) {
      setForm(
        curriculum
          ? {
              code: curriculum.code,
              name: curriculum.name,
              description: '',
              gradeLevel: curriculum.gradeLevel ?? '',
              majorCode: curriculum.majorCode ?? '',
              facultyDepartmentId: curriculum.facultyDepartmentId ?? '',
              admissionTarget: curriculum.admissionTarget ?? '',
              durationText: curriculum.durationText ?? '',
            }
          : EMPTY_FORM,
      )
      setError(null)
    }
    onOpenChange(val)
  }

  const isEditing = Boolean(curriculum)
  const isPending = mutations.create.isPending || mutations.update.isPending

  const handleSubmit = async () => {
    if (!form.name.trim()) {
      setError('Tên chương trình đào tạo là bắt buộc')
      return
    }
    if (!form.code.trim()) {
      setError('Mã chương trình đào tạo là bắt buộc')
      return
    }

    setError(null)
    try {
      if (isEditing && curriculum) {
        const input: CurriculumUpdateRequest = {
          code: form.code.trim(),
          name: form.name.trim(),
          description: form.description.trim() || undefined,
          gradeLevel: form.gradeLevel.trim() || undefined,
          majorCode: form.majorCode.trim() || undefined,
          facultyDepartmentId: form.facultyDepartmentId || undefined,
          admissionTarget: form.admissionTarget.trim() || undefined,
          durationText: form.durationText.trim() || undefined,
          version: curriculum.version,
        }
        await mutations.update.mutateAsync({ id: curriculum.id, input })
        toast.success('Đã cập nhật chương trình đào tạo')
      } else {
        const input: CurriculumCreateRequest = {
          code: form.code.trim(),
          name: form.name.trim(),
          description: form.description.trim() || undefined,
          gradeLevel: form.gradeLevel.trim() || undefined,
          majorCode: form.majorCode.trim() || undefined,
          facultyDepartmentId: form.facultyDepartmentId || undefined,
          admissionTarget: form.admissionTarget.trim() || undefined,
          durationText: form.durationText.trim() || undefined,
        }
        await mutations.create.mutateAsync(input)
        toast.success('Đã tạo chương trình đào tạo')
      }
      onOpenChange(false)
    } catch (err) {
      setError(ApiError.from(err).message || 'Đã xảy ra lỗi, vui lòng thử lại')
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>
            {isEditing ? 'Chỉnh sửa chương trình đào tạo' : 'Thêm chương trình đào tạo'}
          </DialogTitle>
          <DialogDescription>
            {isEditing
              ? 'Cập nhật thông tin chuẩn chương trình đào tạo.'
              : 'Nhập thông tin chương trình đào tạo mới theo Khoa và mã ngành/nghề.'}
          </DialogDescription>
        </DialogHeader>
        <DialogBody className="space-y-4">
          {error && <Alert tone="danger">{error}</Alert>}
          <Field label="Khoa chuyên môn">
            <Select
              value={form.facultyDepartmentId || 'NONE'}
              onValueChange={(v) =>
                setForm((f) => ({ ...f, facultyDepartmentId: v === 'NONE' ? '' : v }))
              }
            >
              <SelectTrigger aria-label="Khoa chuyên môn">
                <SelectValue placeholder="Chọn Khoa quản lý" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="NONE">Chưa gán Khoa</SelectItem>
                {(faculties.data ?? []).map((fac) => (
                  <SelectItem key={fac.id} value={fac.id}>
                    {fac.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Mã chương trình *">
              <Input
                placeholder="VD: CT-5480205"
                value={form.code}
                onChange={(e) => setForm((f) => ({ ...f, code: e.target.value }))}
                maxLength={50}
              />
            </Field>
            <Field label="Mã ngành / nghề">
              <Input
                placeholder="VD: 5480205"
                value={form.majorCode}
                onChange={(e) => setForm((f) => ({ ...f, majorCode: e.target.value }))}
                maxLength={50}
              />
            </Field>
          </div>
          <Field label="Tên chương trình / Nghề đào tạo *">
            <Input
              placeholder="VD: Tin học ứng dụng"
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              maxLength={200}
            />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Trình độ đào tạo">
              <Input
                placeholder="VD: Trung cấp, Cao đẳng"
                value={form.gradeLevel}
                onChange={(e) => setForm((f) => ({ ...f, gradeLevel: e.target.value }))}
                maxLength={50}
              />
            </Field>
            <Field label="Thời gian khóa học">
              <Input
                placeholder="VD: 1,5 - 2,0 năm"
                value={form.durationText}
                onChange={(e) => setForm((f) => ({ ...f, durationText: e.target.value }))}
                maxLength={100}
              />
            </Field>
          </div>
          <Field label="Đối tượng tuyển sinh">
            <Input
              placeholder="VD: Tốt nghiệp Trung học cơ sở và tương đương"
              value={form.admissionTarget}
              onChange={(e) => setForm((f) => ({ ...f, admissionTarget: e.target.value }))}
              maxLength={300}
            />
          </Field>
          <Field label="Mô tả">
            <Textarea
              placeholder="Mô tả mục tiêu hoặc quyết định ban hành chương trình..."
              value={form.description}
              onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
              rows={2}
              maxLength={1000}
            />
          </Field>
        </DialogBody>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={isPending}>
            Huỷ
          </Button>
          <Button onClick={handleSubmit} isLoading={isPending}>
            {isEditing ? 'Cập nhật' : 'Tạo chương trình'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

// ─── Main Page ────────────────────────────────────────────────────────────────

export function CurriculaPage() {
  const navigate = useNavigate()
  const { can } = usePermission()
  const canManage = can(PERM.curriculumManage)

  const [q, setQ] = useState('')
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive'>('all')
  const [facultyFilter, setFacultyFilter] = useState<string>('all')
  const [dialogOpen, setDialogOpen] = useState(false)
  const [importOpen, setImportOpen] = useState(false)
  const [editing, setEditing] = useState<CurriculumSummary | null>(null)

  const faculties = useSubjectCategories(false)
  const deferredQ = useDeferredValue(q)
  const isActive = statusFilter === 'all' ? undefined : statusFilter === 'active'

  const { data, isLoading, isError, error } = useCurricula({
    q: deferredQ || undefined,
    isActive,
    facultyDepartmentId: facultyFilter === 'all' ? undefined : facultyFilter,
    page: 1,
    size: 50,
  })

  const mutations = useCurriculumMutations()

  const handleToggleActive = async (curriculum: CurriculumSummary) => {
    try {
      await mutations.setActive.mutateAsync({ id: curriculum.id, active: !curriculum.isActive })
      toast.success(
        curriculum.isActive ? 'Đã ngừng kích hoạt chương trình' : 'Đã kích hoạt chương trình',
      )
    } catch (err) {
      toast.error(ApiError.from(err).message || 'Không thể thay đổi trạng thái')
    }
  }

  const openCreate = () => {
    setEditing(null)
    setDialogOpen(true)
  }

  const openEdit = (c: CurriculumSummary) => {
    setEditing(c)
    setDialogOpen(true)
  }

  return (
    <PageContainer>
      <PageHeader
        eyebrow="Đào tạo"
        title="Chương trình đào tạo"
        description="Quản lý khung chương trình đào tạo theo Khoa, phân bổ Học kỳ I–IV, tín chỉ và cơ cấu giờ chuẩn GDNN."
        actions={
          canManage && (
            <div className="flex flex-wrap items-center gap-2">
              <Button variant="outline" onClick={() => setImportOpen(true)}>
                <FileUp className="size-4 mr-2" />
                Nhập từ file
              </Button>
              <Button onClick={openCreate}>
                <Plus className="size-4 mr-2" />
                Thêm chương trình
              </Button>
            </div>
          )
        }
      />

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3 mb-6">
        <SearchInput
          value={q}
          onValueChange={setQ}
          placeholder="Tìm theo tên, mã CTĐT hoặc mã nghề..."
          className="flex-1"
        />
        <Select value={facultyFilter} onValueChange={setFacultyFilter}>
          <SelectTrigger className="w-56" aria-label="Lọc theo Khoa">
            <SelectValue placeholder="Tất cả Khoa" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Tất cả Khoa</SelectItem>
            {(faculties.data ?? []).map((fac) => (
              <SelectItem key={fac.id} value={fac.id}>
                {fac.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={statusFilter} onValueChange={(v) => setStatusFilter(v as typeof statusFilter)}>
          <SelectTrigger className="w-44">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Tất cả trạng thái</SelectItem>
            <SelectItem value="active">Đang hoạt động</SelectItem>
            <SelectItem value="inactive">Ngừng hoạt động</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Content */}
      {isLoading ? (
        <div className="flex items-center justify-center h-40">
          <Spinner className="size-8" />
        </div>
      ) : isError ? (
        <ErrorState
          title="Không thể tải danh sách chương trình đào tạo"
          description={ApiError.from(error).message}
        />
      ) : !data?.items?.length ? (
        <div className="rounded-xl border border-dashed p-10 text-center">
          <BookOpen className="mx-auto size-10 text-ink-400 mb-3" />
          <h3 className="text-base font-semibold text-ink-900">Chưa có chương trình đào tạo</h3>
          <p className="text-sm text-ink-500 mt-1 max-w-sm mx-auto">
            {q || facultyFilter !== 'all'
              ? 'Không tìm thấy chương trình nào khớp với bộ lọc hiện tại.'
              : 'Bắt đầu bằng cách thêm mới hoặc nhập trực tiếp từ file Word (.docx) CTĐT.'}
          </p>
          {canManage && !q && facultyFilter === 'all' && (
            <div className="mt-4 flex justify-center gap-2">
              <Button variant="outline" onClick={() => setImportOpen(true)}>
                <FileUp className="size-4 mr-2" />
                Nhập từ file Word (.docx)
              </Button>
              <Button onClick={openCreate}>
                <Plus className="size-4 mr-2" />
                Thêm chương trình
              </Button>
            </div>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {data.items.map((curriculum) => (
            <div
              key={curriculum.id}
              className="relative rounded-xl border border-line-200 bg-surface p-4 flex flex-col gap-3 hover:shadow-sm transition-shadow"
            >
              {/* Header */}
              <div className="flex items-start justify-between gap-2">
                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5 mb-1">
                    <span className="text-xs font-mono bg-ink-100 px-1.5 py-0.5 rounded text-ink-600">
                      {curriculum.code}
                    </span>
                    {curriculum.majorCode && (
                      <span className="text-2xs font-mono bg-jade-50 text-jade-800 px-1.5 py-0.5 rounded">
                        Mã nghề {curriculum.majorCode}
                      </span>
                    )}
                    <Badge tone={curriculum.isActive ? 'success' : 'neutral'}>
                      {curriculum.isActive ? 'Đang hoạt động' : 'Ngừng hoạt động'}
                    </Badge>
                  </div>
                  <h3 className="font-semibold text-sm leading-snug line-clamp-2 text-ink-900">
                    {curriculum.name}
                  </h3>
                </div>
              </div>

              {/* Meta */}
              <div className="text-xs text-ink-500 space-y-1">
                {curriculum.facultyDepartmentName && (
                  <div>
                    Khoa: <span className="font-medium text-ink-900">{curriculum.facultyDepartmentName}</span>
                  </div>
                )}
                <div className="flex flex-wrap gap-x-3 gap-y-1">
                  {curriculum.gradeLevel && (
                    <span>
                      Trình độ: <span className="text-ink-900">{curriculum.gradeLevel}</span>
                    </span>
                  )}
                  {curriculum.durationText && (
                    <span>
                      Thời gian: <span className="text-ink-900">{curriculum.durationText}</span>
                    </span>
                  )}
                </div>
                <div className="flex flex-wrap gap-x-3 gap-y-1">
                  <span>
                    Học kỳ: <span className="text-ink-900 font-medium">{curriculum.semesterCount ?? 1}</span>
                  </span>
                  <span>
                    Môn / Mô đun:{' '}
                    <span className="text-ink-900 font-medium">{curriculum.subjectCount ?? 0}</span>
                  </span>
                  {curriculum.totalCredits != null && curriculum.totalCredits > 0 && (
                    <span>
                      Tín chỉ: <span className="text-ink-900 font-medium">{curriculum.totalCredits}</span>
                    </span>
                  )}
                  {curriculum.totalHours != null && curriculum.totalHours > 0 && (
                    <span>
                      Tổng giờ: <span className="text-ink-900 font-medium">{curriculum.totalHours}h</span>
                    </span>
                  )}
                </div>
              </div>

              {/* Actions */}
              <div className="flex items-center gap-2 mt-auto pt-2 border-t border-line-100">
                <Button
                  variant="outline"
                  size="sm"
                  className="flex-1"
                  onClick={() => navigate(`/dao-tao/chuong-trinh-dao-tao/${curriculum.id}`)}
                >
                  <ChevronRight className="size-4 mr-1" />
                  Xem chi tiết
                </Button>
                {canManage && (
                  <>
                    <Button
                      variant="ghost"
                      size="sm"
                      title="Chỉnh sửa"
                      onClick={(e) => {
                        e.stopPropagation()
                        openEdit(curriculum)
                      }}
                    >
                      <Pencil className="size-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      title={curriculum.isActive ? 'Ngừng hoạt động' : 'Kích hoạt'}
                      onClick={(e) => {
                        e.stopPropagation()
                        void handleToggleActive(curriculum)
                      }}
                    >
                      {curriculum.isActive ? (
                        <ToggleRight className="size-4 text-success-600" />
                      ) : (
                        <ToggleLeft className="size-4 text-ink-400" />
                      )}
                    </Button>
                  </>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      <CurriculumFormDialog open={dialogOpen} onOpenChange={setDialogOpen} curriculum={editing} />
      <CurriculumImportDialog
        open={importOpen}
        onOpenChange={setImportOpen}
        defaultFacultyId={facultyFilter}
        onImported={(created) => navigate(`/dao-tao/chuong-trinh-dao-tao/${created.id}`)}
      />
    </PageContainer>
  )
}

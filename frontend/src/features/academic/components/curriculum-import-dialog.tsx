import {
  AlertTriangle,
  Columns3,
  FileSpreadsheet,
  FileText,
  FileUp,
  RotateCcw,
  Sparkles,
  Trash2,
  UploadCloud,
  X,
} from 'lucide-react'
import { useMemo, useState } from 'react'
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
import { Field, Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { useCurriculumMutations, useSubjectCategories } from '@/features/academic/hooks'
import {
  formatRomanSemester,
  KNOWLEDGE_BLOCK_LABELS,
  ROOM_REQUIREMENT_LABELS,
  type Curriculum,
  type CurriculumImportPreviewResponse,
  type ImportedSubjectConfirmItem,
  type KnowledgeBlock,
  type RawImportRow,
  type RoomRequirement,
} from '@/features/academic/types'
import { ApiError } from '@/lib/api-error'

type MappingTarget =
  | 'ignore'
  | 'subjectCode'
  | 'subjectName'
  | 'credits'
  | 'totalHours'
  | 'theoryHours'
  | 'practiceHours'
  | 'enterpriseHours'
  | 'examHours'
  | 'semesterNo'
  | 'requiredSessions'
  | 'sessionsPerWeek'

const MAPPING_LABELS: Record<MappingTarget, string> = {
  ignore: '— Bỏ qua cột này —',
  subjectName: 'Tên môn học * (Bắt buộc)',
  subjectCode: 'Mã môn học',
  semesterNo: 'Học kỳ (I..IV / 1..8)',
  credits: 'Số tín chỉ',
  totalHours: 'Tổng số giờ / tiết',
  theoryHours: 'Giờ Lý thuyết',
  practiceHours: 'Giờ Thực hành tại trường',
  enterpriseHours: 'Giờ Thực tập doanh nghiệp',
  examHours: 'Giờ Thi / Kiểm tra',
  requiredSessions: 'Số buổi tại trường *',
  sessionsPerWeek: 'Số buổi / tuần',
}

function computeSuggestedSessions(
  roomRequirement: RoomRequirement,
  theoryHours: number | null | undefined,
  practiceHours: number | null | undefined,
  sessionMinutes: number,
): number {
  if (roomRequirement === 'OFF_CAMPUS') return 0
  const onCampus = Math.max(0, theoryHours ?? 0) + Math.max(0, practiceHours ?? 0)
  if (onCampus <= 0) return 0
  const hoursPerSession = Math.max(1, sessionMinutes / 45)
  return Math.ceil(onCampus / hoursPerSession)
}

function parseNum(raw: string | undefined): number {
  if (!raw) return 0
  const n = parseFloat(raw.trim().replace(',', '.'))
  return Number.isFinite(n) && n >= 0 ? n : 0
}

function parseNumOrNull(raw: string | undefined): number | null {
  if (!raw || !raw.trim()) return null
  const n = parseFloat(raw.trim().replace(',', '.'))
  return Number.isFinite(n) && n >= 0 ? n : null
}

function parseSemester(raw: string | undefined): number {
  if (!raw || !raw.trim()) return 1
  const t = raw.trim().toUpperCase().replace('HK', '').trim()
  const romans: Record<string, number> = {
    I: 1,
    II: 2,
    III: 3,
    IV: 4,
    V: 5,
    VI: 6,
    VII: 7,
    VIII: 8,
  }
  if (romans[t]) return romans[t]
  const n = parseInt(t, 10)
  return Number.isFinite(n) && n > 0 ? n : 1
}

function guessRoom(name: string, block: string, theory: number, practice: number): RoomRequirement {
  if (theory + practice <= 0) return 'OFF_CAMPUS'
  const lower = name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
  if (lower.includes('giao duc the chat') || lower.includes('quoc phong')) return 'OFF_CAMPUS'
  if (block === 'GENERAL') {
    return lower.includes('tin hoc') || lower.includes('may tinh') ? 'COMPUTER' : 'THEORY'
  }
  if (practice > 0 && practice >= theory) return 'COMPUTER'
  return 'THEORY'
}

function buildRowsFromMapping(
  rawRows: RawImportRow[],
  mapping: Record<number, string>,
  sessionMinutes: number,
): ImportedSubjectConfirmItem[] {
  const colOf = (target: MappingTarget): number | null => {
    for (const [k, v] of Object.entries(mapping)) {
      if (v === target) return Number(k)
    }
    return null
  }

  const codeCol = colOf('subjectCode')
  const nameCol = colOf('subjectName')
  const creditsCol = colOf('credits')
  const totalCol = colOf('totalHours')
  const theoryCol = colOf('theoryHours')
  const practiceCol = colOf('practiceHours')
  const enterpriseCol = colOf('enterpriseHours')
  const examCol = colOf('examHours')
  const semesterCol = colOf('semesterNo')
  const sessionsCol = colOf('requiredSessions')
  const perWeekCol = colOf('sessionsPerWeek')

  return rawRows.map((raw, idx) => {
    const cell = (c: number | null) => (c != null && c < raw.cells.length ? raw.cells[c] ?? '' : '')
    const subjectCode = cell(codeCol).trim()
    const subjectName = cell(nameCol).trim()
    const credits = parseNumOrNull(cell(creditsCol))
    let theoryHours = theoryCol != null ? parseNum(cell(theoryCol)) : 0
    const practiceHours = practiceCol != null ? parseNum(cell(practiceCol)) : 0
    const enterpriseHours = enterpriseCol != null ? parseNum(cell(enterpriseCol)) : 0
    const examHours = examCol != null ? parseNum(cell(examCol)) : 0
    let totalHours = totalCol != null ? parseNum(cell(totalCol)) : 0

    if (theoryCol == null && practiceCol == null && totalHours > 0) {
      theoryHours = Math.max(0, totalHours - enterpriseHours - examHours)
    }
    const sumParts = theoryHours + practiceHours + enterpriseHours + examHours
    if (totalHours <= 0 && sumParts > 0) totalHours = sumParts

    const semesterNo = semesterCol != null ? parseSemester(cell(semesterCol)) : 1
    const block = raw.detectedKnowledgeBlock || 'SPECIALIZED'
    const roomRequirement = guessRoom(subjectName, block, theoryHours, practiceHours)
    const explicitSessions = sessionsCol != null ? parseNumOrNull(cell(sessionsCol)) : null
    const requiredSessions =
      explicitSessions != null
        ? Math.round(explicitSessions)
        : computeSuggestedSessions(roomRequirement, theoryHours, practiceHours, sessionMinutes)
    const explicitPerWeek = perWeekCol != null ? parseNumOrNull(cell(perWeekCol)) : null
    const sessionsPerWeek =
      explicitPerWeek != null && explicitPerWeek > 0
        ? Math.round(explicitPerWeek)
        : requiredSessions <= 0
          ? 1
          : Math.max(1, Math.min(5, Math.ceil(requiredSessions / 15)))

    return {
      sequenceNo: idx + 1,
      subjectCode,
      subjectName,
      semesterNo,
      stageNo: 1,
      knowledgeBlock: block,
      credits,
      totalHours,
      theoryHours,
      practiceHours,
      enterpriseHours,
      examHours,
      roomRequirement,
      requiredSessions,
      sessionsPerWeek,
      sessionMinutes,
      notes: enterpriseHours > 0 ? `Thực tập tại doanh nghiệp: ${enterpriseHours} giờ` : null,
    }
  })
}

function getRowValidationError(row: ImportedSubjectConfirmItem): string | null {
  if (!row.subjectName || !row.subjectName.trim()) {
    return 'Thiếu Tên môn học'
  }
  if (row.roomRequirement !== 'OFF_CAMPUS' && (row.requiredSessions ?? 0) <= 0) {
    return 'Thiếu Số buổi hoặc Giờ học tại trường (hoặc chọn Ngoài trường)'
  }
  return null
}

export function CurriculumImportDialog({
  open,
  onOpenChange,
  defaultFacultyId,
  onImported,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  defaultFacultyId?: string
  onImported?: (created: Curriculum) => void
}) {
  const mutations = useCurriculumMutations()
  const faculties = useSubjectCategories(false)

  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [isDragging, setIsDragging] = useState(false)
  const [sessionMinutes, setSessionMinutes] = useState('90')
  const [preview, setPreview] = useState<CurriculumImportPreviewResponse | null>(null)
  const [columnMapping, setColumnMapping] = useState<Record<number, string>>({})
  const [showMappingBar, setShowMappingBar] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Editable confirm fields
  const [code, setCode] = useState('')
  const [name, setName] = useState('')
  const [majorCode, setMajorCode] = useState('')
  const [gradeLevel, setGradeLevel] = useState('')
  const [facultyDepartmentId, setFacultyDepartmentId] = useState('')
  const [admissionTarget, setAdmissionTarget] = useState('')
  const [durationText, setDurationText] = useState('')
  const [rows, setRows] = useState<ImportedSubjectConfirmItem[]>([])

  const resetAll = () => {
    setSelectedFile(null)
    setPreview(null)
    setColumnMapping({})
    setShowMappingBar(false)
    setError(null)
    setRows([])
  }

  const handleClose = (nextOpen: boolean) => {
    if (!nextOpen) {
      resetAll()
    }
    onOpenChange(nextOpen)
  }

  const handleParseFile = async () => {
    if (!selectedFile) {
      setError('Vui lòng chọn file Word (.docx) hoặc Excel (.xlsx) chương trình đào tạo.')
      return
    }
    setError(null)
    const mins = Math.max(45, parseInt(sessionMinutes, 10) || 90)
    try {
      const parsed = await mutations.previewImport.mutateAsync({
        file: selectedFile,
        sessionMinutes: mins,
      })
      setPreview(parsed)
      setColumnMapping(parsed.suggestedMapping ?? {})
      // Tự động mở thanh ghép cột nếu file chưa nhận diện được cột Tên môn học
      const hasNameCol = Object.values(parsed.suggestedMapping ?? {}).includes('subjectName')
      setShowMappingBar(Boolean(parsed.detectedColumns?.length) && !hasNameCol)
      setCode(parsed.suggestedCode || 'CT-IMPORT')
      setName(parsed.suggestedName || '')
      setMajorCode(parsed.majorCode ?? '')
      setGradeLevel(parsed.gradeLevel ?? '')
      setFacultyDepartmentId(defaultFacultyId && defaultFacultyId !== 'all' ? defaultFacultyId : '')
      setAdmissionTarget(parsed.admissionTarget ?? '')
      setDurationText(parsed.durationText ?? '')
      setRows(
        parsed.subjects.map((s) => ({
          sequenceNo: s.sequenceNo,
          subjectCode: s.subjectCode,
          subjectName: s.subjectName,
          semesterNo: s.semesterNo,
          stageNo: s.stageNo || 1,
          knowledgeBlock: s.knowledgeBlock,
          credits: s.credits,
          totalHours: s.totalHours,
          theoryHours: s.theoryHours,
          practiceHours: s.practiceHours,
          enterpriseHours: s.enterpriseHours,
          examHours: s.examHours,
          roomRequirement: s.roomRequirement,
          requiredSessions: s.requiredSessions,
          sessionsPerWeek: s.sessionsPerWeek,
          sessionMinutes: s.sessionMinutes || mins,
          notes: s.notes,
        })),
      )
    } catch (err) {
      setError(ApiError.from(err).message || 'Không thể phân tích file tải lên.')
    }
  }

  const handleMappingChange = (colIndex: number, target: MappingTarget) => {
    const nextMapping: Record<number, string> = { ...columnMapping }
    if (target !== 'ignore') {
      for (const [k, v] of Object.entries(nextMapping)) {
        if (v === target) nextMapping[Number(k)] = 'ignore'
      }
    }
    nextMapping[colIndex] = target
    setColumnMapping(nextMapping)
    if (preview?.rawRows?.length) {
      const mins = Math.max(45, parseInt(sessionMinutes, 10) || 90)
      setRows(buildRowsFromMapping(preview.rawRows, nextMapping, mins))
    }
  }

  const updateRowName = (index: number, nextName: string) => {
    setRows((prev) =>
      prev.map((row, idx) => (idx === index ? { ...row, subjectName: nextName } : row)),
    )
  }

  const updateRowSemester = (index: number, nextSem: number) => {
    setRows((prev) =>
      prev.map((row, idx) => (idx === index ? { ...row, semesterNo: Math.max(1, nextSem) } : row)),
    )
  }

  const updateRowRoom = (index: number, nextRoom: RoomRequirement) => {
    setRows((prev) =>
      prev.map((row, idx) => {
        if (idx !== index) return row
        const mins = row.sessionMinutes ?? (parseInt(sessionMinutes, 10) || 90)
        const nextSessions = computeSuggestedSessions(
          nextRoom,
          row.theoryHours,
          row.practiceHours,
          mins,
        )
        return {
          ...row,
          roomRequirement: nextRoom,
          requiredSessions: nextSessions,
          sessionsPerWeek: nextSessions <= 0 ? 1 : Math.max(1, Math.min(5, Math.ceil(nextSessions / 15))),
        }
      }),
    )
  }

  const updateRowSessions = (index: number, raw: string) => {
    const val = Math.max(0, parseInt(raw, 10) || 0)
    setRows((prev) =>
      prev.map((row, idx) =>
        idx !== index
          ? row
          : {
              ...row,
              requiredSessions: val,
              sessionsPerWeek: val <= 0 ? 1 : Math.max(1, Math.min(5, Math.ceil(val / 15))),
            },
      ),
    )
  }

  const removeRow = (index: number) => {
    setRows((prev) =>
      prev
        .filter((_, idx) => idx !== index)
        .map((row, i) => ({ ...row, sequenceNo: i + 1 })),
    )
  }

  const rowErrors = useMemo(() => rows.map(getRowValidationError), [rows])
  const invalidRowCount = rowErrors.filter(Boolean).length

  const computedTotals = useMemo(() => {
    let credits = 0
    let hours = 0
    let theory = 0
    let practice = 0
    let enterprise = 0
    let exam = 0
    const sems = new Set<number>()
    for (const r of rows) {
      sems.add(r.semesterNo || 1)
      credits += r.credits ?? 0
      theory += r.theoryHours ?? 0
      practice += r.practiceHours ?? 0
      enterprise += r.enterpriseHours ?? 0
      exam += r.examHours ?? 0
      hours +=
        r.totalHours && r.totalHours > 0
          ? r.totalHours
          : (r.theoryHours ?? 0) +
            (r.practiceHours ?? 0) +
            (r.enterpriseHours ?? 0) +
            (r.examHours ?? 0)
    }
    return { credits, hours, theory, practice, enterprise, exam, semesterCount: sems.size || 1 }
  }, [rows])

  const handleConfirm = async () => {
    if (!code.trim() || !name.trim()) {
      setError('Mã chương trình và Tên chương trình là bắt buộc.')
      return
    }
    if (!facultyDepartmentId) {
      setError('Vui lòng chọn Khoa quản lý chương trình đào tạo này.')
      return
    }
    if (rows.length === 0) {
      setError('Chương trình đào tạo phải có ít nhất 1 môn học hợp lệ.')
      return
    }
    if (invalidRowCount > 0) {
      setError(
        `Còn ${invalidRowCount} dòng thiếu trường bắt buộc (Tên môn học hoặc Số buổi tại trường). Vui lòng bổ sung hoặc xoá dòng không hợp lệ trước khi lưu.`,
      )
      return
    }
    setError(null)
    try {
      const created = await mutations.confirmImport.mutateAsync({
        code: code.trim(),
        name: name.trim(),
        majorCode: majorCode.trim() || undefined,
        gradeLevel: gradeLevel.trim() || undefined,
        facultyDepartmentId,
        admissionTarget: admissionTarget.trim() || undefined,
        durationText: durationText.trim() || undefined,
        defaultSessionMinutes: Math.max(45, parseInt(sessionMinutes, 10) || 90),
        subjects: rows,
      })
      toast.success(`Đã nhập chương trình "${created.name}" (${rows.length} môn học / mô đun).`)
      handleClose(false)
      onImported?.(created)
    } catch (err) {
      setError(ApiError.from(err).message || 'Không thể lưu chương trình đào tạo.')
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="max-w-5xl">
        <DialogHeader>
          <DialogTitle>Nhập Chương trình đào tạo từ file Word (.docx) / Excel (.xlsx)</DialogTitle>
          <DialogDescription>
            Tự động nhận diện cột theo tiêu đề cho mọi mẫu file của Trường hoặc Trung tâm, hỗ trợ ghép cột lại trên Preview và kiểm tra các trường bắt buộc trước khi lưu.
          </DialogDescription>
        </DialogHeader>

        <DialogBody className="max-h-[75vh] space-y-4 overflow-y-auto">
          {error && <Alert tone="danger">{error}</Alert>}

          {!preview ? (
            <div className="space-y-4 rounded-xl border border-dashed border-line-strong bg-surface-muted/50 p-6">
              <div className="flex items-start gap-3">
                <FileSpreadsheet className="mt-0.5 size-8 text-jade-700" />
                <div className="space-y-1 text-sm">
                  <p className="font-semibold text-ink-900">
                    Chọn file Chương trình đào tạo (.docx hoặc .xlsx)
                  </p>
                  <p className="text-xs text-ink-500">
                    Hỗ trợ cả văn bản Word chuẩn GDNN (nhiều học kỳ, 5 cột giờ) lẫn file Excel mẫu riêng của từng trường/trung tâm. Hệ thống yêu cầu tối thiểu <strong>Tên môn học</strong> và <strong>Số buổi hoặc Giờ học</strong>.
                  </p>
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <div className="sm:col-span-2">
                  <Field label="File Word (.docx) / Excel (.xlsx) *">
                    <label
                      onDragOver={(e) => {
                        e.preventDefault()
                        setIsDragging(true)
                      }}
                      onDragLeave={() => setIsDragging(false)}
                      onDrop={(e) => {
                        e.preventDefault()
                        setIsDragging(false)
                        const dropped = e.dataTransfer.files?.[0]
                        if (dropped) {
                          setSelectedFile(dropped)
                          setError(null)
                        }
                      }}
                      className={`flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed px-4 py-5 text-center transition-colors ${
                        isDragging
                          ? 'border-jade-600 bg-jade-50/70'
                          : 'border-line-strong bg-surface hover:border-jade-500 hover:bg-jade-50/30'
                      }`}
                    >
                      <input
                        type="file"
                        className="sr-only"
                        accept=".docx,.xlsx,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
                        aria-label="Chọn file Word CTĐT"
                        onChange={(e) => {
                          setSelectedFile(e.target.files?.[0] ?? null)
                          setError(null)
                        }}
                      />
                      {selectedFile ? (
                        <div className="flex w-full items-center justify-between gap-3 rounded-lg border border-jade-200 bg-jade-50/60 px-3 py-2 text-left">
                          <div className="flex min-w-0 items-center gap-2.5">
                            <FileText className="size-5 shrink-0 text-jade-700" />
                            <div className="min-w-0">
                              <p className="truncate text-sm font-medium text-ink-900">
                                {selectedFile.name}
                              </p>
                              <p className="text-2xs text-ink-500">
                                {(selectedFile.size / 1024).toFixed(1)} KB · Sẵn sàng đọc dữ liệu
                              </p>
                            </div>
                          </div>
                          <button
                            type="button"
                            aria-label="Bỏ chọn file"
                            className="rounded p-1 text-ink-400 hover:bg-surface hover:text-danger-600"
                            onClick={(e) => {
                              e.preventDefault()
                              e.stopPropagation()
                              setSelectedFile(null)
                            }}
                          >
                            <X className="size-4" />
                          </button>
                        </div>
                      ) : (
                        <>
                          <UploadCloud className="size-7 text-jade-600" />
                          <div className="text-xs text-ink-600">
                            <span className="font-semibold text-jade-700">Nhấn để chọn file</span>{' '}
                            hoặc kéo thả file <code className="font-mono">.docx</code> /{' '}
                            <code className="font-mono">.xlsx</code> vào đây
                          </div>
                        </>
                      )}
                    </label>
                  </Field>
                </div>
                <Field label="Thời lượng 1 buổi xếp lịch (phút)">
                  <Select value={sessionMinutes} onValueChange={setSessionMinutes}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="90">90 phút (2 tiết × 45p — Chuẩn)</SelectItem>
                      <SelectItem value="120">120 phút (Ca 2 tiếng)</SelectItem>
                      <SelectItem value="135">135 phút (3 tiết × 45p)</SelectItem>
                      <SelectItem value="180">180 phút (4 tiết × 45p)</SelectItem>
                    </SelectContent>
                  </Select>
                </Field>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              {/* Thống kê đối soát từ file */}
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-jade-200 bg-jade-50/60 px-4 py-3 text-xs">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge tone="brand" size="md">
                    <Sparkles className="mr-1 size-3.5" />
                    {rows.length} môn / mô đun · {computedTotals.semesterCount} học kỳ
                  </Badge>
                  {computedTotals.credits > 0 && (
                    <Badge tone="info" size="md">
                      Tổng {computedTotals.credits} tín chỉ
                    </Badge>
                  )}
                  <Badge tone="neutral" size="md">
                    Tổng {computedTotals.hours} giờ ({computedTotals.theory} LT ·{' '}
                    {computedTotals.practice} TH trường · {computedTotals.enterprise} TT DN ·{' '}
                    {computedTotals.exam} Thi)
                  </Badge>
                </div>
                <div className="flex items-center gap-2">
                  {preview.detectedColumns && preview.detectedColumns.length > 0 && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setShowMappingBar((v) => !v)}
                    >
                      <Columns3 className="mr-1 size-3.5" />
                      {showMappingBar ? 'Ẩn ghép cột' : 'Ghép lại cột file'}
                    </Button>
                  )}
                  <Button variant="ghost" size="sm" onClick={resetAll}>
                    <RotateCcw className="mr-1 size-3.5" />
                    Chọn file khác
                  </Button>
                </div>
              </div>

              {/* Bộ ghép cột linh hoạt cho mọi format file */}
              {showMappingBar && preview.detectedColumns && preview.detectedColumns.length > 0 && (
                <div className="space-y-2.5 rounded-xl border border-line bg-surface-muted/50 p-3.5">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-semibold text-ink-800">
                      Ánh xạ cột từ file ({preview.fileType ?? 'DOCX'}) → trường chuẩn MEMS
                    </p>
                    <span className="text-2xs text-ink-500">
                      Đổi cột tương ứng nếu mẫu file của trường có tên cột khác
                    </span>
                  </div>
                  <div className="grid gap-2 sm:grid-cols-3 lg:grid-cols-4">
                    {preview.detectedColumns.map((colLabel, colIdx) => (
                      <div key={colIdx} className="space-y-1 rounded-lg border border-line bg-surface p-2">
                        <div className="truncate text-2xs font-medium text-ink-600" title={colLabel}>
                          Cột {colIdx + 1}: {colLabel}
                        </div>
                        <select
                          aria-label={`Ghép cột ${colIdx + 1}`}
                          className="h-7 w-full rounded border border-line-200 bg-surface px-1.5 text-xs"
                          value={columnMapping[colIdx] ?? 'ignore'}
                          onChange={(e) =>
                            handleMappingChange(colIdx, e.target.value as MappingTarget)
                          }
                        >
                          {(Object.keys(MAPPING_LABELS) as MappingTarget[]).map((target) => (
                            <option key={target} value={target}>
                              {MAPPING_LABELS[target]}
                            </option>
                          ))}
                        </select>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {preview.warnings.length > 0 && (
                <Alert tone="warning" title="Lưu ý đối soát dữ liệu">
                  <ul className="list-disc pl-4 text-xs">
                    {preview.warnings.map((w, i) => (
                      <li key={i}>{w}</li>
                    ))}
                  </ul>
                </Alert>
              )}

              {invalidRowCount > 0 && (
                <Alert tone="danger" title={`Có ${invalidRowCount} dòng thiếu trường bắt buộc`}>
                  Vui lòng nhập bổ sung <strong>Tên môn học</strong> / <strong>Số buổi</strong> (hoặc chọn{' '}
                  <strong>Ngoài trường</strong>) tại các dòng bôi đỏ bên dưới, hoặc bấm nút xoá dòng thừa.
                </Alert>
              )}

              {/* Thông tin chung CTĐT */}
              <div className="grid gap-3 rounded-xl border border-line bg-surface p-4 sm:grid-cols-3">
                <Field label="Khoa quản lý *" labelSize="sm">
                  <Select value={facultyDepartmentId} onValueChange={setFacultyDepartmentId}>
                    <SelectTrigger aria-label="Khoa quản lý">
                      <SelectValue placeholder="Chọn Khoa chuyên môn" />
                    </SelectTrigger>
                    <SelectContent>
                      {(faculties.data ?? []).map((fac) => (
                        <SelectItem key={fac.id} value={fac.id}>
                          {fac.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </Field>
                <Field label="Mã chương trình *" labelSize="sm">
                  <Input value={code} onChange={(e) => setCode(e.target.value)} maxLength={50} />
                </Field>
                <Field label="Tên chương trình / Nghề *" labelSize="sm">
                  <Input value={name} onChange={(e) => setName(e.target.value)} maxLength={200} />
                </Field>
                <Field label="Mã ngành / nghề" labelSize="sm">
                  <Input value={majorCode} onChange={(e) => setMajorCode(e.target.value)} maxLength={50} />
                </Field>
                <Field label="Trình độ đào tạo" labelSize="sm">
                  <Input value={gradeLevel} onChange={(e) => setGradeLevel(e.target.value)} maxLength={50} />
                </Field>
                <Field label="Thời gian khóa học" labelSize="sm">
                  <Input value={durationText} onChange={(e) => setDurationText(e.target.value)} maxLength={100} />
                </Field>
                <div className="sm:col-span-3">
                  <Field label="Đối tượng tuyển sinh" labelSize="sm">
                    <Input
                      value={admissionTarget}
                      onChange={(e) => setAdmissionTarget(e.target.value)}
                      maxLength={300}
                    />
                  </Field>
                </div>
              </div>

              {/* Bảng chi tiết các môn học */}
              <div className="overflow-x-auto rounded-xl border border-line">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-line bg-surface-muted text-ink-600">
                    <tr>
                      <th className="px-2 py-2 font-semibold">HK</th>
                      <th className="px-2 py-2 font-semibold">Mã</th>
                      <th className="px-2 py-2 font-semibold">Tên môn học / mô đun *</th>
                      <th className="px-2 py-2 text-right font-semibold">TC</th>
                      <th className="px-2 py-2 text-right font-semibold">Tổng giờ</th>
                      <th className="px-2 py-2 text-right font-semibold">LT</th>
                      <th className="px-2 py-2 text-right font-semibold">TH trường</th>
                      <th className="px-2 py-2 text-right font-semibold">TT DN</th>
                      <th className="px-2 py-2 text-right font-semibold">Thi</th>
                      <th className="px-2 py-2 font-semibold">Loại phòng</th>
                      <th className="px-2 py-2 text-right font-semibold">Buổi *</th>
                      <th className="px-2 py-2 text-center font-semibold">Xoá</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line bg-surface">
                    {rows.map((row, idx) => {
                      const blockLabel =
                        KNOWLEDGE_BLOCK_LABELS[row.knowledgeBlock as KnowledgeBlock] ??
                        row.knowledgeBlock
                      const rowError = rowErrors[idx]
                      return (
                        <tr
                          key={`${row.subjectCode}-${idx}`}
                          className={rowError ? 'bg-danger-50/60' : 'hover:bg-ink-50/50'}
                        >
                          <td className="px-2 py-2">
                            <select
                              aria-label={`Học kỳ dòng ${idx + 1}`}
                              className="h-7 rounded border border-line-200 bg-surface px-1 text-xs font-semibold text-jade-700"
                              value={row.semesterNo}
                              onChange={(e) => updateRowSemester(idx, Number(e.target.value))}
                            >
                              {[1, 2, 3, 4, 5, 6, 7, 8].map((sem) => (
                                <option key={sem} value={sem}>
                                  HK {formatRomanSemester(sem)}
                                </option>
                              ))}
                            </select>
                          </td>
                          <td className="px-2 py-2 font-mono text-ink-700">
                            {row.subjectCode || '—'}
                          </td>
                          <td className="px-2 py-2 min-w-[180px]">
                            <input
                              type="text"
                              aria-label={`Tên môn dòng ${idx + 1}`}
                              className={`h-7 w-full rounded border px-2 text-xs font-medium text-ink-900 ${
                                !row.subjectName.trim()
                                  ? 'border-danger-500 bg-surface'
                                  : 'border-transparent bg-transparent hover:border-line-200 focus:border-jade-600 focus:bg-surface'
                              }`}
                              value={row.subjectName}
                              placeholder="Nhập tên môn học..."
                              onChange={(e) => updateRowName(idx, e.target.value)}
                            />
                            <div className="px-2 text-2xs text-ink-500">
                              {blockLabel}
                              {row.credits != null
                                ? ` · Thi: ${row.credits <= 2 ? 'GV tự tổ chức' : 'Khoa tổ chức'}`
                                : ''}
                            </div>
                            {rowError && (
                              <div className="mt-0.5 flex items-center gap-1 px-2 text-2xs font-medium text-danger-600">
                                <AlertTriangle className="size-3 shrink-0" />
                                <span>{rowError}</span>
                              </div>
                            )}
                          </td>
                          <td className="px-2 py-2 text-right">{row.credits ?? '—'}</td>
                          <td className="px-2 py-2 text-right font-medium">{row.totalHours ?? 0}</td>
                          <td className="px-2 py-2 text-right">{row.theoryHours ?? 0}</td>
                          <td className="px-2 py-2 text-right">{row.practiceHours ?? 0}</td>
                          <td className="px-2 py-2 text-right text-warning-700">
                            {row.enterpriseHours ?? 0}
                          </td>
                          <td className="px-2 py-2 text-right">{row.examHours ?? 0}</td>
                          <td className="px-2 py-2">
                            <select
                              aria-label={`Loại phòng ${row.subjectCode || idx + 1}`}
                              className="h-7 rounded border border-line-200 bg-surface px-1.5 text-xs"
                              value={row.roomRequirement ?? 'ANY'}
                              onChange={(e) =>
                                updateRowRoom(idx, e.target.value as RoomRequirement)
                              }
                            >
                              <option value="THEORY">{ROOM_REQUIREMENT_LABELS.THEORY}</option>
                              <option value="COMPUTER">{ROOM_REQUIREMENT_LABELS.COMPUTER}</option>
                              <option value="OFF_CAMPUS">{ROOM_REQUIREMENT_LABELS.OFF_CAMPUS}</option>
                              <option value="ANY">{ROOM_REQUIREMENT_LABELS.ANY}</option>
                            </select>
                          </td>
                          <td className="px-2 py-2 text-right">
                            <input
                              type="number"
                              min={0}
                              aria-label={`Số buổi ${row.subjectCode || idx + 1}`}
                              disabled={row.roomRequirement === 'OFF_CAMPUS'}
                              className={`h-7 w-16 rounded border px-2 text-right text-xs disabled:bg-ink-100 disabled:text-ink-400 ${
                                row.roomRequirement !== 'OFF_CAMPUS' && row.requiredSessions <= 0
                                  ? 'border-danger-500 bg-surface'
                                  : 'border-line-200 bg-surface'
                              }`}
                              value={row.requiredSessions}
                              onChange={(e) => updateRowSessions(idx, e.target.value)}
                            />
                          </td>
                          <td className="px-2 py-2 text-center">
                            <button
                              type="button"
                              aria-label={`Xoá dòng ${idx + 1}`}
                              className="rounded p-1 text-ink-400 hover:bg-danger-50 hover:text-danger-600"
                              onClick={() => removeRow(idx)}
                            >
                              <Trash2 className="size-3.5" />
                            </button>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
              <p className="text-2xs text-ink-500">
                * Quy tắc bắt buộc: Mọi môn học phải có <strong>Tên môn</strong> và <strong>Số buổi tại trường &gt; 0</strong> (trừ môn chọn <em>Ngoài trường / Doanh nghiệp</em>). Các trường <em>Mã môn, Học kỳ, Tín chỉ, Thực tập DN, Thi</em> là tùy chọn và tự mặc định nếu file không có.
              </p>
            </div>
          )}
        </DialogBody>

        <DialogFooter>
          <Button variant="outline" onClick={() => handleClose(false)}>
            Huỷ
          </Button>
          {!preview ? (
            <Button
              onClick={() => void handleParseFile()}
              disabled={!selectedFile}
              isLoading={mutations.previewImport.isPending}
            >
              <FileUp className="mr-2 size-4" />
              Đọc &amp; Xem trước CTĐT
            </Button>
          ) : (
            <Button
              onClick={() => void handleConfirm()}
              disabled={invalidRowCount > 0 || rows.length === 0}
              isLoading={mutations.confirmImport.isPending}
            >
              Xác nhận lưu Chương trình đào tạo
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

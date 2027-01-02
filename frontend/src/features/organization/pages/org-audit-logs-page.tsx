import { useQuery } from '@tanstack/react-query'
import { Eye, ScrollText, Search } from 'lucide-react'
import { useState } from 'react'

import { PageContainer } from '@/components/layout/page-container'
import { permissionLabel } from '@/lib/permissions'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { DataTable, TableToolbar, type DataColumn } from '@/components/ui/data-table'
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { PageHeader } from '@/components/ui/page-header'
import { SearchInput } from '@/components/ui/search-input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { ErrorState } from '@/components/ui/states'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { AUDIT_ACTION_LABELS } from '@/features/platform/types'
import { ApiError } from '@/lib/api-error'
import { CACHE_TTL } from '@/lib/cache-config'
import { formatDateTime } from '@/lib/format'
import { api } from '@/services/http'
import type { PageResponse } from '@/types/api'

const PAGE_SIZE = 20

/** Ánh xạ toàn bộ mã hành động kỹ thuật sang ngôn ngữ nghiệp vụ tiếng Việt dễ hiểu. */
const BUSINESS_ACTION_LABELS: Record<string, string> = {
  // Xác thực, tài khoản & tổ chức
  LOGIN_SUCCESS: 'Đăng nhập thành công',
  CREATE_USER: 'Tạo tài khoản nhân sự',
  UPDATE_USER: 'Cập nhật thông tin nhân sự',
  DELETE_USER: 'Xoá tài khoản nhân sự',
  UPDATE_PERMISSION: 'Thay đổi quyền truy cập',
  UPDATE_ORGANIZATION: 'Cập nhật thông tin tổ chức',
  LICENSE_ACTIVATED: 'Kích hoạt bản quyền hệ thống',
  ACCOUNT_CREATED: 'Tạo tài khoản người dùng',
  ACCOUNT_STATUS_CHANGED: 'Thay đổi trạng thái tài khoản',
  ACCOUNT_ROLE_CHANGED: 'Thay đổi vai trò tài khoản',
  ACCOUNT_PASSWORD_RESET: 'Đặt lại mật khẩu tài khoản',
  // Sinh viên
  STUDENT_CREATED: 'Thêm mới hồ sơ sinh viên',
  STUDENT_UPDATED: 'Cập nhật thông tin sinh viên',
  STUDENT_DELETED: 'Xoá hồ sơ sinh viên',
  STUDENT_ACCOUNT_CREATED: 'Cấp tài khoản đăng nhập cho sinh viên',
  // Lớp học & Đào tạo
  CLASS_CREATED: 'Tạo mới lớp học',
  CLASS_UPDATED: 'Cập nhật thông tin lớp học',
  CLASS_DELETED: 'Xoá lớp học',
  CLASS_STUDENT_ADDED: 'Ghi danh sinh viên vào lớp học',
  CLASS_STUDENT_REMOVED: 'Rút sinh viên khỏi lớp học',
  CLASS_SUBJECT_ADDED: 'Thêm môn học vào lớp',
  CLASS_SUBJECT_UPDATED: 'Cập nhật môn học của lớp',
  CLASS_SUBJECT_REMOVED: 'Gỡ môn học khỏi lớp',
  CLASS_CURRICULUM_APPLIED: 'Áp dụng chương trình đào tạo cho lớp',
  CLASS_TEACHER_ASSIGNED: 'Phân công giáo viên giảng dạy',
  CLASS_TEACHER_REASSIGNED: 'Thay đổi giáo viên phụ trách lớp',
  CLASS_CLOSE_REQUESTED: 'Gửi yêu cầu đóng lớp học',
  CLASS_CLOSE_APPROVED: 'Phê duyệt đóng lớp học',
  CLASS_CLOSE_REJECTED: 'Từ chối yêu cầu đóng lớp học',
  CLASS_CANCEL_REQUESTED: 'Gửi yêu cầu huỷ lớp học',
  CLASS_CANCEL_APPROVED: 'Phê duyệt huỷ lớp học',
  CLASS_CANCEL_REJECTED: 'Từ chối yêu cầu huỷ lớp học',
  CURRICULUM_CREATED: 'Tạo mới chương trình đào tạo',
  CURRICULUM_UPDATED: 'Cập nhật chương trình đào tạo',
  CURRICULUM_SUBJECT_ADDED: 'Thêm môn học vào chương trình đào tạo',
  CURRICULUM_SUBJECT_UPDATED: 'Cập nhật môn học trong chương trình đào tạo',
  CURRICULUM_SUBJECT_REMOVED: 'Gỡ môn học khỏi chương trình đào tạo',
  SUBJECT_CATEGORY_CREATED: 'Tạo danh mục ngành / nhóm môn học',
  SUBJECT_CATEGORY_UPDATED: 'Cập nhật danh mục môn học',
  SUBJECT_CREATED: 'Tạo mới môn học',
  SUBJECT_UPDATED: 'Cập nhật thông tin môn học',
  SPECIALTY_CREATED: 'Tạo mới chuyên môn giảng dạy',
  SPECIALTY_UPDATED: 'Cập nhật chuyên môn giảng dạy',
  // Giáo viên
  TEACHER_CREATED: 'Tạo mới hồ sơ giáo viên',
  TEACHER_UPDATED: 'Cập nhật hồ sơ giáo viên',
  TEACHER_STATUS_CHANGED: 'Thay đổi trạng thái giảng dạy của giáo viên',
  TEACHER_SUBJECTS_UPDATED: 'Cập nhật danh sách môn giảng dạy',
  TEACHER_WORKLOAD_DEFAULTS_UPDATED: 'Cập nhật định mức tiết dạy mặc định',
  TEACHER_CONSTRAINT_UPDATED: 'Cập nhật định mức tiết dạy riêng',
  // Cơ cấu tổ chức & nhân sự
  DEPARTMENT_CREATED: 'Tạo mới phòng ban',
  DEPARTMENT_UPDATED: 'Cập nhật thông tin phòng ban',
  DEPARTMENT_DELETED: 'Xoá phòng ban',
  DEPARTMENT_MODULES_CHANGED: 'Điều chỉnh phân hệ sử dụng của phòng ban',
  POSITION_CREATED: 'Tạo mới chức vụ',
  POSITION_UPDATED: 'Cập nhật chức vụ và quyền hạn',
  POSITION_CLONED: 'Sao chép cấu hình chức vụ',
  POSITION_DELETED: 'Xoá chức vụ',
  MEMBER_APPOINTED: 'Bổ nhiệm nhân sự vào phòng ban',
  MEMBER_POSITIONS_CHANGED: 'Thay đổi chức vụ và quyền hạn nhân sự',
  MEMBER_REMOVED: 'Gỡ nhân sự khỏi phòng ban',
  MEMBER_PASSWORD_RESET: 'Đặt lại mật khẩu cho nhân sự',
  // Quy trình phê duyệt & Uỷ quyền
  RESIGNATION_REQUESTED: 'Gửi đơn xin nghỉ việc',
  RESIGNATION_APPROVED: 'Phê duyệt đơn nghỉ việc',
  RESIGNATION_REJECTED: 'Từ chối đơn nghỉ việc',
  TRANSFER_REQUESTED: 'Tạo yêu cầu điều chuyển phòng ban',
  TRANSFER_APPROVED: 'Phê duyệt bước điều chuyển phòng ban',
  TRANSFER_REJECTED: 'Từ chối yêu cầu điều chuyển phòng ban',
  TRANSFER_CANCELLED: 'Huỷ yêu cầu điều chuyển phòng ban',
  DELEGATION_CREATED: 'Cấp quyền uỷ quyền quản trị',
  DELEGATION_UPDATED: 'Cập nhật phạm vi uỷ quyền',
  DELEGATION_REVOKED: 'Thu hồi quyền uỷ quyền',
}

const ACTION_FILTER_OPTIONS = Object.entries(BUSINESS_ACTION_LABELS).map(([code, label]) => ({
  code,
  label,
}))

const FIELD_LABELS: Record<string, string> = {
  studentCode: 'Mã sinh viên',
  fullName: 'Họ và tên',
  email: 'Email',
  phone: 'Số điện thoại',
  dateOfBirth: 'Ngày sinh',
  status: 'Trạng thái',
  username: 'Tài khoản đăng nhập',
  classCode: 'Mã lớp học',
  name: 'Tên hiển thị',
  code: 'Mã định danh',
  academicYear: 'Năm học',
  curriculumId: 'Chương trình đào tạo',
  curriculumCode: 'Mã chương trình',
  subjectCode: 'Mã môn học',
  subjectName: 'Tên môn học',
  reason: 'Lý do',
  teachingStatus: 'Trạng thái giảng dạy',
  contractType: 'Loại hợp đồng',
  departmentName: 'Phòng ban',
  toDepartmentId: 'Phòng ban đích',
  permissions: 'Danh sách quyền',
  moduleCodes: 'Các phân hệ được bật',
  licenseId: 'Mã bản quyền',
  orgName: 'Tên tổ chức',
}

const VALUE_LABELS: Record<string, string> = {
  active: 'Đang hoạt động',
  inactive: 'Ngừng hoạt động',
  suspended: 'Tạm đình chỉ',
  disabled: 'Đã vô hiệu hoá',
  CHUA_BAT_DAU: 'Chưa bắt đầu',
  DANG_DIEN_RA: 'Đang diễn ra',
  DA_KET_THUC: 'Đã kết thúc',
  DA_HUY: 'Đã huỷ',
  DANG_DAY: 'Đang dạy',
  TAM_NGHI: 'Tạm nghỉ',
  NGHI_VIEC: 'Nghỉ việc',
  CO_HUU: 'Cơ hữu',
  THINH_GIANG: 'Thỉnh giảng',
}

function actionLabel(code: string): string {
  if (BUSINESS_ACTION_LABELS[code]) return BUSINESS_ACTION_LABELS[code]
  if (AUDIT_ACTION_LABELS[code]) return AUDIT_ACTION_LABELS[code]
  return 'Thao tác nghiệp vụ hệ thống'
}

interface PeopleAuditItem {
  id: string
  action: string
  actorUserId: string | null
  actorName: string | null
  targetId: string | null
  details: unknown
  createdAt: string
}

interface IdentityAuditRaw {
  id: string
  created_at?: string
  createdAt?: string
  action: string
  actor_username?: string | null
  actorUsername?: string | null
  target_type?: string | null
  target_id?: string | null
  target_name?: string | null
  description?: string | null
  old_value?: string | null
  new_value?: string | null
}

function unwrapPage<T>(raw: unknown): PageResponse<T> {
  if (raw && typeof raw === 'object' && 'data' in raw && (raw as { data?: unknown }).data) {
    return (raw as { data: PageResponse<T> }).data
  }
  return raw as PageResponse<T>
}

function asRecord(val: unknown): Record<string, unknown> | null {
  if (val && typeof val === 'object' && !Array.isArray(val)) {
    return val as Record<string, unknown>
  }
  if (typeof val === 'string') {
    try {
      const parsed = JSON.parse(val)
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        return parsed as Record<string, unknown>
      }
    } catch {
      return null
    }
  }
  return null
}

function formatReadableValue(val: unknown): string {
  if (val == null || val === '') return 'Không có'
  if (typeof val === 'boolean') return val ? 'Có' : 'Không'
  if (Array.isArray(val)) {
    if (val.length === 0) return 'Trống'
    if (val.every((item) => typeof item === 'string')) {
      return val.map((item) => permissionLabel(item)).join(', ')
    }
    return `${val.length} mục`
  }
  const str = String(val)
  return VALUE_LABELS[str] ?? str
}

function extractTargetSummary(row: PeopleAuditItem): string {
  const rec = asRecord(row.details)
  const source = asRecord(rec?.after) ?? rec
  if (source) {
    const labelParts = [
      source.fullName,
      source.name,
      source.studentCode,
      source.classCode,
      source.subjectCode,
      source.username,
      source.licenseId,
    ]
      .filter((v) => typeof v === 'string' && v.trim().length > 0)
      .slice(0, 2)
    if (labelParts.length > 0) return labelParts.join(' · ')
  }
  if (row.targetId && row.targetId.length > 12) {
    return `Hồ sơ #${row.targetId.slice(0, 8)}`
  }
  return row.targetId || 'Dữ liệu tổ chức'
}

function extractSummaryNote(details: unknown): string {
  const rec = asRecord(details)
  if (!rec) {
    return typeof details === 'string' && details.trim() ? details : 'Đã ghi nhận thay đổi'
  }
  if (rec.before && rec.after) {
    return 'Có thay đổi thông tin (nhấn Xem chi tiết để đối chiếu)'
  }
  if (typeof rec.reason === 'string' && rec.reason.trim()) {
    return `Lý do: ${rec.reason}`
  }
  const keys = Object.keys(rec).filter((k) => FIELD_LABELS[k])
  if (keys.length > 0) {
    return keys
      .slice(0, 2)
      .map((k) => `${FIELD_LABELS[k]}: ${formatReadableValue(rec[k])}`)
      .join(' · ')
  }
  return 'Đã ghi nhận thao tác thành công'
}

function renderKeyValueRows(obj: Record<string, unknown> | null) {
  if (!obj) {
    return <p className="text-xs text-ink-500">Không có thông tin chi tiết bổ sung.</p>
  }
  const entries = Object.entries(obj).filter(
    ([k, v]) => v != null && k !== 'id' && k !== 'orgId' && k !== 'password' && k !== 'temporaryPassword',
  )
  if (entries.length === 0) {
    return <p className="text-xs text-ink-500">Không có trường dữ liệu thay đổi.</p>
  }
  return (
    <dl className="divide-y divide-line rounded-md border border-line bg-surface">
      {entries.map(([key, val]) => (
        <div key={key} className="grid grid-cols-3 gap-2 px-3 py-2 text-xs">
          <dt className="font-medium text-ink-600">{FIELD_LABELS[key] ?? 'Thông tin liên quan'}</dt>
          <dd className="col-span-2 text-ink-900">{formatReadableValue(val)}</dd>
        </div>
      ))}
    </dl>
  )
}

export function OrgAuditLogsPage() {
  const [tab, setTab] = useState<'operations' | 'identity'>('operations')
  const [opsPage, setOpsPage] = useState(1)
  const [opsAction, setOpsAction] = useState('all')
  const [idPage, setIdPage] = useState(1)
  const [keyword, setKeyword] = useState('')
  const [appliedKeyword, setAppliedKeyword] = useState('')
  const [selectedOps, setSelectedOps] = useState<PeopleAuditItem | null>(null)
  const [selectedIdentity, setSelectedIdentity] = useState<IdentityAuditRaw | null>(null)

  const opsQuery = useQuery({
    queryKey: ['org-audit-logs', 'people', opsPage, opsAction],
    staleTime: CACHE_TTL.REALTIME,
    queryFn: async () => {
      const { data } = await api.get('/api/audit-logs', {
        params: {
          page: opsPage,
          size: PAGE_SIZE,
          action: opsAction !== 'all' ? opsAction : undefined,
        },
      })
      return unwrapPage<PeopleAuditItem>(data)
    },
  })

  const idQuery = useQuery({
    queryKey: ['org-audit-logs', 'identity', idPage, appliedKeyword],
    staleTime: CACHE_TTL.REALTIME,
    queryFn: async () => {
      const { data } = await api.get('/api/v1/organizations/audit-logs', {
        params: {
          page: idPage,
          size: PAGE_SIZE,
          keyword: appliedKeyword || undefined,
        },
      })
      return unwrapPage<IdentityAuditRaw>(data)
    },
  })

  const opsColumns: DataColumn<PeopleAuditItem>[] = [
    {
      id: 'createdAt',
      header: 'Thời gian',
      width: '165px',
      cell: (row) => <span className="tabular text-xs text-ink-600">{formatDateTime(row.createdAt)}</span>,
    },
    {
      id: 'actor',
      header: 'Người thực hiện',
      cell: (row) => (
        <span className="text-sm font-medium text-ink-800">{row.actorName || 'Hệ thống tự động'}</span>
      ),
    },
    {
      id: 'action',
      header: 'Hành động',
      cell: (row) => <Badge tone="info">{actionLabel(row.action)}</Badge>,
    },
    {
      id: 'target',
      header: 'Đối tượng tác động',
      hideBelow: 'sm',
      cell: (row) => <span className="text-sm text-ink-700">{extractTargetSummary(row)}</span>,
    },
    {
      id: 'summary',
      header: 'Nội dung tóm tắt',
      hideBelow: 'lg',
      cell: (row) => <span className="line-clamp-2 text-xs text-ink-500">{extractSummaryNote(row.details)}</span>,
    },
    {
      id: 'result',
      header: 'Kết quả',
      hideBelow: 'md',
      cell: () => (
        <Badge tone="success" size="sm" dot>
          Thành công
        </Badge>
      ),
    },
    {
      id: 'detailBtn',
      header: '',
      align: 'right',
      cell: (row) => (
        <Button variant="ghost" size="sm" onClick={() => setSelectedOps(row)}>
          <Eye className="size-3.5" aria-hidden="true" />
          Chi tiết
        </Button>
      ),
    },
  ]

  const idColumns: DataColumn<IdentityAuditRaw>[] = [
    {
      id: 'createdAt',
      header: 'Thời gian',
      width: '165px',
      cell: (row) => (
        <span className="tabular text-xs text-ink-600">
          {formatDateTime(row.created_at ?? row.createdAt ?? null)}
        </span>
      ),
    },
    {
      id: 'actor',
      header: 'Người thực hiện',
      cell: (row) => (
        <span className="text-sm font-medium text-ink-800">
          {row.actor_username ?? row.actorUsername ?? 'Kỹ sư triển khai / Hệ thống'}
        </span>
      ),
    },
    {
      id: 'action',
      header: 'Hành động',
      cell: (row) => <Badge tone="neutral">{actionLabel(row.action)}</Badge>,
    },
    {
      id: 'target',
      header: 'Đối tượng tác động',
      hideBelow: 'sm',
      cell: (row) => (
        <span className="text-sm text-ink-800">
          {row.target_name || (row.target_type === 'ORGANIZATION_LICENSE' ? 'Bản quyền tổ chức' : 'Tài khoản hệ thống')}
        </span>
      ),
    },
    {
      id: 'result',
      header: 'Kết quả',
      hideBelow: 'md',
      cell: () => (
        <Badge tone="success" size="sm" dot>
          Thành công
        </Badge>
      ),
    },
    {
      id: 'detailBtn',
      header: '',
      align: 'right',
      cell: (row) => (
        <Button variant="ghost" size="sm" onClick={() => setSelectedIdentity(row)}>
          <Eye className="size-3.5" aria-hidden="true" />
          Chi tiết
        </Button>
      ),
    },
  ]

  const selectedOpsRecord = selectedOps ? asRecord(selectedOps.details) : null
  const beforeData = selectedOpsRecord ? asRecord(selectedOpsRecord.before) : null
  const afterData = selectedOpsRecord ? asRecord(selectedOpsRecord.after) : null

  return (
    <PageContainer>
      <PageHeader
        eyebrow="Tổ chức · Nhật ký"
        title="Nhật ký tổ chức"
        description="Theo dõi lịch sử hoạt động nghiệp vụ, phân quyền, tài khoản và bản quyền bằng ngôn ngữ nghiệp vụ tiếng Việt."
        meta={
          <Badge tone="info" dot>
            Chỉ đọc · Lưu trữ toàn vẹn theo tổ chức
          </Badge>
        }
      />

      <Tabs value={tab} onValueChange={(v) => setTab(v as 'operations' | 'identity')} className="mt-5">
        <TabsList>
          <TabsTrigger value="operations">
            Nhật ký nghiệp vụ ({opsQuery.data?.total ?? 0})
          </TabsTrigger>
          <TabsTrigger value="identity">
            Tài khoản & Bản quyền ({idQuery.data?.total ?? 0})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="operations" className="mt-4">
          <div className="overflow-hidden rounded-lg border border-line bg-surface shadow-xs">
            <TableToolbar
              actions={
                opsAction !== 'all' ? (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setOpsAction('all')
                      setOpsPage(1)
                    }}
                  >
                    Xoá bộ lọc
                  </Button>
                ) : null
              }
            >
              <Select
                value={opsAction}
                onValueChange={(value) => {
                  setOpsAction(value)
                  setOpsPage(1)
                }}
              >
                <SelectTrigger className="sm:w-80" aria-label="Lọc theo hành động nghiệp vụ">
                  <SelectValue placeholder="Tất cả hoạt động nghiệp vụ" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Tất cả hoạt động nghiệp vụ</SelectItem>
                  {ACTION_FILTER_OPTIONS.map((opt) => (
                    <SelectItem key={opt.code} value={opt.code}>
                      {opt.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </TableToolbar>

            <DataTable
              columns={opsColumns}
              data={opsQuery.data?.items ?? []}
              rowKey={(row) => row.id}
              isLoading={opsQuery.isLoading}
              error={
                opsQuery.isError ? (
                  <ErrorState
                    title="Không tải được nhật ký nghiệp vụ"
                    description={ApiError.from(opsQuery.error).message}
                    onRetry={() => void opsQuery.refetch()}
                  />
                ) : undefined
              }
              empty={
                <div className="flex flex-col items-center gap-2 py-10 text-sm text-ink-500">
                  <ScrollText className="size-5 text-ink-300" aria-hidden="true" />
                  Chưa có bản ghi nhật ký phù hợp.
                </div>
              }
              serverPagination={{
                page: opsPage,
                size: PAGE_SIZE,
                total: opsQuery.data?.total ?? 0,
                onPageChange: setOpsPage,
              }}
            />
          </div>
        </TabsContent>

        <TabsContent value="identity" className="mt-4">
          <div className="overflow-hidden rounded-lg border border-line bg-surface shadow-xs">
            <TableToolbar
              actions={
                appliedKeyword ? (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setKeyword('')
                      setAppliedKeyword('')
                      setIdPage(1)
                    }}
                  >
                    Xoá bộ lọc
                  </Button>
                ) : null
              }
            >
              <SearchInput
                value={keyword}
                onValueChange={setKeyword}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    setAppliedKeyword(keyword.trim())
                    setIdPage(1)
                  }
                }}
                placeholder="Tìm theo tên tài khoản hoặc đối tượng…"
                aria-label="Tìm nhật ký tài khoản"
              />
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setAppliedKeyword(keyword.trim())
                  setIdPage(1)
                }}
              >
                <Search aria-hidden="true" />
                Tìm
              </Button>
            </TableToolbar>

            <DataTable
              columns={idColumns}
              data={idQuery.data?.items ?? []}
              rowKey={(row) => row.id}
              isLoading={idQuery.isLoading}
              error={
                idQuery.isError ? (
                  <ErrorState
                    title="Không tải được nhật ký tài khoản & bản quyền"
                    description={ApiError.from(idQuery.error).message}
                    onRetry={() => void idQuery.refetch()}
                  />
                ) : undefined
              }
              empty={
                <div className="flex flex-col items-center gap-2 py-10 text-sm text-ink-500">
                  <ScrollText className="size-5 text-ink-300" aria-hidden="true" />
                  Chưa có bản ghi nhật ký tài khoản.
                </div>
              }
              serverPagination={{
                page: idPage,
                size: PAGE_SIZE,
                total: idQuery.data?.total ?? 0,
                onPageChange: setIdPage,
              }}
            />
          </div>
        </TabsContent>
      </Tabs>

      {/* Dialog xem chi tiết thay đổi nhật ký nghiệp vụ */}
      <Dialog open={Boolean(selectedOps)} onOpenChange={(open) => !open && setSelectedOps(null)}>
        <DialogContent size="lg">
          <DialogHeader>
            <DialogTitle>{selectedOps ? actionLabel(selectedOps.action) : ''}</DialogTitle>
            <DialogDescription>
              Thực hiện bởi {selectedOps?.actorName || 'Hệ thống tự động'} lúc{' '}
              {formatDateTime(selectedOps?.createdAt)}
            </DialogDescription>
          </DialogHeader>
          <DialogBody className="space-y-4">
            <div className="grid gap-3 rounded-md border border-line bg-ink-50/50 p-3 text-xs sm:grid-cols-2">
              <div>
                <p className="text-ink-500">Đối tượng bị tác động</p>
                <p className="mt-0.5 font-medium text-ink-900">
                  {selectedOps ? extractTargetSummary(selectedOps) : '—'}
                </p>
              </div>
              <div>
                <p className="text-ink-500">Kết quả thực hiện</p>
                <p className="mt-0.5 font-medium text-success-600">Thành công</p>
              </div>
            </div>

            {beforeData || afterData ? (
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <p className="mb-1.5 text-xs font-semibold text-ink-700">Thông tin trước thay đổi</p>
                  {renderKeyValueRows(beforeData)}
                </div>
                <div>
                  <p className="mb-1.5 text-xs font-semibold text-ink-700">Thông tin sau thay đổi</p>
                  {renderKeyValueRows(afterData)}
                </div>
              </div>
            ) : (
              <div>
                <p className="mb-1.5 text-xs font-semibold text-ink-700">Chi tiết dữ liệu ghi nhận</p>
                {renderKeyValueRows(selectedOpsRecord)}
              </div>
            )}
          </DialogBody>
          <DialogFooter>
            <Button variant="outline" onClick={() => setSelectedOps(null)}>
              Đóng
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Dialog xem chi tiết nhật ký tài khoản & bản quyền */}
      <Dialog
        open={Boolean(selectedIdentity)}
        onOpenChange={(open) => !open && setSelectedIdentity(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{selectedIdentity ? actionLabel(selectedIdentity.action) : ''}</DialogTitle>
            <DialogDescription>
              Thực hiện bởi{' '}
              {selectedIdentity?.actor_username ?? selectedIdentity?.actorUsername ?? 'Kỹ sư triển khai / Hệ thống'}{' '}
              lúc {formatDateTime(selectedIdentity?.created_at ?? selectedIdentity?.createdAt ?? null)}
            </DialogDescription>
          </DialogHeader>
          <DialogBody className="space-y-3 text-sm">
            <div>
              <p className="text-xs text-ink-500">Đối tượng</p>
              <p className="font-medium text-ink-900">
                {selectedIdentity?.target_name || 'Bản quyền / Tài khoản tổ chức'}
              </p>
            </div>
            <div>
              <p className="text-xs text-ink-500">Mô tả</p>
              <p className="text-ink-800">{selectedIdentity?.description || 'Đã ghi nhận thay đổi hợp lệ.'}</p>
            </div>
            {selectedIdentity?.old_value || selectedIdentity?.new_value ? (
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="rounded-md border border-line p-2.5 text-xs">
                  <p className="font-semibold text-ink-600">Trước thay đổi</p>
                  <p className="mt-1 text-ink-800">{selectedIdentity.old_value || 'Không có'}</p>
                </div>
                <div className="rounded-md border border-line p-2.5 text-xs">
                  <p className="font-semibold text-ink-600">Sau thay đổi</p>
                  <p className="mt-1 text-ink-800">{selectedIdentity.new_value || 'Không có'}</p>
                </div>
              </div>
            ) : null}
          </DialogBody>
          <DialogFooter>
            <Button variant="outline" onClick={() => setSelectedIdentity(null)}>
              Đóng
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </PageContainer>
  )
}

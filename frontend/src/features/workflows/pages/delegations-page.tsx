import { Ban, FileBadge, Plus } from 'lucide-react'
import { useMemo, useState } from 'react'
import { toast } from 'sonner'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { CheckboxRow } from '@/components/ui/checkbox'
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Alert, EmptyState } from '@/components/ui/feedback'
import { Field, Input, Textarea } from '@/components/ui/input'
import { PageHeader } from '@/components/ui/page-header'
import { SearchInput } from '@/components/ui/search-input'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { ErrorState } from '@/components/ui/states'
import { PageContainer } from '@/components/layout/page-container'
import { usePermission } from '@/features/auth/hooks'
import { DepartmentEmployeeSelect } from '@/features/organization/components/department-employee-select'
import { permissionLabel } from '@/lib/permissions'
import {
  useDelegationMutations,
  useDelegations,
  useMyDelegations,
  usePermissionCatalog,
} from '@/features/workflows/hooks'
import type { Delegation } from '@/features/workflows/types'
import { DELEGATION_STATUS_LABELS } from '@/features/workflows/types'
import { ApiError } from '@/lib/api-error'
import { formatDateTime } from '@/lib/format'

function toLocalInput(iso: string | null | undefined): string {
  return iso ? iso.slice(0, 16) : ''
}

function toIso(value: string): string | undefined {
  if (!value) return undefined
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? undefined : date.toISOString()
}

export function DelegationsPage() {
  const { isOwner, session } = usePermission()
  const catalog = usePermissionCatalog()
  const delegations = useDelegations(false, isOwner)
  const mine = useMyDelegations()
  const delegationMutations = useDelegationMutations()

  const [activeOnly, setActiveOnly] = useState(false)
  const [permissionSearch, setPermissionSearch] = useState('')
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<Delegation | null>(null)
  const [delegateDeptId, setDelegateDeptId] = useState('')
  const [delegateId, setDelegateId] = useState('')
  const [selected, setSelected] = useState<string[]>([])
  const [effectiveFrom, setEffectiveFrom] = useState('')
  const [effectiveTo, setEffectiveTo] = useState('')
  const [reason, setReason] = useState('')
  const [formError, setFormError] = useState<string>()

  const [revokeTarget, setRevokeTarget] = useState<Delegation | null>(null)
  const [revokeReason, setRevokeReason] = useState('')

  const rows = useMemo(() => {
    const list = delegations.data ?? []
    return activeOnly ? list.filter((item) => item.active) : list
  }, [delegations.data, activeOnly])

  const permissionOptions = useMemo(() => {
    const term = permissionSearch.trim().toLowerCase()
    return (catalog.data ?? []).filter(
      (permission) =>
        !term ||
        permissionLabel(permission.code, permission.description).toLowerCase().includes(term) ||
        permission.code.toLowerCase().includes(term) ||
        permission.description.toLowerCase().includes(term),
    )
  }, [catalog.data, permissionSearch])

  const openCreate = () => {
    setEditing(null)
    setDelegateDeptId('')
    setDelegateId('')
    setSelected([])
    setEffectiveFrom('')
    setEffectiveTo('')
    setReason('')
    setFormError(undefined)
    setPermissionSearch('')
    setFormOpen(true)
  }

  const openEdit = (delegation: Delegation) => {
    setEditing(delegation)
    setDelegateId(delegation.delegateId)
    setSelected(delegation.permissions)
    setEffectiveFrom(toLocalInput(delegation.effectiveFrom))
    setEffectiveTo(toLocalInput(delegation.effectiveTo))
    setReason(delegation.reason ?? '')
    setFormError(undefined)
    setPermissionSearch('')
    setFormOpen(true)
  }

  const togglePermission = (code: string) => {
    setSelected((current) =>
      current.includes(code) ? current.filter((item) => item !== code) : [...current, code],
    )
    setFormError(undefined)
  }

  const submit = () => {
    if (!editing && !delegateId) return setFormError('Chọn nhân sự nhận uỷ quyền.')
    if (selected.length === 0) return setFormError('Chọn ít nhất một quyền uỷ quyền.')
    if (effectiveFrom && effectiveTo && new Date(effectiveFrom) > new Date(effectiveTo)) {
      return setFormError('Thời điểm bắt đầu phải trước thời điểm kết thúc.')
    }
    const payload = {
      delegateId,
      permissions: selected,
      effectiveFrom: toIso(effectiveFrom),
      effectiveTo: toIso(effectiveTo),
      reason: reason.trim() || undefined,
    }
    if (editing) {
      delegationMutations.update.mutate(
        { id: editing.id, input: payload },
        {
          onSuccess: () => {
            toast.success('Đã cập nhật uỷ quyền')
            setFormOpen(false)
          },
          onError: (error) => setFormError(ApiError.from(error).message),
        },
      )
    } else {
      delegationMutations.create.mutate(payload, {
        onSuccess: () => {
          toast.success('Đã tạo uỷ quyền')
          setFormOpen(false)
        },
        onError: (error) => setFormError(ApiError.from(error).message),
      })
    }
  }

  return (
    <PageContainer>
      <PageHeader
        eyebrow="Tổ chức · Quản trị"
        title="Uỷ quyền"
        description="Chủ tổ chức uỷ quyền từng quyền có thời hạn cho nhân sự đang hoạt động."
        actions={
          isOwner ? (
            <Button size="sm" onClick={openCreate}>
              <Plus aria-hidden="true" />
              Tạo uỷ quyền
            </Button>
          ) : null
        }
        meta={
          <span className="text-xs text-ink-400">
            Uỷ quyền chỉ áp dụng phạm vi ORGANIZATION và chỉ giao được quyền Chủ tổ chức đang có.
          </span>
        }
      />

      {!isOwner ? (
        <Alert tone="info" className="mt-5" title="Chế độ chỉ xem">
          Chỉ Chủ tổ chức quản lý uỷ quyền. Bạn xem được các uỷ quyền đang nhận tại tab “Của tôi”.
        </Alert>
      ) : null}

      <Tabs defaultValue={isOwner ? 'delegations' : 'mine'} className="mt-5">
        <TabsList variant="underline">
          {isOwner ? (
            <TabsTrigger variant="underline" value="delegations">
              Uỷ quyền ({rows.length})
            </TabsTrigger>
          ) : null}
          <TabsTrigger variant="underline" value="mine">
            Của tôi ({mine.data?.length ?? 0})
          </TabsTrigger>
        </TabsList>

        {isOwner ? (
          <TabsContent value="delegations" className="mt-4">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <label className="flex items-center gap-2 text-sm text-ink-600">
                <input
                  type="checkbox"
                  checked={activeOnly}
                  onChange={(event) => setActiveOnly(event.target.checked)}
                />
                Chỉ hiện uỷ quyền đang hiệu lực
              </label>
            </div>
            {delegations.isError ? (
              <ErrorState
                title="Không tải được uỷ quyền"
                description={ApiError.from(delegations.error).message}
                onRetry={() => void delegations.refetch()}
              />
            ) : rows.length === 0 ? (
              <EmptyState
                icon={<FileBadge className="size-5" aria-hidden="true" />}
                title="Chưa có uỷ quyền"
                description="Bổ nhiệm Tổng quản lý trước, sau đó tạo uỷ quyền với tập quyền và thời hạn cụ thể."
              />
            ) : (
              <div className="flex flex-col gap-3">
                {rows.map((delegation) => (
                  <Card key={delegation.id}>
                    <CardHeader className="pb-2">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <CardTitle className="text-base">
                            {delegation.delegateName || delegation.delegateUsername}
                          </CardTitle>
                          <p className="mt-0.5 text-xs text-ink-500">
                            {delegation.delegateDepartmentName || '—'} · từ{' '}
                            {formatDateTime(delegation.effectiveFrom)}
                            {delegation.effectiveTo
                              ? ` → ${formatDateTime(delegation.effectiveTo)}`
                              : ' · không đặt hạn'}
                          </p>
                        </div>
                        <Badge tone={delegation.active ? 'success' : 'neutral'} dot>
                          {DELEGATION_STATUS_LABELS[delegation.status] ?? delegation.status}
                        </Badge>
                      </div>
                    </CardHeader>
                    <CardContent className="flex flex-col gap-3 pt-1">
                      <div className="flex flex-wrap gap-1.5">
                        {delegation.permissions.map((permission) => (
                          <Badge key={permission} tone="outline" size="sm">
                            {permissionLabel(permission)}
                          </Badge>
                        ))}
                      </div>
                      {delegation.reason ? (
                        <p className="text-sm text-ink-600">{delegation.reason}</p>
                      ) : null}
                      {delegation.revokedReason ? (
                        <p className="text-xs text-ink-400">
                          Thu hồi: {delegation.revokedReason}
                        </p>
                      ) : null}
                      {delegation.active ? (
                        <div className="flex flex-wrap justify-end gap-2">
                          <Button variant="outline" size="sm" onClick={() => openEdit(delegation)}>
                            Điều chỉnh
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => {
                              setRevokeTarget(delegation)
                              setRevokeReason('')
                            }}
                          >
                            <Ban aria-hidden="true" />
                            Thu hồi
                          </Button>
                        </div>
                      ) : null}
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>
        ) : null}

        <TabsContent value="mine" className="mt-4">
          {mine.isError ? (
            <ErrorState
              title="Không tải được uỷ quyền của bạn"
              description={ApiError.from(mine.error).message}
              onRetry={() => void mine.refetch()}
            />
          ) : (mine.data ?? []).length === 0 ? (
            <EmptyState
              icon={<FileBadge className="size-5" aria-hidden="true" />}
              title="Bạn chưa nhận uỷ quyền nào"
              description="Khi Chủ tổ chức uỷ quyền, tập quyền và thời hạn sẽ hiển thị tại đây."
            />
          ) : (
            <div className="flex flex-col gap-3">
              {(mine.data ?? []).map((delegation) => (
                <Card key={delegation.id}>
                  <CardContent className="py-4">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <p className="text-sm text-ink-700">
                        Từ {delegation.delegatorName} · {formatDateTime(delegation.effectiveFrom)}
                        {delegation.effectiveTo
                          ? ` → ${formatDateTime(delegation.effectiveTo)}`
                          : ' · không đặt hạn'}
                      </p>
                      <Badge tone={delegation.active ? 'success' : 'neutral'} dot>
                        {DELEGATION_STATUS_LABELS[delegation.status] ?? delegation.status}
                      </Badge>
                    </div>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {delegation.permissions.map((permission) => (
                        <Badge key={permission} tone="brand" size="sm">
                          {permissionLabel(permission)}
                        </Badge>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>
      </Tabs>

      <Dialog
        open={formOpen}
        onOpenChange={(open) => {
          setFormOpen(open)
          if (!open) setFormError(undefined)
        }}
      >
        <DialogContent size="lg">
          <DialogHeader>
            <DialogTitle>{editing ? 'Điều chỉnh uỷ quyền' : 'Tạo uỷ quyền'}</DialogTitle>
            <DialogDescription>
              Người nhận phải là nhân sự đang hoạt động. Chỉ chọn được quyền Chủ tổ chức đang giữ.
            </DialogDescription>
          </DialogHeader>
          <DialogBody className="flex flex-col gap-4">
            {editing ? (
              <Field label="Nhân sự nhận uỷ quyền">
                <Input
                  disabled
                  value={editing.delegateName || editing.delegateUsername || editing.delegateId}
                />
              </Field>
            ) : (
              <DepartmentEmployeeSelect
                label="Nhân sự nhận uỷ quyền"
                required
                departmentId={delegateDeptId}
                onDepartmentChange={setDelegateDeptId}
                value={delegateId}
                onChange={(val) => {
                  setDelegateId(val)
                  setFormError(undefined)
                }}
                excludeUserId={session?.user.id}
              />
            )}

            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Hiệu lực từ" hint="Bỏ trống = ngay khi lưu.">
                <Input
                  type="datetime-local"
                  value={effectiveFrom}
                  onChange={(event) => setEffectiveFrom(event.target.value)}
                />
              </Field>
              <Field label="Hiệu lực đến" hint="Bỏ trống = không đặt hạn.">
                <Input
                  type="datetime-local"
                  value={effectiveTo}
                  onChange={(event) => setEffectiveTo(event.target.value)}
                />
              </Field>
            </div>

            <Field label="Lý do" hint="Tối đa 1000 ký tự.">
              <Textarea
                rows={2}
                value={reason}
                maxLength={1000}
                onChange={(event) => setReason(event.target.value)}
              />
            </Field>

            <div>
              <p className="mb-2 text-sm font-medium text-ink-700">
                Quyền uỷ quyền ({selected.length} đã chọn)
              </p>
              <SearchInput
                value={permissionSearch}
                onValueChange={setPermissionSearch}
                placeholder="Tìm mã hoặc mô tả quyền…"
                aria-label="Tìm quyền"
              />
              <div className="mems-scroll mt-2 max-h-52 overflow-y-auto rounded-md border border-line p-3">
                {catalog.isLoading ? (
                  <p className="text-sm text-ink-500">Đang tải danh mục quyền…</p>
                ) : permissionOptions.length === 0 ? (
                  <p className="text-sm text-ink-500">Không có quyền khớp từ khoá.</p>
                ) : (
                  <div className="grid gap-2 sm:grid-cols-2">
                    {permissionOptions.map((permission) => (
                      <CheckboxRow
                        key={permission.code}
                        id={`delegation-perm-${permission.code}`}
                        label={permissionLabel(permission.code, permission.description)}
                        checked={selected.includes(permission.code)}
                        onCheckedChange={() => togglePermission(permission.code)}
                      />
                    ))}
                  </div>
                )}
              </div>
              {selected.length > 0 ? (
                <div className="mems-scroll mt-2 flex max-h-24 flex-wrap gap-1.5 overflow-y-auto rounded-md border border-line bg-surface-muted p-2">
                  {selected.map((code) => (
                    <Badge key={code} tone="brand" size="sm" className="gap-1 pr-1">
                      <span>{permissionLabel(code)}</span>
                      <button
                        type="button"
                        onClick={() => togglePermission(code)}
                        className="rounded-full px-1 text-jade-800 hover:bg-jade-100 focus-visible:outline-2 focus-visible:outline-jade-600"
                        aria-label={`Bỏ chọn ${permissionLabel(code)}`}
                      >
                        ×
                      </button>
                    </Badge>
                  ))}
                </div>
              ) : null}
            </div>

            {formError ? (
              <p className="text-xs font-medium text-danger-500" role="alert">
                {formError}
              </p>
            ) : null}
          </DialogBody>
          <DialogFooter>
            <Button variant="outline" onClick={() => setFormOpen(false)}>
              Huỷ
            </Button>
            <Button
              onClick={submit}
              isLoading={delegationMutations.create.isPending || delegationMutations.update.isPending}
            >
              {editing ? 'Lưu thay đổi' : 'Tạo uỷ quyền'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog
        open={Boolean(revokeTarget)}
        onOpenChange={(open) => {
          if (!open) setRevokeTarget(null)
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Thu hồi uỷ quyền</DialogTitle>
            <DialogDescription>
              {revokeTarget
                ? `${revokeTarget.delegateName || revokeTarget.delegateUsername} sẽ mất các quyền được uỷ quyền ngay lập tức.`
                : ''}
            </DialogDescription>
          </DialogHeader>
          <DialogBody>
            <Field label="Lý do thu hồi" required>
              <Textarea
                rows={3}
                value={revokeReason}
                maxLength={1000}
                onChange={(event) => setRevokeReason(event.target.value)}
              />
            </Field>
          </DialogBody>
          <DialogFooter>
            <Button variant="outline" onClick={() => setRevokeTarget(null)}>
              Huỷ
            </Button>
            <Button
              variant="danger"
              isLoading={delegationMutations.revoke.isPending}
              onClick={() => {
                if (!revokeTarget) return
                if (!revokeReason.trim()) {
                  toast.error('Cần nêu lý do thu hồi.')
                  return
                }
                delegationMutations.revoke.mutate(
                  { id: revokeTarget.id, reason: revokeReason.trim() },
                  {
                    onSuccess: () => {
                      toast.success('Đã thu hồi uỷ quyền')
                      setRevokeTarget(null)
                    },
                    onError: (error) => toast.error(ApiError.from(error).message),
                  },
                )
              }}
            >
              Thu hồi
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </PageContainer>
  )
}

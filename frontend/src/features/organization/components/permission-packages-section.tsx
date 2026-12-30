import { Copy, Package, Plus, Power } from 'lucide-react'
import { useMemo, useState } from 'react'
import { toast } from 'sonner'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { CheckboxRow } from '@/components/ui/checkbox'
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
import { Alert, EmptyState } from '@/components/ui/feedback'
import { Field, Input, Textarea } from '@/components/ui/input'
import { SearchInput } from '@/components/ui/search-input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { usePermission } from '@/features/auth/hooks'
import {
  usePermissionCatalog,
  usePermissionPackageMutations,
  usePermissionPackages,
} from '@/features/workflows/hooks'
import type { PermissionBundle, PermissionPackageInput } from '@/features/workflows/types'
import { ApiError } from '@/lib/api-error'
import { PERM, permissionLabel } from '@/lib/permissions'

const emptyForm = (): PermissionPackageInput => ({
  name: '',
  description: '',
  scopeType: 'DEPARTMENT',
  permissions: [],
})

export function PermissionPackagesSection() {
  const { can, isOwner } = usePermission()
  const canManage = isOwner || can(PERM.permissionPackageManage) || can(PERM.positionManage)

  const [search, setSearch] = useState('')
  const [scopeFilter, setScopeFilter] = useState<string>('ALL')
  const packages = usePermissionPackages({
    scopeType: scopeFilter === 'ALL' ? undefined : scopeFilter,
  })
  const catalog = usePermissionCatalog()
  const mutations = usePermissionPackageMutations()

  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<PermissionBundle | null>(null)
  const [input, setInput] = useState<PermissionPackageInput>(emptyForm())
  const [permSearch, setPermSearch] = useState('')
  const [formError, setFormError] = useState<string>()

  const rows = useMemo(() => {
    const term = search.trim().toLowerCase()
    return (packages.data ?? []).filter(
      (pkg) =>
        !term ||
        pkg.name.toLowerCase().includes(term) ||
        pkg.code.toLowerCase().includes(term) ||
        pkg.permissions.some((p) => permissionLabel(p).toLowerCase().includes(term)),
    )
  }, [packages.data, search])

  const availablePermissions = useMemo(() => {
    const term = permSearch.trim().toLowerCase()
    return (catalog.data ?? []).filter((perm) => {
      if (input.scopeType === 'DEPARTMENT' && !perm.allowedScopes.includes('DEPARTMENT')) {
        return false
      }
      if (!term) return true
      return (
        permissionLabel(perm.code, perm.description).toLowerCase().includes(term) ||
        perm.code.toLowerCase().includes(term)
      )
    })
  }, [catalog.data, input.scopeType, permSearch])

  function openCreate() {
    setEditing(null)
    setInput(emptyForm())
    setPermSearch('')
    setFormError(undefined)
    setFormOpen(true)
  }

  function openEdit(pkg: PermissionBundle) {
    setEditing(pkg)
    setInput({
      code: pkg.code,
      name: pkg.name,
      description: pkg.description ?? '',
      scopeType: pkg.scopeType === 'ORGANIZATION' ? 'ORGANIZATION' : 'DEPARTMENT',
      permissions: [...pkg.permissions],
    })
    setPermSearch('')
    setFormError(undefined)
    setFormOpen(true)
  }

  function togglePermission(code: string) {
    setInput((prev) => ({
      ...prev,
      permissions: prev.permissions.includes(code)
        ? prev.permissions.filter((p) => p !== code)
        : [...prev.permissions, code],
    }))
  }

  function submitForm() {
    if (!input.name.trim()) {
      setFormError('Vui lòng nhập tên gói quyền.')
      return
    }
    if (input.permissions.length === 0) {
      setFormError('Gói quyền phải chứa ít nhất 1 quyền.')
      return
    }
    setFormError(undefined)
    if (editing?.id) {
      mutations.update.mutate(
        { id: editing.id, input },
        {
          onSuccess: () => {
            setFormOpen(false)
            toast.success('Đã cập nhật gói quyền.')
          },
          onError: (err) => setFormError(ApiError.from(err).message),
        },
      )
    } else {
      mutations.create.mutate(input, {
        onSuccess: () => {
          setFormOpen(false)
          toast.success('Đã tạo gói quyền mới.')
        },
        onError: (err) => setFormError(ApiError.from(err).message),
      })
    }
  }

  const columns: DataColumn<PermissionBundle>[] = [
    {
      id: 'name',
      header: 'Tên gói quyền',
      cell: (pkg) => (
        <div>
          <div className="flex items-center gap-2">
            <span className="font-medium text-ink-900">{pkg.name}</span>
            {pkg.system ? (
              <Badge tone="neutral" size="sm">
                Hệ thống
              </Badge>
            ) : null}
          </div>
          {pkg.description ? <p className="mt-0.5 text-xs text-ink-500">{pkg.description}</p> : null}
        </div>
      ),
    },
    {
      id: 'scope',
      header: 'Phạm vi',
      cell: (pkg) => (
        <Badge tone={pkg.scopeType === 'ORGANIZATION' ? 'info' : 'brand'} size="sm">
          {pkg.scopeType === 'ORGANIZATION' ? 'Toàn tổ chức' : 'Phòng ban'}
        </Badge>
      ),
    },
    {
      id: 'permissions',
      header: 'Quyền trong gói',
      cell: (pkg) => (
        <div className="flex max-w-md flex-wrap gap-1">
          {pkg.permissions.slice(0, 4).map((code) => (
            <Badge key={code} tone="outline" size="sm">
              {permissionLabel(code)}
            </Badge>
          ))}
          {pkg.permissions.length > 4 ? (
            <Badge tone="neutral" size="sm">
              +{pkg.permissions.length - 4} quyền
            </Badge>
          ) : null}
        </div>
      ),
    },
    {
      id: 'status',
      header: 'Trạng thái',
      cell: (pkg) => (
        <Badge tone={pkg.active !== false ? 'success' : 'neutral'} dot size="sm">
          {pkg.active !== false ? 'Đang hoạt động' : 'Ngừng sử dụng'}
        </Badge>
      ),
    },
    {
      id: 'actions',
      header: '',
      align: 'right',
      cell: (pkg) =>
        canManage && pkg.id ? (
          <div className="flex justify-end gap-1.5">
            <Button size="sm" variant="outline" onClick={() => openEdit(pkg)}>
              Sửa
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() =>
                mutations.clone.mutate(
                  { id: pkg.id! },
                  {
                    onSuccess: () => toast.success(`Đã nhân bản gói "${pkg.name}".`),
                    onError: (e) => toast.error(ApiError.from(e).message),
                  },
                )
              }
            >
              <Copy className="size-3.5" />
              Nhân bản
            </Button>
            <Button
              size="sm"
              variant="ghost"
              onClick={() =>
                mutations.setStatus.mutate(
                  { id: pkg.id!, active: pkg.active === false },
                  {
                    onSuccess: () =>
                      toast.success(
                        pkg.active === false
                          ? 'Đã kích hoạt lại gói quyền.'
                          : 'Đã ngừng sử dụng gói quyền.',
                      ),
                    onError: (e) => toast.error(ApiError.from(e).message),
                  },
                )
              }
            >
              <Power className="size-3.5" />
              {pkg.active !== false ? 'Ngừng dùng' : 'Kích hoạt'}
            </Button>
          </div>
        ) : null,
    },
  ]

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-ink-900">Gói quyền linh hoạt</h2>
          <p className="text-xs text-ink-500">
            Tạo, chỉnh sửa, nhân bản và kiểm soát phạm vi gói quyền theo phòng ban hoặc toàn tổ chức.
          </p>
        </div>
        {canManage ? (
          <Button size="sm" onClick={openCreate}>
            <Plus className="size-4" />
            Tạo gói quyền
          </Button>
        ) : null}
      </div>

      <TableToolbar>
        <SearchInput
          value={search}
          onValueChange={setSearch}
          placeholder="Tìm theo tên gói hoặc tên quyền tiếng Việt..."
          className="sm:w-72"
        />
        <Select value={scopeFilter} onValueChange={setScopeFilter}>
          <SelectTrigger className="w-48">
            <SelectValue placeholder="Phạm vi" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">Tất cả phạm vi</SelectItem>
            <SelectItem value="DEPARTMENT">Phòng ban</SelectItem>
            <SelectItem value="ORGANIZATION">Toàn tổ chức</SelectItem>
          </SelectContent>
        </Select>
      </TableToolbar>

      <DataTable
        columns={columns}
        data={rows}
        rowKey={(pkg) => pkg.id ?? pkg.code}
        isLoading={packages.isLoading}
        empty={
          <EmptyState
            icon={<Package className="size-5" />}
            title="Chưa có gói quyền phù hợp"
            description="Hãy tạo gói quyền mới hoặc thay đổi bộ lọc."
          />
        }
      />

      <Dialog open={formOpen} onOpenChange={setFormOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>{editing ? 'Chỉnh sửa gói quyền' : 'Tạo gói quyền mới'}</DialogTitle>
            <DialogDescription>
              Chỉ hiển thị các quyền hợp lệ theo phạm vi đã chọn và thẩm quyền của bạn.
            </DialogDescription>
          </DialogHeader>
          <DialogBody className="space-y-4">
            {formError ? <Alert tone="danger" title={formError} /> : null}

            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Tên gói quyền" required>
                <Input
                  value={input.name}
                  onChange={(e) => setInput((p) => ({ ...p, name: e.target.value }))}
                  placeholder="Ví dụ: Giáo vụ kiểm tra học kỳ"
                />
              </Field>
              <Field label="Phạm vi áp dụng" required>
                <Select
                  value={input.scopeType}
                  onValueChange={(val) =>
                    setInput((p) => ({
                      ...p,
                      scopeType: val === 'ORGANIZATION' ? 'ORGANIZATION' : 'DEPARTMENT',
                      permissions:
                        val === 'DEPARTMENT'
                          ? p.permissions.filter((code) => {
                              const def = catalog.data?.find((c) => c.code === code)
                              return def ? def.allowedScopes.includes('DEPARTMENT') : true
                            })
                          : p.permissions,
                    }))
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="DEPARTMENT">Phòng ban</SelectItem>
                    {isOwner ? (
                      <SelectItem value="ORGANIZATION">Toàn tổ chức</SelectItem>
                    ) : null}
                  </SelectContent>
                </Select>
              </Field>
            </div>

            <Field label="Mô tả mục đích sử dụng">
              <Textarea
                rows={2}
                value={input.description ?? ''}
                onChange={(e) => setInput((p) => ({ ...p, description: e.target.value }))}
                placeholder="Mô tả ngắn gọn nghiệp vụ của gói quyền..."
              />
            </Field>

            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm font-medium text-ink-800">
                  Chọn quyền ({input.permissions.length} đã chọn)
                </p>
                <SearchInput
                  value={permSearch}
                  onValueChange={setPermSearch}
                  placeholder="Tìm quyền..."
                  className="w-56"
                />
              </div>
              <div className="max-h-60 space-y-1.5 overflow-y-auto rounded-lg border border-line p-2.5">
                {availablePermissions.map((perm) => (
                  <CheckboxRow
                    key={perm.code}
                    id={`pkg-perm-${perm.code}`}
                    label={permissionLabel(perm.code, perm.description)}
                    checked={input.permissions.includes(perm.code)}
                    onCheckedChange={() => togglePermission(perm.code)}
                  />
                ))}
              </div>
            </div>
          </DialogBody>
          <DialogFooter>
            <Button variant="outline" onClick={() => setFormOpen(false)}>
              Huỷ
            </Button>
            <Button
              isLoading={mutations.create.isPending || mutations.update.isPending}
              onClick={submitForm}
            >
              {editing ? 'Lưu thay đổi' : 'Tạo gói quyền'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

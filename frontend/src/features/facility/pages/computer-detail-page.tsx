import { ArrowLeft, Cpu, Pencil, Plus, Wrench } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { toast } from 'sonner'

import { PageContainer } from '@/components/layout/page-container'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { DataTable, type DataColumn } from '@/components/ui/data-table'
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
import { Field, Input } from '@/components/ui/input'
import { PageHeader } from '@/components/ui/page-header'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Spinner } from '@/components/ui/skeleton'
import { ErrorState } from '@/components/ui/states'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { usePermission } from '@/features/auth/hooks'
import {
  useComputerDetail,
  useFacilityMutations,
  useStockComponents,
} from '@/features/facility/hooks'
import {
  COMPONENT_STATUS_LABELS,
  COMPONENT_TYPES,
  DISPOSITION_LABELS,
  EQUIPMENT_STATUS_LABELS,
  ISSUE_STATUS_LABELS,
  MOVEMENT_TYPE_LABELS,
  type ComputerComponent,
} from '@/features/facility/types'
import { useDepartments } from '@/features/organization/hooks'
import { useDepartmentScope } from '@/features/organization/use-scope'
import { ApiError } from '@/lib/api-error'
import { formatDate, formatDateTime } from '@/lib/format'
import { moduleState } from '@/lib/nav'
import { PERM } from '@/lib/permissions'

function RegisterComponentDialog({
  open,
  onOpenChange,
  departmentId,
  computerId,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  departmentId: string
  computerId: string
}) {
  const mutations = useFacilityMutations(departmentId)
  const inStock = useStockComponents({ status: 'IN_STOCK' }, open)
  const [mode, setMode] = useState<'new' | 'stock'>('new')
  const [componentId, setComponentId] = useState('')
  const [componentType, setComponentType] = useState<string>('RAM')
  const [brand, setBrand] = useState('')
  const [model, setModel] = useState('')
  const [serialNumber, setSerialNumber] = useState('')
  const [error, setError] = useState<string>()

  useEffect(() => {
    if (!open) return
    setMode('new')
    setComponentId('')
    setComponentType('RAM')
    setBrand('')
    setModel('')
    setSerialNumber('')
    setError(undefined)
  }, [open])

  const submit = () => {
    setError(undefined)
    if (mode === 'stock') {
      if (!componentId) {
        setError('Vui lòng chọn linh kiện đang sẵn sàng trong kho.')
        return
      }
      mutations.registerComponent.mutate(
        { computerId, input: { componentId } },
        {
          onSuccess: () => {
            toast.success('Đã lắp linh kiện từ kho vào máy.')
            onOpenChange(false)
          },
          onError: (cause) => setError(ApiError.from(cause).message),
        },
      )
      return
    }
    if (!serialNumber.trim()) {
      setError('Vui lòng nhập số serial linh kiện.')
      return
    }
    mutations.registerComponent.mutate(
      {
        computerId,
        input: {
          componentType,
          brand: brand.trim() || undefined,
          model: model.trim() || undefined,
          serialNumber: serialNumber.trim(),
        },
      },
      {
        onSuccess: () => {
          toast.success('Đã đăng ký linh kiện gắn máy.')
          onOpenChange(false)
        },
        onError: (cause) => setError(ApiError.from(cause).message),
      },
    )
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Gắn linh kiện cho máy tính</DialogTitle>
          <DialogDescription>
            Đăng ký linh kiện có serial ban đầu hoặc lắp trực tiếp từ kho IN_STOCK.
          </DialogDescription>
        </DialogHeader>
        <DialogBody className="space-y-4">
          <Tabs value={mode} onValueChange={(v) => setMode(v as 'new' | 'stock')}>
            <TabsList>
              <TabsTrigger value="new">Đăng ký mới</TabsTrigger>
              <TabsTrigger value="stock">Lắp từ kho</TabsTrigger>
            </TabsList>
            <TabsContent value="new" className="mt-3 space-y-3">
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="Loại linh kiện" required>
                  <Select value={componentType} onValueChange={setComponentType}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {COMPONENT_TYPES.map((type) => (
                        <SelectItem key={type} value={type}>
                          {type}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </Field>
                <Field label="Số serial" required>
                  <Input
                    value={serialNumber}
                    onChange={(e) => setSerialNumber(e.target.value)}
                    placeholder="Ví dụ: RAM-SN-001"
                  />
                </Field>
                <Field label="Hãng">
                  <Input value={brand} onChange={(e) => setBrand(e.target.value)} />
                </Field>
                <Field label="Model">
                  <Input value={model} onChange={(e) => setModel(e.target.value)} />
                </Field>
              </div>
            </TabsContent>
            <TabsContent value="stock" className="mt-3 space-y-3">
              <Field label="Linh kiện sẵn sàng trong kho" required>
                <Select value={componentId} onValueChange={setComponentId}>
                  <SelectTrigger>
                    <SelectValue placeholder="Chọn linh kiện theo serial" />
                  </SelectTrigger>
                  <SelectContent>
                    {(inStock.data ?? []).map((comp) => (
                      <SelectItem key={comp.id} value={comp.id}>
                        {comp.componentType} · {comp.serialNumber}
                        {comp.brand || comp.model ? ` (${[comp.brand, comp.model].filter(Boolean).join(' ')})` : ''}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>
            </TabsContent>
          </Tabs>
          {error ? <p className="text-sm text-danger-600">{error}</p> : null}
        </DialogBody>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Huỷ
          </Button>
          <Button onClick={submit} isLoading={mutations.registerComponent.isPending}>
            Lưu linh kiện
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

function EditComponentDialog({
  departmentId,
  computerId,
  component,
  onClose,
}: {
  departmentId: string
  computerId: string
  component: ComputerComponent | null
  onClose: () => void
}) {
  const mutations = useFacilityMutations(departmentId)
  const [componentType, setComponentType] = useState('RAM')
  const [brand, setBrand] = useState('')
  const [model, setModel] = useState('')
  const [error, setError] = useState<string>()

  useEffect(() => {
    if (!component) return
    setComponentType(component.componentType)
    setBrand(component.brand ?? '')
    setModel(component.model ?? '')
    setError(undefined)
  }, [component])

  const submit = () => {
    if (!component) return
    mutations.updateComponent.mutate(
      {
        computerId,
        componentId: component.id,
        input: {
          componentType,
          brand: brand.trim() || undefined,
          model: model.trim() || undefined,
        },
      },
      {
        onSuccess: () => {
          toast.success('Đã cập nhật thông tin linh kiện.')
          onClose()
        },
        onError: (cause) => setError(ApiError.from(cause).message),
      },
    )
  }

  return (
    <Dialog open={Boolean(component)} onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Cập nhật linh kiện</DialogTitle>
          <DialogDescription>Serial: {component?.serialNumber}</DialogDescription>
        </DialogHeader>
        <DialogBody className="space-y-3">
          <Field label="Loại linh kiện">
            <Select value={componentType} onValueChange={setComponentType}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {COMPONENT_TYPES.map((type) => (
                  <SelectItem key={type} value={type}>
                    {type}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
          <Field label="Hãng">
            <Input value={brand} onChange={(e) => setBrand(e.target.value)} />
          </Field>
          <Field label="Model">
            <Input value={model} onChange={(e) => setModel(e.target.value)} />
          </Field>
          {error ? <p className="text-sm text-danger-600">{error}</p> : null}
        </DialogBody>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Huỷ
          </Button>
          <Button onClick={submit} isLoading={mutations.updateComponent.isPending}>
            Lưu thay đổi
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

export function ComputerDetailPage() {
  const { computerId } = useParams<{ computerId: string }>()
  const [searchParams] = useSearchParams()
  const { can, session } = usePermission()
  const scope = useDepartmentScope()
  const queryDept = searchParams.get('departmentId')
  const departments = useDepartments({ enabled: !queryDept && !scope.isScoped })
  const facilityState = moduleState(session, 'FACILITY_MANAGEMENT')
  const writable = facilityState !== 'disabled' && facilityState !== 'locked' && facilityState !== 'not_registered'

  const effectiveDeptId =
    queryDept || (scope.isScoped ? scope.departmentId : departments.data?.[0]?.id ?? null)

  const detail = useComputerDetail(effectiveDeptId, computerId ?? null)
  const [registerOpen, setRegisterOpen] = useState(false)
  const [editingComp, setEditingComp] = useState<ComputerComponent | null>(null)

  const canManageComponents =
    writable && (can(PERM.facilityComputerManage) || can(PERM.facilityEquipmentUpdate) || can(PERM.facilityManage))

  const compColumns: DataColumn<ComputerComponent>[] = [
    {
      id: 'type',
      header: 'Loại',
      cell: (row) => <span className="font-medium text-ink-900">{row.componentType}</span>,
    },
    {
      id: 'serial',
      header: 'Serial',
      cell: (row) => <span className="font-mono text-xs text-ink-800">{row.serialNumber}</span>,
    },
    {
      id: 'model',
      header: 'Hãng / Model',
      cell: (row) => [row.brand, row.model].filter(Boolean).join(' · ') || '—',
    },
    {
      id: 'installedAt',
      header: 'Ngày lắp',
      hideBelow: 'md',
      cell: (row) => formatDate(row.installedAt),
    },
    {
      id: 'status',
      header: 'Trạng thái',
      cell: (row) => (
        <Badge tone={row.status === 'IN_USE' ? 'success' : 'neutral'} dot>
          {COMPONENT_STATUS_LABELS[row.status] ?? row.status}
        </Badge>
      ),
    },
    {
      id: 'actions',
      header: '',
      align: 'right',
      cell: (row) =>
        canManageComponents ? (
          <Button variant="ghost" size="sm" onClick={() => setEditingComp(row)}>
            <Pencil aria-hidden="true" />
            Sửa
          </Button>
        ) : null,
    },
  ]

  const data = detail.data
  const computer = data?.computer

  return (
    <PageContainer>
      <PageHeader
        eyebrow="Cơ sở vật chất · Máy tính"
        title={computer ? `${computer.assetCode} · ${computer.name}` : 'Chi tiết máy tính'}
        description={
          computer
            ? `Serial: ${computer.serialNumber ?? '—'} · Ngày mua: ${formatDate(data.purchaseDate)}`
            : 'Thông tin cấu hình linh kiện và lịch sử sửa chữa của máy.'
        }
        actions={
          <div className="flex flex-wrap gap-2">
            <Link to="/dao-tao/co-so-vat-chat">
              <Button variant="outline" size="sm">
                <ArrowLeft aria-hidden="true" />
                Quay lại
              </Button>
            </Link>
            {canManageComponents && effectiveDeptId && computerId ? (
              <Button size="sm" onClick={() => setRegisterOpen(true)}>
                <Plus aria-hidden="true" />
                Gắn linh kiện
              </Button>
            ) : null}
          </div>
        }
        meta={
          computer ? (
            <>
              <Badge
                tone={
                  computer.status === 'in_use'
                    ? 'success'
                    : computer.status === 'broken' || computer.status === 'out_of_service'
                      ? 'danger'
                      : 'warning'
                }
                dot
              >
                {EQUIPMENT_STATUS_LABELS[computer.status] ?? computer.status}
              </Badge>
              <span className="inline-flex items-center gap-1 text-xs text-ink-500">
                <Cpu className="size-3.5" aria-hidden="true" />
                {computer.componentCount} linh kiện đang lắp
              </span>
            </>
          ) : undefined
        }
      />

      {computer?.status === 'out_of_service' ? (
        <div className="mt-5">
          <Alert tone="danger" title="Máy tạm không hoạt động (out_of_service)">
            Máy tính này đã được đánh dấu không sửa được và đang chờ quy trình sửa chữa bên ngoài ở giai đoạn sau. Hệ thống sẽ không xếp lịch vào phòng có máy này.
          </Alert>
        </div>
      ) : null}

      {detail.isLoading ? (
        <div className="mt-6">
          <Spinner label="Đang tải thông tin máy tính…" />
        </div>
      ) : null}

      {detail.isError ? (
        <div className="mt-6">
          <ErrorState
            title="Không tải được chi tiết máy tính"
            description={ApiError.from(detail.error).message}
            onRetry={() => void detail.refetch()}
          />
        </div>
      ) : null}

      {data ? (
        <div className="mt-6 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Linh kiện có serial đang lắp trên máy</CardTitle>
            </CardHeader>
            <CardContent>
              <DataTable
                columns={compColumns}
                data={data.components}
                rowKey={(row) => row.id}
                empty={
                  <p className="py-6 text-center text-sm text-ink-500">
                    Chưa có linh kiện nào được đăng ký cho máy này.
                  </p>
                }
              />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Lịch sử sự cố, sửa chữa và thay linh kiện</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {!data.repairHistory || data.repairHistory.length === 0 ? (
                <EmptyState
                  title="Chưa có lịch sử sửa chữa"
                  description="Các phiếu sửa chữa, linh kiện thay thế và phụ kiện tiêu hao của máy sẽ được lưu tại đây."
                />
              ) : null}
              {(data.repairHistory ?? []).map((item) => (
                <div key={item.repairId} className="rounded-lg border border-line p-4 text-sm">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Wrench className="size-4 text-ink-500" aria-hidden="true" />
                      <span className="font-medium text-ink-900">{item.incidentDescription}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge
                        tone={
                          item.result === 'REPAIRED'
                            ? 'success'
                            : item.result === 'UNREPAIRABLE'
                              ? 'danger'
                              : 'info'
                        }
                      >
                        {ISSUE_STATUS_LABELS[item.incidentStatus] ?? item.incidentStatus}
                      </Badge>
                      <Link to={`/dao-tao/co-so-vat-chat/sua-chua/${item.incidentId}`}>
                        <Button variant="ghost" size="sm">
                          Xem phiếu
                        </Button>
                      </Link>
                    </div>
                  </div>
                  <p className="mt-1 text-xs text-ink-500">
                    Bắt đầu: {formatDateTime(item.startedAt)} · Hoàn tất:{' '}
                    {formatDateTime(item.finishedAt)}
                  </p>
                  {item.workDescription ? (
                    <p className="mt-2 text-ink-800">Công việc: {item.workDescription}</p>
                  ) : null}
                  {item.unrepairableReason ? (
                    <p className="mt-2 text-danger-600">
                      Không sửa được: {item.unrepairableReason}
                    </p>
                  ) : null}
                  {item.replacements.length > 0 ? (
                    <div className="mt-2 rounded bg-ink-50 p-2.5 text-xs">
                      <p className="font-medium text-ink-700">Linh kiện serial đã thay:</p>
                      <ul className="mt-1 space-y-1">
                        {item.replacements.map((rep) => (
                          <li key={rep.id}>
                            [{rep.oldComponentType}] {rep.oldSerial} → {rep.newSerial} (Linh kiện cũ:{' '}
                            {DISPOSITION_LABELS[rep.oldDisposition] ?? rep.oldDisposition})
                          </li>
                        ))}
                      </ul>
                    </div>
                  ) : null}
                  {item.stockMovements.length > 0 ? (
                    <div className="mt-2 rounded bg-ink-50 p-2.5 text-xs">
                      <p className="font-medium text-ink-700">Phụ kiện không serial:</p>
                      <ul className="mt-1 space-y-1">
                        {item.stockMovements.map((mov) => (
                          <li key={mov.movementId}>
                            {MOVEMENT_TYPE_LABELS[mov.movementType] ?? mov.movementType}:{' '}
                            {mov.itemCode} · {mov.itemName} — {mov.quantity} {mov.unit}
                          </li>
                        ))}
                      </ul>
                    </div>
                  ) : null}
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      ) : null}

      {effectiveDeptId && computerId ? (
        <>
          <RegisterComponentDialog
            open={registerOpen}
            onOpenChange={setRegisterOpen}
            departmentId={effectiveDeptId}
            computerId={computerId}
          />
          <EditComponentDialog
            departmentId={effectiveDeptId}
            computerId={computerId}
            component={editingComp}
            onClose={() => setEditingComp(null)}
          />
        </>
      ) : null}
    </PageContainer>
  )
}

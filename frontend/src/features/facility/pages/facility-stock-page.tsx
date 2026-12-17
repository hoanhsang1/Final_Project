import {
  AlertTriangle,
  ArrowUpRight,
  Check,
  Package,
  Plus,
  RotateCcw,
  X,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { toast } from 'sonner'

import { PageContainer } from '@/components/layout/page-container'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { ConfirmDialog } from '@/components/ui/confirm-dialog'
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
import { EmptyState } from '@/components/ui/feedback'
import { Field, Input } from '@/components/ui/input'
import { PageHeader } from '@/components/ui/page-header'
import { Pagination } from '@/components/ui/pagination'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Spinner } from '@/components/ui/skeleton'
import { StatCard } from '@/components/ui/stat-card'
import { ErrorState } from '@/components/ui/states'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { usePermission } from '@/features/auth/hooks'
import {
  useFacilityWorkflowMutations,
  useIsFacilityHead,
  useStockComponents,
  useStockIssueRequests,
  useStockItems,
  useStockMovements,
  useStockSummary,
} from '@/features/facility/hooks'
import {
  COMPONENT_STATUS_LABELS,
  COMPONENT_TYPES,
  MOVEMENT_TYPE_LABELS,
  STOCK_REQUEST_STATUS_LABELS,
  type ComputerComponent,
  type StockIssueRequest,
  type StockItem,
  type StockItemInput,
  type StockMovement,
} from '@/features/facility/types'
import { ApiError } from '@/lib/api-error'
import { formatDateTime } from '@/lib/format'
import { moduleState } from '@/lib/nav'
import { PERM } from '@/lib/permissions'

function ImportComponentDialog({
  open,
  onOpenChange,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const mutations = useFacilityWorkflowMutations()
  const [componentType, setComponentType] = useState('RAM')
  const [brand, setBrand] = useState('')
  const [model, setModel] = useState('')
  const [serialsText, setSerialsText] = useState('')
  const [error, setError] = useState<string>()

  useEffect(() => {
    if (!open) return
    setComponentType('RAM')
    setBrand('')
    setModel('')
    setSerialsText('')
    setError(undefined)
  }, [open])

  const submit = () => {
    setError(undefined)
    const serials = serialsText
      .split(/[\n,]+/)
      .map((s) => s.trim())
      .filter(Boolean)
    if (serials.length === 0) {
      setError('Vui lòng nhập ít nhất một số serial (mỗi dòng một serial).')
      return
    }
    mutations.importComponents.mutate(
      serials.map((serialNumber) => ({
        componentType,
        brand: brand.trim() || undefined,
        model: model.trim() || undefined,
        serialNumber,
      })),
      {
        onSuccess: (res) => {
          toast.success(`Đã nhập ${res.created} linh kiện vào kho.`)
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
          <DialogTitle>Nhập kho linh kiện theo serial</DialogTitle>
          <DialogDescription>Mỗi linh kiện sẽ được ghi trạng thái IN_STOCK và lưu sổ nhập kho.</DialogDescription>
        </DialogHeader>
        <DialogBody className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-3">
            <Field label="Loại" required>
              <Select value={componentType} onValueChange={setComponentType}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {COMPONENT_TYPES.map((t) => (
                    <SelectItem key={t} value={t}>
                      {t}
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
          </div>
          <Field label="Danh sách serial (mỗi dòng một serial)" required>
            <textarea
              className="w-full rounded-md border border-line bg-surface p-2.5 text-sm"
              rows={4}
              value={serialsText}
              onChange={(e) => setSerialsText(e.target.value)}
              placeholder={'RAM-001\nRAM-002'}
            />
          </Field>
          {error ? <p className="text-sm text-danger-600">{error}</p> : null}
        </DialogBody>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Huỷ
          </Button>
          <Button onClick={submit} isLoading={mutations.importComponents.isPending}>
            Nhập kho
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

function StockItemDialog({
  open,
  onOpenChange,
  item,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  item: StockItem | null
}) {
  const mutations = useFacilityWorkflowMutations()
  const [form, setForm] = useState<StockItemInput>({
    itemCode: '',
    name: '',
    category: '',
    brand: '',
    model: '',
    unit: 'cái',
    minimumQuantity: 2,
  })
  const [error, setError] = useState<string>()

  useEffect(() => {
    if (!open) return
    setForm(
      item
        ? {
            itemCode: item.itemCode,
            name: item.name,
            category: item.category ?? '',
            brand: item.brand ?? '',
            model: item.model ?? '',
            unit: item.unit,
            minimumQuantity: item.minimumQuantity,
          }
        : {
            itemCode: '',
            name: '',
            category: '',
            brand: '',
            model: '',
            unit: 'cái',
            minimumQuantity: 2,
          },
    )
    setError(undefined)
  }, [open, item])

  const submit = () => {
    setError(undefined)
    if (!form.itemCode.trim() || !form.name.trim() || !form.unit.trim()) {
      setError('Vui lòng nhập mã hàng, tên mặt hàng và đơn vị tính.')
      return
    }
    const handlers = {
      onSuccess: () => {
        toast.success(item ? 'Đã cập nhật mặt hàng.' : 'Đã thêm mặt hàng phụ kiện.')
        onOpenChange(false)
      },
      onError: (cause: unknown) => setError(ApiError.from(cause).message),
    }
    if (item) mutations.updateStockItem.mutate({ itemId: item.id, input: form }, handlers)
    else mutations.createStockItem.mutate(form, handlers)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{item ? 'Cập nhật phụ kiện' : 'Thêm danh mục phụ kiện'}</DialogTitle>
          <DialogDescription>Phụ kiện không serial được quản lý theo mã hàng và số lượng tồn.</DialogDescription>
        </DialogHeader>
        <DialogBody className="grid gap-3 sm:grid-cols-2">
          <Field label="Mã hàng" required>
            <Input
              value={form.itemCode}
              disabled={Boolean(item)}
              onChange={(e) => setForm({ ...form, itemCode: e.target.value })}
            />
          </Field>
          <Field label="Tên mặt hàng" required>
            <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          </Field>
          <Field label="Đơn vị" required>
            <Input value={form.unit} onChange={(e) => setForm({ ...form, unit: e.target.value })} />
          </Field>
          <Field label="Ngưỡng tồn tối thiểu">
            <Input
              type="number"
              min={0}
              value={form.minimumQuantity}
              onChange={(e) => setForm({ ...form, minimumQuantity: Math.max(0, Number(e.target.value)) })}
            />
          </Field>
          <Field label="Nhóm hàng">
            <Input
              value={form.category ?? ''}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
            />
          </Field>
          <Field label="Hãng">
            <Input
              value={form.brand ?? ''}
              onChange={(e) => setForm({ ...form, brand: e.target.value })}
            />
          </Field>
          {error ? <p className="text-sm text-danger-600 sm:col-span-2">{error}</p> : null}
        </DialogBody>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Huỷ
          </Button>
          <Button
            onClick={submit}
            isLoading={mutations.createStockItem.isPending || mutations.updateStockItem.isPending}
          >
            Lưu mặt hàng
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

function ImportItemQtyDialog({
  item,
  onClose,
}: {
  item: StockItem | null
  onClose: () => void
}) {
  const mutations = useFacilityWorkflowMutations()
  const [quantity, setQuantity] = useState(1)
  const [note, setNote] = useState('')
  const [error, setError] = useState<string>()

  useEffect(() => {
    if (item) {
      setQuantity(1)
      setNote('')
      setError(undefined)
    }
  }, [item])

  const submit = () => {
    if (!item) return
    if (quantity <= 0) {
      setError('Số lượng nhập phải lớn hơn 0.')
      return
    }
    mutations.importStockItem.mutate(
      { itemId: item.id, quantity, note: note.trim() || undefined },
      {
        onSuccess: () => {
          toast.success(`Đã nhập ${quantity} ${item.unit} vào kho.`)
          onClose()
        },
        onError: (cause) => setError(ApiError.from(cause).message),
      },
    )
  }

  return (
    <Dialog open={Boolean(item)} onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Nhập thêm phụ kiện</DialogTitle>
          <DialogDescription>
            {item ? `${item.itemCode} · ${item.name} (Hiện tồn: ${item.quantityOnHand} ${item.unit})` : ''}
          </DialogDescription>
        </DialogHeader>
        <DialogBody className="space-y-3">
          <Field label="Số lượng nhập" required>
            <Input
              type="number"
              min={1}
              value={quantity}
              onChange={(e) => setQuantity(Math.max(1, Number(e.target.value)))}
            />
          </Field>
          <Field label="Ghi chú">
            <Input value={note} onChange={(e) => setNote(e.target.value)} />
          </Field>
          {error ? <p className="text-sm text-danger-600">{error}</p> : null}
        </DialogBody>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Huỷ
          </Button>
          <Button onClick={submit} isLoading={mutations.importStockItem.isPending}>
            Xác nhận nhập kho
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

function DirectIssueDialog({
  open,
  onOpenChange,
  components,
  items,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  components: ComputerComponent[]
  items: StockItem[]
}) {
  const mutations = useFacilityWorkflowMutations()
  const [kind, setKind] = useState<'component' | 'item'>('item')
  const [componentId, setComponentId] = useState('')
  const [stockItemId, setStockItemId] = useState('')
  const [quantity, setQuantity] = useState(1)
  const [recipient, setRecipient] = useState('')
  const [purpose, setPurpose] = useState('')
  const [error, setError] = useState<string>()

  useEffect(() => {
    if (!open) return
    setKind('item')
    setComponentId('')
    setStockItemId('')
    setQuantity(1)
    setRecipient('')
    setPurpose('')
    setError(undefined)
  }, [open])

  const submit = () => {
    setError(undefined)
    if (!recipient.trim() || !purpose.trim()) {
      setError('Vui lòng nhập người nhận và mục đích xuất kho.')
      return
    }
    if (kind === 'component' && !componentId) {
      setError('Vui lòng chọn linh kiện cần xuất.')
      return
    }
    if (kind === 'item' && (!stockItemId || quantity <= 0)) {
      setError('Vui lòng chọn phụ kiện và số lượng hợp lệ.')
      return
    }
    mutations.directIssue.mutate(
      {
        componentId: kind === 'component' ? componentId : undefined,
        stockItemId: kind === 'item' ? stockItemId : undefined,
        quantity: kind === 'item' ? quantity : 1,
        recipient: recipient.trim(),
        purpose: purpose.trim(),
      },
      {
        onSuccess: () => {
          toast.success('Đã xuất kho trực tiếp.')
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
          <DialogTitle>Xuất kho trực tiếp</DialogTitle>
          <DialogDescription>
            Chỉ Trưởng phòng CSVC thực hiện xuất kho trực tiếp khi không qua yêu cầu của thợ sửa.
          </DialogDescription>
        </DialogHeader>
        <DialogBody className="space-y-3">
          <Field label="Loại hàng">
            <Select value={kind} onValueChange={(v) => setKind(v as 'component' | 'item')}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="item">Phụ kiện không serial</SelectItem>
                <SelectItem value="component">Linh kiện có serial (IN_STOCK)</SelectItem>
              </SelectContent>
            </Select>
          </Field>

          {kind === 'component' ? (
            <Field label="Linh kiện serial" required>
              <Select value={componentId} onValueChange={setComponentId}>
                <SelectTrigger>
                  <SelectValue placeholder="Chọn linh kiện" />
                </SelectTrigger>
                <SelectContent>
                  {components
                    .filter((c) => c.status === 'IN_STOCK')
                    .map((c) => (
                      <SelectItem key={c.id} value={c.id}>
                        {c.componentType} · {c.serialNumber}
                      </SelectItem>
                    ))}
                </SelectContent>
              </Select>
            </Field>
          ) : (
            <div className="grid gap-3 sm:grid-cols-3">
              <Field label="Phụ kiện" required className="sm:col-span-2">
                <Select value={stockItemId} onValueChange={setStockItemId}>
                  <SelectTrigger>
                    <SelectValue placeholder="Chọn mặt hàng" />
                  </SelectTrigger>
                  <SelectContent>
                    {items
                      .filter((i) => i.isActive)
                      .map((i) => (
                        <SelectItem key={i.id} value={i.id}>
                          {i.itemCode} · {i.name} (Tồn: {i.quantityOnHand})
                        </SelectItem>
                      ))}
                  </SelectContent>
                </Select>
              </Field>
              <Field label="Số lượng" required>
                <Input
                  type="number"
                  min={1}
                  value={quantity}
                  onChange={(e) => setQuantity(Math.max(1, Number(e.target.value)))}
                />
              </Field>
            </div>
          )}

          <Field label="Người nhận" required>
            <Input value={recipient} onChange={(e) => setRecipient(e.target.value)} />
          </Field>
          <Field label="Mục đích xuất" required>
            <Input value={purpose} onChange={(e) => setPurpose(e.target.value)} />
          </Field>
          {error ? <p className="text-sm text-danger-600">{error}</p> : null}
        </DialogBody>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Huỷ
          </Button>
          <Button onClick={submit} isLoading={mutations.directIssue.isPending}>
            Xác nhận xuất kho
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

export function FacilityStockPage() {
  const { can, session } = usePermission()
  const facilityState = moduleState(session, 'FACILITY_MANAGEMENT')
  const writable = facilityState !== 'disabled' && facilityState !== 'locked' && facilityState !== 'not_registered'
  const headQuery = useIsFacilityHead()
  const isFacilityHead = Boolean(headQuery.data)
  const canManageStock = writable && isFacilityHead && can(PERM.facilityStockManage)
  const canViewSummary = isFacilityHead || can(PERM.facilityStockView) || can(PERM.facilityManage)

  const [compStatus, setCompStatus] = useState('')
  const [compSearch, setCompSearch] = useState('')
  const [reqStatus, setReqStatus] = useState('')
  const [movPage, setMovPage] = useState(1)

  const components = useStockComponents({
    status: compStatus || undefined,
    q: compSearch.trim() || undefined,
  })
  const items = useStockItems()
  const summary = useStockSummary(canViewSummary)
  const requests = useStockIssueRequests({ status: reqStatus || undefined })
  const movements = useStockMovements({ page: movPage - 1, size: 15 }, canViewSummary)
  const mutations = useFacilityWorkflowMutations()

  const [importCompOpen, setImportCompOpen] = useState(false)
  const [itemDialog, setItemDialog] = useState<{ open: boolean; item: StockItem | null }>({
    open: false,
    item: null,
  })
  const [importingItem, setImportingItem] = useState<StockItem | null>(null)
  const [directIssueOpen, setDirectIssueOpen] = useState(false)
  const [decidingReq, setDecidingReq] = useState<{
    req: StockIssueRequest
    mode: 'approve' | 'reject'
  } | null>(null)
  const [decisionNote, setDecisionNote] = useState('')

  const componentColumns: DataColumn<ComputerComponent>[] = [
    {
      id: 'type',
      header: 'Loại',
      cell: (r) => <span className="font-medium text-ink-900">{r.componentType}</span>,
    },
    {
      id: 'serial',
      header: 'Serial',
      cell: (r) => <span className="font-mono text-xs">{r.serialNumber}</span>,
    },
    {
      id: 'brand',
      header: 'Hãng / Model',
      cell: (r) => [r.brand, r.model].filter(Boolean).join(' · ') || '—',
    },
    {
      id: 'status',
      header: 'Tình trạng',
      cell: (r) => (
        <Badge
          tone={
            r.status === 'IN_STOCK'
              ? 'success'
              : r.status === 'IN_USE'
                ? 'info'
                : r.status === 'ISSUED'
                  ? 'warning'
                  : 'danger'
          }
          dot
        >
          {COMPONENT_STATUS_LABELS[r.status] ?? r.status}
        </Badge>
      ),
    },
  ]

  const itemColumns: DataColumn<StockItem>[] = [
    {
      id: 'code',
      header: 'Mã hàng',
      cell: (r) => (
        <div>
          <p className="font-medium text-ink-900">{r.name}</p>
          <p className="text-xs text-ink-500">{r.itemCode}</p>
        </div>
      ),
    },
    {
      id: 'qty',
      header: 'Tồn kho',
      align: 'right',
      cell: (r) => (
        <span className={r.quantityOnHand < r.minimumQuantity ? 'font-semibold text-danger-600' : ''}>
          {r.quantityOnHand} {r.unit}
        </span>
      ),
    },
    {
      id: 'min',
      header: 'Tối thiểu',
      align: 'right',
      cell: (r) => `${r.minimumQuantity} ${r.unit}`,
    },
    {
      id: 'actions',
      header: '',
      align: 'right',
      cell: (r) =>
        canManageStock ? (
          <div className="flex justify-end gap-1">
            <Button variant="outline" size="sm" onClick={() => setImportingItem(r)}>
              <Plus aria-hidden="true" />
              Nhập SL
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setItemDialog({ open: true, item: r })}
            >
              Sửa
            </Button>
          </div>
        ) : null,
    },
  ]

  const movColumns: DataColumn<StockMovement>[] = [
    {
      id: 'time',
      header: 'Thời gian',
      cell: (r) => formatDateTime(r.createdAt),
    },
    {
      id: 'type',
      header: 'Giao dịch',
      cell: (r) => (
        <Badge tone="neutral">{MOVEMENT_TYPE_LABELS[r.movementType] ?? r.movementType}</Badge>
      ),
    },
    {
      id: 'qty',
      header: 'Số lượng',
      align: 'right',
      cell: (r) => r.quantity,
    },
    {
      id: 'note',
      header: 'Ghi chú',
      cell: (r) => r.note ?? '—',
    },
  ]

  const sumData = summary.data
  const pendingReqCount = (requests.data ?? []).filter((r) => r.status === 'PENDING_APPROVAL').length

  return (
    <PageContainer>
      <PageHeader
        eyebrow="Cơ sở vật chất · Kho dùng chung"
        title="Kho linh kiện & yêu cầu xuất kho"
        description="Quản lý linh kiện theo serial, phụ kiện không serial theo số lượng và phê duyệt yêu cầu xuất kho."
        actions={
          canManageStock ? (
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" size="sm" onClick={() => setDirectIssueOpen(true)}>
                <ArrowUpRight aria-hidden="true" />
                Xuất trực tiếp
              </Button>
              <Button variant="outline" size="sm" onClick={() => setItemDialog({ open: true, item: null })}>
                <Plus aria-hidden="true" />
                Thêm phụ kiện
              </Button>
              <Button size="sm" onClick={() => setImportCompOpen(true)}>
                <Plus aria-hidden="true" />
                Nhập linh kiện serial
              </Button>
            </div>
          ) : null
        }
      />

      {canViewSummary && sumData ? (
        <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard
            label="Linh kiện sẵn sàng (IN_STOCK)"
            value={sumData.componentsByStatus.IN_STOCK ?? 0}
            icon={<Package className="size-4" aria-hidden="true" />}
            accent="jade"
          />
          <StatCard
            label="Đã xuất chờ lắp (ISSUED)"
            value={sumData.componentsByStatus.ISSUED ?? 0}
            icon={<RotateCcw className="size-4" aria-hidden="true" />}
            accent="saffron"
          />
          <StatCard
            label="Phụ kiện dưới ngưỡng tối thiểu"
            value={sumData.itemsBelowMinimum.length}
            icon={<AlertTriangle className="size-4" aria-hidden="true" />}
            accent="saffron"
          />
          <StatCard
            label="Yêu cầu xuất kho chờ duyệt"
            value={pendingReqCount}
            icon={<Package className="size-4" aria-hidden="true" />}
            accent="ink"
          />
        </div>
      ) : null}

      <Tabs defaultValue="requests" className="mt-6">
        <TabsList>
          <TabsTrigger value="requests">Yêu cầu xuất kho ({(requests.data ?? []).length})</TabsTrigger>
          <TabsTrigger value="components">Linh kiện serial ({(components.data ?? []).length})</TabsTrigger>
          <TabsTrigger value="items">Phụ kiện số lượng ({(items.data ?? []).length})</TabsTrigger>
          {canViewSummary ? <TabsTrigger value="movements">Sổ nhập xuất</TabsTrigger> : null}
        </TabsList>

        <TabsContent value="requests" className="space-y-3">
          <div className="flex flex-wrap items-end gap-3">
            <Field label="Trạng thái" labelSize="sm">
              <Select value={reqStatus || 'all'} onValueChange={(v) => setReqStatus(v === 'all' ? '' : v)}>
                <SelectTrigger className="sm:w-52">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Tất cả</SelectItem>
                  <SelectItem value="PENDING_APPROVAL">Chờ duyệt</SelectItem>
                  <SelectItem value="APPROVED">Đã duyệt</SelectItem>
                  <SelectItem value="REJECTED">Từ chối</SelectItem>
                  <SelectItem value="CANCELLED">Đã huỷ</SelectItem>
                </SelectContent>
              </Select>
            </Field>
          </div>

          {requests.isLoading ? <Spinner label="Đang tải yêu cầu xuất kho…" /> : null}
          {requests.isError ? (
            <ErrorState
              title="Không tải được yêu cầu xuất kho"
              description={ApiError.from(requests.error).message}
              onRetry={() => void requests.refetch()}
            />
          ) : null}
          {!requests.isLoading && !requests.isError && (requests.data ?? []).length === 0 ? (
            <EmptyState
              title="Chưa có yêu cầu xuất kho"
              description="Người sửa tạo yêu cầu xuất kho từ màn hình chi tiết phiếu sửa chữa."
            />
          ) : null}
          {(requests.data ?? []).map((req) => (
            <Card key={req.id}>
              <CardContent className="flex flex-col gap-3 pt-5 sm:flex-row sm:items-start sm:justify-between">
                <div className="space-y-1.5 text-sm">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-medium text-ink-900">
                      {req.assetCode} · {req.equipmentName}
                    </p>
                    <Badge
                      tone={
                        req.status === 'APPROVED'
                          ? 'success'
                          : req.status === 'REJECTED'
                            ? 'danger'
                            : req.status === 'PENDING_APPROVAL'
                              ? 'warning'
                              : 'neutral'
                      }
                      dot
                    >
                      {STOCK_REQUEST_STATUS_LABELS[req.status] ?? req.status}
                    </Badge>
                    {req.status === 'PENDING_APPROVAL' ? (
                      <span className="text-xs text-warning-700">Chưa trừ tồn kho</span>
                    ) : null}
                  </div>
                  <p className="text-xs text-ink-500">
                    Người yêu cầu: {req.requestedByName ?? req.requestedBy} ·{' '}
                    {formatDateTime(req.createdAt)}
                  </p>
                  {req.note ? <p className="text-ink-700">Ghi chú: {req.note}</p> : null}
                  <ul className="list-inside list-disc text-xs text-ink-700">
                    {req.items.map((it) => (
                      <li key={it.id}>
                        {it.componentId
                          ? `${it.componentType} · Serial: ${it.componentSerial}`
                          : `${it.itemCode} · ${it.itemName} — ${it.quantity} ${it.unit ?? ''}`}
                      </li>
                    ))}
                  </ul>
                  {req.decisionNote ? (
                    <p className="text-xs text-ink-500">
                      Phản hồi: {req.decisionNote} ({req.decidedByName ?? req.decidedBy})
                    </p>
                  ) : null}
                </div>
                <div className="flex flex-wrap gap-2">
                  {canManageStock && req.status === 'PENDING_APPROVAL' ? (
                    <>
                      <Button
                        size="sm"
                        onClick={() => {
                          setDecisionNote('')
                          setDecidingReq({ req, mode: 'approve' })
                        }}
                      >
                        <Check aria-hidden="true" />
                        Duyệt xuất
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          setDecisionNote('')
                          setDecidingReq({ req, mode: 'reject' })
                        }}
                      >
                        <X aria-hidden="true" />
                        Từ chối
                      </Button>
                    </>
                  ) : null}
                  {writable &&
                  req.status === 'PENDING_APPROVAL' &&
                  req.requestedBy === session?.user?.id ? (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() =>
                        mutations.cancelIssueRequest.mutate(req.id, {
                          onSuccess: () => toast.success('Đã huỷ yêu cầu xuất kho.'),
                          onError: (cause) => toast.error(ApiError.from(cause).message),
                        })
                      }
                    >
                      Huỷ yêu cầu
                    </Button>
                  ) : null}
                </div>
              </CardContent>
            </Card>
          ))}
        </TabsContent>

        <TabsContent value="components" className="space-y-3">
          <div className="flex flex-wrap items-end gap-3">
            <Field label="Trạng thái" labelSize="sm">
              <Select value={compStatus || 'all'} onValueChange={(v) => setCompStatus(v === 'all' ? '' : v)}>
                <SelectTrigger className="sm:w-52">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Tất cả</SelectItem>
                  <SelectItem value="IN_STOCK">Trong kho (sẵn sàng)</SelectItem>
                  <SelectItem value="ISSUED">Đã xuất chờ lắp</SelectItem>
                  <SelectItem value="IN_USE">Đang lắp trên máy</SelectItem>
                  <SelectItem value="FAULTY_STOCK">Kho hỏng</SelectItem>
                  <SelectItem value="WARRANTY">Đang bảo hành</SelectItem>
                  <SelectItem value="SCRAPPED">Đã thanh lý</SelectItem>
                </SelectContent>
              </Select>
            </Field>
            <Field label="Tìm serial / model" labelSize="sm">
              <Input
                className="sm:w-64"
                value={compSearch}
                onChange={(e) => setCompSearch(e.target.value)}
                placeholder="Nhập serial hoặc model…"
              />
            </Field>
          </div>

          <DataTable
            columns={componentColumns}
            data={components.data ?? []}
            rowKey={(r) => r.id}
            isLoading={components.isLoading}
            error={
              components.isError ? (
                <ErrorState
                  title="Không tải được kho linh kiện"
                  description={ApiError.from(components.error).message}
                  onRetry={() => void components.refetch()}
                />
              ) : undefined
            }
            empty={<p className="py-8 text-center text-sm text-ink-500">Không có linh kiện phù hợp.</p>}
            initialPageSize={20}
          />
        </TabsContent>

        <TabsContent value="items" className="space-y-3">
          <DataTable
            columns={itemColumns}
            data={items.data ?? []}
            rowKey={(r) => r.id}
            isLoading={items.isLoading}
            error={
              items.isError ? (
                <ErrorState
                  title="Không tải được danh mục phụ kiện"
                  description={ApiError.from(items.error).message}
                  onRetry={() => void items.refetch()}
                />
              ) : undefined
            }
            empty={<p className="py-8 text-center text-sm text-ink-500">Chưa có mặt hàng phụ kiện.</p>}
            initialPageSize={20}
          />
        </TabsContent>

        {canViewSummary ? (
          <TabsContent value="movements" className="space-y-3">
            <DataTable
              columns={movColumns}
              data={movements.data?.content ?? []}
              rowKey={(r) => r.id}
              isLoading={movements.isLoading}
              empty={<p className="py-8 text-center text-sm text-ink-500">Chưa có lịch sử nhập xuất.</p>}
            />
            {movements.data && movements.data.totalElements > 15 ? (
              <Pagination
                page={movPage}
                size={15}
                total={movements.data.totalElements}
                onPageChange={setMovPage}
                hideSizeSelect
              />
            ) : null}
          </TabsContent>
        ) : null}
      </Tabs>

      <ImportComponentDialog open={importCompOpen} onOpenChange={setImportCompOpen} />
      <StockItemDialog
        open={itemDialog.open}
        onOpenChange={(open) => setItemDialog({ open, item: open ? itemDialog.item : null })}
        item={itemDialog.item}
      />
      <ImportItemQtyDialog item={importingItem} onClose={() => setImportingItem(null)} />
      <DirectIssueDialog
        open={directIssueOpen}
        onOpenChange={setDirectIssueOpen}
        components={components.data ?? []}
        items={items.data ?? []}
      />

      <ConfirmDialog
        open={Boolean(decidingReq)}
        onOpenChange={(open) => !open && setDecidingReq(null)}
        title={
          decidingReq?.mode === 'approve'
            ? 'Xác nhận duyệt xuất kho'
            : 'Xác nhận từ chối yêu cầu xuất kho'
        }
        description={
          decidingReq?.mode === 'approve'
            ? 'Tồn kho sẽ được cập nhật ngay khi duyệt yêu cầu này.'
            : 'Từ chối yêu cầu sẽ không làm thay đổi tồn kho.'
        }
        confirmLabel={decidingReq?.mode === 'approve' ? 'Duyệt xuất kho' : 'Từ chối'}
        tone={decidingReq?.mode === 'reject' ? 'danger' : 'primary'}
        onConfirm={() => {
          if (!decidingReq) return
          const payload = { id: decidingReq.req.id, note: decisionNote.trim() || undefined }
          const handler = {
            onSuccess: () => {
              toast.success(
                decidingReq.mode === 'approve'
                  ? 'Đã duyệt xuất kho thành công.'
                  : 'Đã từ chối yêu cầu xuất kho.',
              )
              setDecidingReq(null)
            },
            onError: (cause: unknown) => toast.error(ApiError.from(cause).message),
          }
          if (decidingReq.mode === 'approve') mutations.approveIssueRequest.mutate(payload, handler)
          else mutations.rejectIssueRequest.mutate(payload, handler)
        }}
      >
        <Field label="Ghi chú quyết định" className="mt-2">
          <Input
            value={decisionNote}
            onChange={(e) => setDecisionNote(e.target.value)}
            placeholder="Nhập ghi chú (tuỳ chọn)…"
          />
        </Field>
      </ConfirmDialog>
    </PageContainer>
  )
}

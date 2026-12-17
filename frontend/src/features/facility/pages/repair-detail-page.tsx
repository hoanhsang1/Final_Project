import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  DollarSign,
  PackagePlus,
  Play,
  Plus,
  Trash2,
  XCircle,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { toast } from 'sonner'

import { PageContainer } from '@/components/layout/page-container'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Spinner } from '@/components/ui/skeleton'
import { ErrorState } from '@/components/ui/states'
import { usePermission } from '@/features/auth/hooks'
import {
  useFacilityWorkflowMutations,
  useIncidentDetail,
  useStockComponents,
  useStockIssueRequests,
  useStockItems,
} from '@/features/facility/hooks'
import {
  COST_STATUS_LABELS,
  COST_TYPE_LABELS,
  DISPOSITION_LABELS,
  EQUIPMENT_STATUS_LABELS,
  EVENT_TYPE_LABELS,
  ISSUE_STATUS_LABELS,
  STOCK_REQUEST_STATUS_LABELS,
  type RepairDetail,
} from '@/features/facility/types'
import { ApiError } from '@/lib/api-error'
import { formatCurrency, formatDateTime } from '@/lib/format'
import { moduleState } from '@/lib/nav'

function StockRequestDialog({
  open,
  onOpenChange,
  incidentId,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  incidentId: string
}) {
  const inStockComponents = useStockComponents({ status: 'IN_STOCK' }, open)
  const stockItems = useStockItems(open)
  const mutations = useFacilityWorkflowMutations()

  const [selectedCompIds, setSelectedCompIds] = useState<string[]>([])
  const [compPick, setCompPick] = useState('')
  const [itemRows, setItemRows] = useState<{ stockItemId: string; quantity: number }[]>([])
  const [note, setNote] = useState('')
  const [error, setError] = useState<string>()

  useEffect(() => {
    if (!open) return
    setSelectedCompIds([])
    setCompPick('')
    setItemRows([])
    setNote('')
    setError(undefined)
  }, [open])

  const addSerialComponent = () => {
    if (!compPick || selectedCompIds.includes(compPick)) return
    setSelectedCompIds([...selectedCompIds, compPick])
    setCompPick('')
  }

  const addAccessoryRow = () => {
    const first = (stockItems.data ?? []).find((i) => i.isActive)
    setItemRows([...itemRows, { stockItemId: first?.id ?? '', quantity: 1 }])
  }

  const submit = () => {
    setError(undefined)
    const items = [
      ...selectedCompIds.map((componentId) => ({ componentId })),
      ...itemRows
        .filter((r) => r.stockItemId)
        .map((r) => ({ stockItemId: r.stockItemId, quantity: r.quantity })),
    ]
    if (items.length === 0) {
      setError('Vui lòng chọn ít nhất một linh kiện serial hoặc phụ kiện.')
      return
    }
    mutations.createIssueRequest.mutate(
      { incidentId, note: note.trim() || undefined, items },
      {
        onSuccess: () => {
          toast.success('Đã gửi yêu cầu xuất kho (đang chờ Trưởng phòng CSVC duyệt).')
          onOpenChange(false)
        },
        onError: (cause) => setError(ApiError.from(cause).message),
      },
    )
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xl">
        <DialogHeader>
          <DialogTitle>Tạo yêu cầu xuất kho</DialogTitle>
          <DialogDescription>
            Yêu cầu sẽ ở trạng thái Chờ duyệt cho đến khi Trưởng phòng phụ trách CSVC phê duyệt xuất kho.
          </DialogDescription>
        </DialogHeader>
        <DialogBody className="space-y-4">
          <div className="space-y-2">
            <p className="text-sm font-medium text-ink-800">Linh kiện theo serial (IN_STOCK)</p>
            <div className="flex gap-2">
              <Select value={compPick} onValueChange={setCompPick}>
                <SelectTrigger className="flex-1">
                  <SelectValue placeholder="Chọn linh kiện theo serial" />
                </SelectTrigger>
                <SelectContent>
                  {(inStockComponents.data ?? []).map((c) => (
                    <SelectItem key={c.id} value={c.id}>
                      {c.componentType} · {c.serialNumber}{' '}
                      {c.brand || c.model ? `(${[c.brand, c.model].filter(Boolean).join(' ')})` : ''}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Button type="button" variant="outline" onClick={addSerialComponent}>
                <Plus aria-hidden="true" />
                Thêm
              </Button>
            </div>
            {selectedCompIds.map((id) => {
              const comp = (inStockComponents.data ?? []).find((c) => c.id === id)
              return (
                <div
                  key={id}
                  className="flex items-center justify-between rounded border border-line px-3 py-1.5 text-xs"
                >
                  <span>
                    {comp ? `${comp.componentType} · ${comp.serialNumber}` : id}
                  </span>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    onClick={() => setSelectedCompIds(selectedCompIds.filter((x) => x !== id))}
                  >
                    <Trash2 aria-hidden="true" />
                  </Button>
                </div>
              )
            })}
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium text-ink-800">Phụ kiện không serial</p>
              <Button type="button" variant="outline" size="sm" onClick={addAccessoryRow}>
                <Plus aria-hidden="true" />
                Thêm phụ kiện
              </Button>
            </div>
            {itemRows.map((row, idx) => (
              <div key={idx} className="flex items-center gap-2">
                <Select
                  value={row.stockItemId}
                  onValueChange={(v) =>
                    setItemRows(
                      itemRows.map((item, i) => (i === idx ? { ...item, stockItemId: v } : item)),
                    )
                  }
                >
                  <SelectTrigger className="flex-1">
                    <SelectValue placeholder="Chọn phụ kiện" />
                  </SelectTrigger>
                  <SelectContent>
                    {(stockItems.data ?? [])
                      .filter((i) => i.isActive)
                      .map((item) => (
                        <SelectItem key={item.id} value={item.id}>
                          {item.itemCode} · {item.name} (Tồn: {item.quantityOnHand} {item.unit})
                        </SelectItem>
                      ))}
                  </SelectContent>
                </Select>
                <Input
                  type="number"
                  min={1}
                  className="w-24"
                  value={row.quantity}
                  onChange={(e) =>
                    setItemRows(
                      itemRows.map((item, i) =>
                        i === idx ? { ...item, quantity: Math.max(1, Number(e.target.value)) } : item,
                      ),
                    )
                  }
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  onClick={() => setItemRows(itemRows.filter((_, i) => i !== idx))}
                >
                  <Trash2 aria-hidden="true" />
                </Button>
              </div>
            ))}
          </div>

          <Field label="Ghi chú lý do">
            <Input
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Ví dụ: Cần thay thanh RAM bị lỗi chân…"
            />
          </Field>

          {error ? <p className="text-sm text-danger-600">{error}</p> : null}
        </DialogBody>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Huỷ
          </Button>
          <Button onClick={submit} isLoading={mutations.createIssueRequest.isPending}>
            Gửi yêu cầu
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

function CompleteRepairDialog({
  open,
  onOpenChange,
  incidentId,
  repair,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  incidentId: string
  repair: RepairDetail
}) {
  const mutations = useFacilityWorkflowMutations()
  const [workDescription, setWorkDescription] = useState('')
  const [replacements, setReplacements] = useState<
    { oldComponentId: string; newComponentId: string; oldDisposition: string }[]
  >([])
  const [usedItems, setUsedItems] = useState<{ stockItemId: string; quantity: number }[]>([])
  const [error, setError] = useState<string>()

  useEffect(() => {
    if (!open) return
    setWorkDescription('')
    setReplacements([])
    setUsedItems(
      repair.issuedStockItems
        .filter((i) => i.remainingQuantity > 0)
        .map((i) => ({ stockItemId: i.stockItemId, quantity: i.remainingQuantity })),
    )
    setError(undefined)
  }, [open, repair])

  const addReplacement = () => {
    setReplacements([
      ...replacements,
      {
        oldComponentId: repair.installedComponents[0]?.id ?? '',
        newComponentId: repair.issuedComponents[0]?.id ?? '',
        oldDisposition: 'FAULTY_STOCK',
      },
    ])
  }

  const submit = () => {
    setError(undefined)
    if (!workDescription.trim()) {
      setError('Vui lòng nhập mô tả công việc đã sửa.')
      return
    }
    mutations.completeRepair.mutate(
      {
        incidentId,
        input: {
          workDescription: workDescription.trim(),
          replacements: replacements.filter((r) => r.oldComponentId && r.newComponentId),
          usedItems: usedItems.filter((u) => u.quantity > 0),
        },
      },
      {
        onSuccess: () => {
          toast.success('Đã hoàn tất phiếu sửa chữa.')
          onOpenChange(false)
        },
        onError: (cause) => setError(ApiError.from(cause).message),
      },
    )
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Hoàn tất sửa chữa</DialogTitle>
          <DialogDescription>
            Ghi nhận nội dung đã sửa, thay thế linh kiện có serial (nếu có) và phụ kiện đã sử dụng.
          </DialogDescription>
        </DialogHeader>
        <DialogBody className="space-y-4">
          <Field label="Mô tả công việc đã sửa" required>
            <Textarea
              rows={3}
              value={workDescription}
              onChange={(e) => setWorkDescription(e.target.value)}
              placeholder="Ví dụ: Thay thanh RAM mới, vệ sinh khe cắm và kiểm tra boot ổn định."
            />
          </Field>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium text-ink-800">Thay thế linh kiện có serial</p>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={addReplacement}
                disabled={
                  repair.installedComponents.length === 0 || repair.issuedComponents.length === 0
                }
              >
                <Plus aria-hidden="true" />
                Thêm cặp thay thế
              </Button>
            </div>
            {repair.issuedComponents.length === 0 ? (
              <p className="text-xs text-ink-500">
                Chưa có linh kiện serial nào được duyệt xuất cho phiếu này (cần tạo yêu cầu xuất kho và được Trưởng phòng duyệt trước).
              </p>
            ) : null}
            {replacements.map((rep, idx) => (
              <div key={idx} className="grid gap-2 rounded border border-line p-2.5 sm:grid-cols-4">
                <Select
                  value={rep.oldComponentId}
                  onValueChange={(v) =>
                    setReplacements(
                      replacements.map((r, i) => (i === idx ? { ...r, oldComponentId: v } : r)),
                    )
                  }
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Linh kiện cũ" />
                  </SelectTrigger>
                  <SelectContent>
                    {repair.installedComponents.map((c) => (
                      <SelectItem key={c.id} value={c.id}>
                        Cũ: {c.componentType} · {c.serialNumber}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Select
                  value={rep.newComponentId}
                  onValueChange={(v) =>
                    setReplacements(
                      replacements.map((r, i) => (i === idx ? { ...r, newComponentId: v } : r)),
                    )
                  }
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Linh kiện mới" />
                  </SelectTrigger>
                  <SelectContent>
                    {repair.issuedComponents.map((c) => (
                      <SelectItem key={c.id} value={c.id}>
                        Mới: {c.componentType} · {c.serialNumber}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Select
                  value={rep.oldDisposition}
                  onValueChange={(v) =>
                    setReplacements(
                      replacements.map((r, i) => (i === idx ? { ...r, oldDisposition: v } : r)),
                    )
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="FAULTY_STOCK">Nhập kho hỏng</SelectItem>
                    <SelectItem value="WARRANTY">Gửi bảo hành</SelectItem>
                    <SelectItem value="SCRAPPED">Bỏ / thanh lý</SelectItem>
                  </SelectContent>
                </Select>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setReplacements(replacements.filter((_, i) => i !== idx))}
                >
                  <Trash2 aria-hidden="true" />
                  Xoá
                </Button>
              </div>
            ))}
          </div>

          {repair.issuedStockItems.some((i) => i.remainingQuantity > 0) ? (
            <div className="space-y-2">
              <p className="text-sm font-medium text-ink-800">
                Phụ kiện không serial đã sử dụng (trong số đã được duyệt xuất)
              </p>
              {usedItems.map((u, idx) => {
                const meta = repair.issuedStockItems.find((i) => i.stockItemId === u.stockItemId)
                return (
                  <div key={u.stockItemId} className="flex items-center justify-between gap-2 text-sm">
                    <span>
                      {meta?.itemCode} · {meta?.itemName} (Còn tối đa {meta?.remainingQuantity}{' '}
                      {meta?.unit})
                    </span>
                    <Input
                      type="number"
                      min={0}
                      max={meta?.remainingQuantity ?? 999}
                      className="w-24"
                      value={u.quantity}
                      onChange={(e) =>
                        setUsedItems(
                          usedItems.map((item, i) =>
                            i === idx ? { ...item, quantity: Math.max(0, Number(e.target.value)) } : item,
                          ),
                        )
                      }
                    />
                  </div>
                )
              })}
            </div>
          ) : null}

          {error ? <p className="text-sm text-danger-600">{error}</p> : null}
        </DialogBody>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Huỷ
          </Button>
          <Button onClick={submit} isLoading={mutations.completeRepair.isPending}>
            Hoàn tất sửa
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

function UnrepairableDialog({
  open,
  onOpenChange,
  incidentId,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  incidentId: string
}) {
  const mutations = useFacilityWorkflowMutations()
  const [reason, setReason] = useState('')
  const [error, setError] = useState<string>()

  useEffect(() => {
    if (!open) return
    setReason('')
    setError(undefined)
  }, [open])

  const submit = () => {
    setError(undefined)
    if (!reason.trim()) {
      setError('Vui lòng nhập lý do không sửa được.')
      return
    }
    mutations.markUnrepairable.mutate(
      { incidentId, reason: reason.trim() },
      {
        onSuccess: () => {
          toast.success('Đã đánh dấu không sửa được và chuyển máy sang Tạm không hoạt động.')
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
          <DialogTitle>Đánh dấu không sửa được</DialogTitle>
          <DialogDescription>
            Thao tác này đóng sự cố ở trạng thái Không sửa được và đưa máy ra khỏi danh sách khả dụng.
          </DialogDescription>
        </DialogHeader>
        <DialogBody className="space-y-3">
          <Alert tone="warning" title="Cảnh báo trạng thái máy">
            Máy sẽ chuyển sang trạng thái <strong>Tạm không hoạt động (out_of_service)</strong> và không được xếp lịch cho đến khi có quy trình sửa chữa bên ngoài.
          </Alert>
          <Field label="Lý do không sửa được" required>
            <Textarea
              rows={3}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Ví dụ: Hỏng IC nguồn trên mainboard, cần gửi bảo hành hãng."
            />
          </Field>
          {error ? <p className="text-sm text-danger-600">{error}</p> : null}
        </DialogBody>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Huỷ
          </Button>
          <Button
            variant="danger"
            onClick={submit}
            isLoading={mutations.markUnrepairable.isPending}
          >
            Xác nhận không sửa được
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

function DeclareCostDialog({
  open,
  onOpenChange,
  incidentId,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  incidentId: string
}) {
  const mutations = useFacilityWorkflowMutations()
  const [costType, setCostType] = useState<'PURCHASED_PART' | 'EXTERNAL_REPAIR'>('PURCHASED_PART')
  const [description, setDescription] = useState('')
  const [amount, setAmount] = useState('')
  const [error, setError] = useState<string>()

  useEffect(() => {
    if (!open) return
    setCostType('PURCHASED_PART')
    setDescription('')
    setAmount('')
    setError(undefined)
  }, [open])

  const submit = () => {
    setError(undefined)
    const numeric = Number(amount)
    if (!description.trim() || !numeric || numeric <= 0) {
      setError('Vui lòng nhập mô tả và số tiền lớn hơn 0.')
      return
    }
    mutations.declareCost.mutate(
      { incidentId, input: { costType, description: description.trim(), amount: numeric } },
      {
        onSuccess: () => {
          toast.success('Đã khai chi phí, chờ Trưởng phòng CSVC duyệt.')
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
          <DialogTitle>Khai chi phí sửa chữa</DialogTitle>
          <DialogDescription>
            Chỉ khai khi phải mua kèm linh kiện hoặc chi phí sửa chữa bên ngoài.
          </DialogDescription>
        </DialogHeader>
        <DialogBody className="space-y-3">
          <Field label="Loại chi phí" required>
            <Select
              value={costType}
              onValueChange={(v) => setCostType(v as 'PURCHASED_PART' | 'EXTERNAL_REPAIR')}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="PURCHASED_PART">Mua linh kiện</SelectItem>
                <SelectItem value="EXTERNAL_REPAIR">Sửa chữa bên ngoài</SelectItem>
              </SelectContent>
            </Select>
          </Field>
          <Field label="Nội dung chi phí" required>
            <Input
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Ví dụ: Mua nguồn 500W thay thế"
            />
          </Field>
          <Field label="Số tiền (VNĐ)" required>
            <Input
              type="number"
              min={1000}
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="850000"
            />
          </Field>
          {error ? <p className="text-sm text-danger-600">{error}</p> : null}
        </DialogBody>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Huỷ
          </Button>
          <Button onClick={submit} isLoading={mutations.declareCost.isPending}>
            Gửi duyệt chi phí
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

export function RepairDetailPage() {
  const { incidentId } = useParams<{ incidentId: string }>()
  const { session } = usePermission()
  const facilityState = moduleState(session, 'FACILITY_MANAGEMENT')
  const writable = facilityState !== 'disabled' && facilityState !== 'locked' && facilityState !== 'not_registered'

  const detail = useIncidentDetail(incidentId ?? null)
  const stockRequests = useStockIssueRequests(
    incidentId ? { incidentId } : undefined,
    Boolean(incidentId),
  )
  const mutations = useFacilityWorkflowMutations()

  const [stockReqOpen, setStockReqOpen] = useState(false)
  const [completeOpen, setCompleteOpen] = useState(false)
  const [unrepairableOpen, setUnrepairableOpen] = useState(false)
  const [costOpen, setCostOpen] = useState(false)

  const inc = detail.data?.incident
  const repair = detail.data?.repair
  const timeline = detail.data?.timeline ?? []
  const isAssignedToMe = Boolean(inc && session?.user?.id === inc.assignedTo)
  const canActAsRepairer = writable && isAssignedToMe

  return (
    <PageContainer>
      <PageHeader
        eyebrow="Cơ sở vật chất · Phiếu sửa chữa"
        title={inc ? `${inc.assetCode} · ${inc.equipmentName}` : 'Chi tiết phiếu sửa'}
        description={inc?.description ?? 'Thông tin sự cố, vật tư và dòng thời gian xử lý.'}
        actions={
          <div className="flex flex-wrap gap-2">
            <Link to="/dao-tao/co-so-vat-chat/sua-chua">
              <Button variant="outline" size="sm">
                <ArrowLeft aria-hidden="true" />
                Việc sửa của tôi
              </Button>
            </Link>
            {canActAsRepairer && inc?.status === 'assigned' ? (
              <Button
                size="sm"
                onClick={() =>
                  mutations.startRepair.mutate(inc.id, {
                    onSuccess: () => toast.success('Đã bắt đầu sửa chữa.'),
                    onError: (cause) => toast.error(ApiError.from(cause).message),
                  })
                }
                isLoading={mutations.startRepair.isPending}
              >
                <Play aria-hidden="true" />
                Bắt đầu sửa
              </Button>
            ) : null}
            {canActAsRepairer && (inc?.status === 'assigned' || inc?.status === 'in_progress') ? (
              <>
                <Button variant="outline" size="sm" onClick={() => setStockReqOpen(true)}>
                  <PackagePlus aria-hidden="true" />
                  Yêu cầu xuất kho
                </Button>
                <Button variant="outline" size="sm" onClick={() => setCostOpen(true)}>
                  <DollarSign aria-hidden="true" />
                  Khai chi phí
                </Button>
                <Button variant="danger" size="sm" onClick={() => setUnrepairableOpen(true)}>
                  <XCircle aria-hidden="true" />
                  Không sửa được
                </Button>
              </>
            ) : null}
            {canActAsRepairer && inc?.status === 'in_progress' && repair ? (
              <Button size="sm" onClick={() => setCompleteOpen(true)}>
                <CheckCircle2 aria-hidden="true" />
                Hoàn tất sửa
              </Button>
            ) : null}
          </div>
        }
        meta={
          inc ? (
            <>
              <Badge
                tone={
                  inc.status === 'resolved'
                    ? 'success'
                    : inc.status === 'unresolved'
                      ? 'danger'
                      : inc.status === 'open'
                        ? 'warning'
                        : 'info'
                }
                dot
              >
                {ISSUE_STATUS_LABELS[inc.status] ?? inc.status}
              </Badge>
              <Badge tone={inc.equipmentStatus === 'in_use' ? 'success' : 'danger'}>
                Máy: {EQUIPMENT_STATUS_LABELS[inc.equipmentStatus] ?? inc.equipmentStatus}
              </Badge>
              {inc.escalationLevel > 0 ? (
                <Badge tone="danger">
                  <AlertTriangle className="mr-1 size-3" aria-hidden="true" />
                  Leo thang cấp {inc.escalationLevel}
                </Badge>
              ) : null}
            </>
          ) : undefined
        }
      />

      {detail.isLoading ? (
        <div className="mt-6">
          <Spinner label="Đang tải chi tiết phiếu sửa…" />
        </div>
      ) : null}
      {detail.isError ? (
        <div className="mt-6">
          <ErrorState
            title="Không tải được chi tiết phiếu sửa"
            description={ApiError.from(detail.error).message}
            onRetry={() => void detail.refetch()}
          />
        </div>
      ) : null}

      {inc ? (
        <div className="mt-6 grid gap-6 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-7">
            <Card>
              <CardHeader>
                <CardTitle>Thông tin máy & sự cố</CardTitle>
              </CardHeader>
              <CardContent className="grid gap-2 text-sm sm:grid-cols-2">
                <p>
                  <span className="text-ink-500">Phòng:</span> {inc.roomName ?? '—'}
                </p>
                <p>
                  <span className="text-ink-500">Serial máy:</span> {inc.serialNumber ?? '—'}
                </p>
                <p>
                  <span className="text-ink-500">Người báo:</span>{' '}
                  {inc.reportedByName ?? inc.reportedBy}
                </p>
                <p>
                  <span className="text-ink-500">Người sửa:</span>{' '}
                  {inc.assignedToName ?? inc.assignedTo ?? 'Chưa giao'}
                </p>
                <p>
                  <span className="text-ink-500">Báo lúc:</span> {formatDateTime(inc.createdAt)}
                </p>
                <p>
                  <span className="text-ink-500">Giao lúc:</span> {formatDateTime(inc.assignedAt)}
                </p>
                {repair?.workDescription ? (
                  <p className="sm:col-span-2">
                    <span className="text-ink-500">Kết quả sửa:</span> {repair.workDescription}
                  </p>
                ) : null}
                {repair?.unrepairableReason ? (
                  <p className="text-danger-600 sm:col-span-2">
                    Lý do không sửa được: {repair.unrepairableReason}
                  </p>
                ) : null}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Yêu cầu xuất kho của phiếu ({(stockRequests.data ?? []).length})</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 text-sm">
                {(stockRequests.data ?? []).length === 0 ? (
                  <p className="text-ink-500">Chưa có yêu cầu xuất kho cho phiếu sửa này.</p>
                ) : null}
                {(stockRequests.data ?? []).map((req) => (
                  <div key={req.id} className="rounded-lg border border-line p-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-medium text-ink-900">
                        Tạo lúc {formatDateTime(req.createdAt)}
                      </span>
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
                      >
                        {STOCK_REQUEST_STATUS_LABELS[req.status] ?? req.status}
                      </Badge>
                    </div>
                    <ul className="mt-1.5 list-inside list-disc text-xs text-ink-700">
                      {req.items.map((item) => (
                        <li key={item.id}>
                          {item.componentId
                            ? `${item.componentType} · Serial: ${item.componentSerial}`
                            : `${item.itemCode} · ${item.itemName} — ${item.quantity} ${item.unit ?? ''}`}
                        </li>
                      ))}
                    </ul>
                    {req.decisionNote ? (
                      <p className="mt-1 text-xs text-ink-500">
                        Ghi chú duyệt: {req.decisionNote} ({req.decidedByName ?? req.decidedBy})
                      </p>
                    ) : null}
                  </div>
                ))}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Chi phí sửa chữa ({(repair?.costs ?? []).length})</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2.5 text-sm">
                {(repair?.costs ?? []).length === 0 ? (
                  <p className="text-ink-500">Chưa có khoản chi phí nào được khai.</p>
                ) : null}
                {(repair?.costs ?? []).map((cost) => (
                  <div
                    key={cost.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded border border-line p-3"
                  >
                    <div>
                      <p className="font-medium text-ink-900">
                        {COST_TYPE_LABELS[cost.costType] ?? cost.costType}: {cost.description}
                      </p>
                      <p className="text-xs text-ink-500">
                        {formatCurrency(cost.amount)} · Khai lúc {formatDateTime(cost.declaredAt)}
                      </p>
                      {cost.decisionNote ? (
                        <p className="text-xs text-ink-500">Ghi chú: {cost.decisionNote}</p>
                      ) : null}
                    </div>
                    <Badge
                      tone={
                        cost.status === 'APPROVED'
                          ? 'success'
                          : cost.status === 'REJECTED'
                            ? 'danger'
                            : 'warning'
                      }
                    >
                      {COST_STATUS_LABELS[cost.status] ?? cost.status}
                    </Badge>
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>

          <div className="space-y-6 lg:col-span-5">
            {repair && repair.replacements.length > 0 ? (
              <Card>
                <CardHeader>
                  <CardTitle>Linh kiện đã thay thế</CardTitle>
                </CardHeader>
                <CardContent className="space-y-2 text-xs">
                  {repair.replacements.map((rep) => (
                    <div key={rep.id} className="rounded border border-line p-2.5">
                      <p className="font-medium text-ink-900">
                        {rep.oldComponentType}: {rep.oldSerial} → {rep.newSerial}
                      </p>
                      <p className="text-ink-500">
                        Xử lý linh kiện cũ:{' '}
                        {DISPOSITION_LABELS[rep.oldDisposition] ?? rep.oldDisposition}
                      </p>
                    </div>
                  ))}
                </CardContent>
              </Card>
            ) : null}

            <Card>
              <CardHeader>
                <CardTitle>Dòng thời gian sự cố</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 text-sm">
                {timeline.map((ev) => (
                  <div key={ev.id} className="border-l-2 border-jade-200 pl-3">
                    <p className="font-medium text-ink-900">
                      {EVENT_TYPE_LABELS[ev.eventType] ?? ev.eventType}
                    </p>
                    <p className="text-xs text-ink-500">
                      {formatDateTime(ev.createdAt)}
                      {ev.actorName ? ` · ${ev.actorName}` : ''}
                    </p>
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>
        </div>
      ) : null}

      {inc ? (
        <>
          <StockRequestDialog
            open={stockReqOpen}
            onOpenChange={setStockReqOpen}
            incidentId={inc.id}
          />
          {repair ? (
            <CompleteRepairDialog
              open={completeOpen}
              onOpenChange={setCompleteOpen}
              incidentId={inc.id}
              repair={repair}
            />
          ) : null}
          <UnrepairableDialog
            open={unrepairableOpen}
            onOpenChange={setUnrepairableOpen}
            incidentId={inc.id}
          />
          <DeclareCostDialog open={costOpen} onOpenChange={setCostOpen} incidentId={inc.id} />
        </>
      ) : null}
    </PageContainer>
  )
}

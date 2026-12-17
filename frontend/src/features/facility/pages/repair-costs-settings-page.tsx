import { Check, Plus, Save, Settings2, Trash2, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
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
import { EmptyState } from '@/components/ui/feedback'
import { Field, Input } from '@/components/ui/input'
import { PageHeader } from '@/components/ui/page-header'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Spinner } from '@/components/ui/skeleton'
import { ErrorState } from '@/components/ui/states'
import { Switch } from '@/components/ui/switch'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { usePermission } from '@/features/auth/hooks'
import {
  useEscalationSettings,
  useFacilityWorkflowMutations,
  useIsFacilityHead,
  useRepairCosts,
} from '@/features/facility/hooks'
import {
  COST_STATUS_LABELS,
  COST_TYPE_LABELS,
  type EscalationRule,
  type RepairCost,
} from '@/features/facility/types'
import { ApiError } from '@/lib/api-error'
import { formatCurrency, formatDateTime } from '@/lib/format'
import { moduleState } from '@/lib/nav'
import { PERM } from '@/lib/permissions'

export function RepairCostsSettingsPage() {
  const { can, session } = usePermission()
  const facilityState = moduleState(session, 'FACILITY_MANAGEMENT')
  const writable = facilityState !== 'disabled' && facilityState !== 'locked' && facilityState !== 'not_registered'
  const headQuery = useIsFacilityHead()
  const isFacilityHead = Boolean(headQuery.data)
  const canApproveCost = writable && isFacilityHead && can(PERM.facilityRepairApproveCost)
  const canSettings = isFacilityHead && can(PERM.facilityRepairSettings)

  const [costStatus, setCostStatus] = useState('PENDING_APPROVAL')
  const costs = useRepairCosts({ status: costStatus || undefined })
  const settings = useEscalationSettings(canSettings)
  const mutations = useFacilityWorkflowMutations()

  const [deciding, setDeciding] = useState<{ cost: RepairCost; mode: 'approve' | 'reject' } | null>(
    null,
  )
  const [note, setNote] = useState('')
  const [rules, setRules] = useState<EscalationRule[]>([])
  const [ruleError, setRuleError] = useState<string>()

  useEffect(() => {
    if (settings.data) {
      setRules(settings.data)
    }
  }, [settings.data])

  const saveRules = () => {
    setRuleError(undefined)
    if (rules.length === 0) {
      setRuleError('Cần ít nhất một cấp leo thang.')
      return
    }
    const sorted = [...rules].sort((a, b) => a.level - b.level)
    let prev = 0
    for (const r of sorted) {
      if (r.afterMinutes <= prev) {
        setRuleError('Số phút giữa các cấp phải lớn hơn 0 và tăng dần theo cấp.')
        return
      }
      prev = r.afterMinutes
    }
    mutations.updateEscalation.mutate(sorted, {
      onSuccess: () => toast.success('Đã lưu cấu hình quy tắc leo thang.'),
      onError: (cause) => setRuleError(ApiError.from(cause).message),
    })
  }

  return (
    <PageContainer>
      <PageHeader
        eyebrow="Cơ sở vật chất · Quản trị sửa chữa"
        title="Duyệt chi phí & cấu hình leo thang"
        description="Phê duyệt chi phí mua linh kiện / sửa ngoài và thiết lập ngưỡng cảnh báo leo thang."
      />

      <Tabs defaultValue="costs" className="mt-6">
        <TabsList>
          <TabsTrigger value="costs">Chi phí sửa chữa ({(costs.data ?? []).length})</TabsTrigger>
          {canSettings ? (
            <TabsTrigger value="escalation">
              <Settings2 className="mr-1.5 size-3.5" aria-hidden="true" />
              Cấu hình leo thang
            </TabsTrigger>
          ) : null}
        </TabsList>

        <TabsContent value="costs" className="space-y-3">
          <div className="flex items-end gap-3">
            <Field label="Trạng thái" labelSize="sm">
              <Select
                value={costStatus || 'all'}
                onValueChange={(v) => setCostStatus(v === 'all' ? '' : v)}
              >
                <SelectTrigger className="sm:w-52">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Tất cả</SelectItem>
                  <SelectItem value="PENDING_APPROVAL">Chờ duyệt</SelectItem>
                  <SelectItem value="APPROVED">Đã duyệt</SelectItem>
                  <SelectItem value="REJECTED">Từ chối</SelectItem>
                </SelectContent>
              </Select>
            </Field>
          </div>

          {costs.isLoading ? <Spinner label="Đang tải danh sách chi phí…" /> : null}
          {costs.isError ? (
            <ErrorState
              title="Không tải được danh sách chi phí"
              description={ApiError.from(costs.error).message}
              onRetry={() => void costs.refetch()}
            />
          ) : null}
          {!costs.isLoading && !costs.isError && (costs.data ?? []).length === 0 ? (
            <EmptyState
              title="Chưa có khoản chi phí nào"
              description="Chi phí phát sinh được người sửa khai tại chi tiết phiếu sửa chữa."
            />
          ) : null}

          {(costs.data ?? []).map((cost) => {
            const isSelf = cost.declaredBy === session?.user?.id
            return (
              <Card key={cost.id}>
                <CardContent className="flex flex-col gap-3 pt-5 sm:flex-row sm:items-center sm:justify-between">
                  <div className="space-y-1 text-sm">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-medium text-ink-900">
                        {cost.equipmentName} — {COST_TYPE_LABELS[cost.costType] ?? cost.costType}
                      </p>
                      <Badge
                        tone={
                          cost.status === 'APPROVED'
                            ? 'success'
                            : cost.status === 'REJECTED'
                              ? 'danger'
                              : 'warning'
                        }
                        dot
                      >
                        {COST_STATUS_LABELS[cost.status] ?? cost.status}
                      </Badge>
                      <span className="font-semibold text-ink-900">
                        {formatCurrency(cost.amount)}
                      </span>
                    </div>
                    <p className="text-ink-700">{cost.description}</p>
                    <p className="text-xs text-ink-500">
                      Người khai: {cost.declaredByName ?? cost.declaredBy} ·{' '}
                      {formatDateTime(cost.declaredAt)}
                      {cost.decisionNote ? ` · Ghi chú duyệt: ${cost.decisionNote}` : ''}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Link to={`/dao-tao/co-so-vat-chat/sua-chua/${cost.incidentId}`}>
                      <Button variant="ghost" size="sm">
                        Xem phiếu
                      </Button>
                    </Link>
                    {canApproveCost && cost.status === 'PENDING_APPROVAL' ? (
                      isSelf ? (
                        <span className="text-xs text-ink-500">Không thể tự duyệt</span>
                      ) : (
                        <>
                          <Button
                            size="sm"
                            onClick={() => {
                              setNote('')
                              setDeciding({ cost, mode: 'approve' })
                            }}
                          >
                            <Check aria-hidden="true" />
                            Duyệt
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => {
                              setNote('')
                              setDeciding({ cost, mode: 'reject' })
                            }}
                          >
                            <X aria-hidden="true" />
                            Từ chối
                          </Button>
                        </>
                      )
                    ) : null}
                  </div>
                </CardContent>
              </Card>
            )
          })}
        </TabsContent>

        {canSettings ? (
          <TabsContent value="escalation">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle>Quy tắc leo thang cảnh báo (cấp tổ chức)</CardTitle>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    const nextLevel =
                      rules.length === 0 ? 1 : Math.max(...rules.map((r) => r.level)) + 1
                    const nextMin =
                      rules.length === 0 ? 60 : Math.max(...rules.map((r) => r.afterMinutes)) + 60
                    setRules([...rules, { level: nextLevel, afterMinutes: nextMin, enabled: true }])
                  }}
                >
                  <Plus aria-hidden="true" />
                  Thêm cấp
                </Button>
              </CardHeader>
              <CardContent className="space-y-4">
                <p className="text-sm text-ink-600">
                  Khi sự cố ở trạng thái Đã giao nhưng chưa bắt đầu sửa quá số phút cấu hình, hệ thống gửi cảnh báo cho Trưởng phòng phụ trách CSVC.
                </p>
                {settings.isLoading ? <Spinner label="Đang tải cấu hình…" /> : null}
                {rules.map((rule, idx) => (
                  <div
                    key={rule.level}
                    className="grid items-center gap-3 rounded-lg border border-line p-3 sm:grid-cols-4"
                  >
                    <div>
                      <p className="text-sm font-medium text-ink-900">Cấp {rule.level}</p>
                    </div>
                    <Field label="Sau số phút (từ lúc giao)" labelSize="sm">
                      <Input
                        type="number"
                        min={1}
                        disabled={!writable}
                        value={rule.afterMinutes}
                        onChange={(e) =>
                          setRules(
                            rules.map((r, i) =>
                              i === idx
                                ? { ...r, afterMinutes: Math.max(1, Number(e.target.value)) }
                                : r,
                            ),
                          )
                        }
                      />
                    </Field>
                    <div className="flex items-center gap-2">
                      <Switch
                        checked={rule.enabled}
                        disabled={!writable}
                        label={`Bật cấp leo thang ${rule.level}`}
                        onCheckedChange={(checked) =>
                          setRules(
                            rules.map((r, i) => (i === idx ? { ...r, enabled: checked } : r)),
                          )
                        }
                      />
                      <span className="text-sm text-ink-700">
                        {rule.enabled ? 'Đang bật' : 'Đang tắt'}
                      </span>
                    </div>
                    <div className="flex justify-end">
                      {rules.length > 1 && writable ? (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setRules(rules.filter((_, i) => i !== idx))}
                        >
                          <Trash2 aria-hidden="true" />
                          Xoá
                        </Button>
                      ) : null}
                    </div>
                  </div>
                ))}
                {ruleError ? <p className="text-sm text-danger-600">{ruleError}</p> : null}
                {writable ? (
                  <div className="flex justify-end">
                    <Button onClick={saveRules} isLoading={mutations.updateEscalation.isPending}>
                      <Save aria-hidden="true" />
                      Lưu cấu hình leo thang
                    </Button>
                  </div>
                ) : null}
              </CardContent>
            </Card>
          </TabsContent>
        ) : null}
      </Tabs>

      <Dialog open={Boolean(deciding)} onOpenChange={(open) => !open && setDeciding(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {deciding?.mode === 'approve' ? 'Duyệt chi phí sửa chữa' : 'Từ chối chi phí sửa chữa'}
            </DialogTitle>
            <DialogDescription>
              {deciding
                ? `${deciding.cost.equipmentName} — ${formatCurrency(deciding.cost.amount)}`
                : ''}
            </DialogDescription>
          </DialogHeader>
          <DialogBody className="space-y-3">
            <Field label="Ghi chú quyết định">
              <Input
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Nhập ghi chú…"
              />
            </Field>
          </DialogBody>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeciding(null)}>
              Huỷ
            </Button>
            <Button
              variant={deciding?.mode === 'reject' ? 'danger' : 'primary'}
              onClick={() => {
                if (!deciding) return
                const payload = { id: deciding.cost.id, note: note.trim() || undefined }
                const handlers = {
                  onSuccess: () => {
                    toast.success(
                      deciding.mode === 'approve' ? 'Đã duyệt chi phí.' : 'Đã từ chối chi phí.',
                    )
                    setDeciding(null)
                  },
                  onError: (cause: unknown) => toast.error(ApiError.from(cause).message),
                }
                if (deciding.mode === 'approve') mutations.approveCost.mutate(payload, handlers)
                else mutations.rejectCost.mutate(payload, handlers)
              }}
              isLoading={mutations.approveCost.isPending || mutations.rejectCost.isPending}
            >
              {deciding?.mode === 'approve' ? 'Xác nhận duyệt' : 'Xác nhận từ chối'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </PageContainer>
  )
}

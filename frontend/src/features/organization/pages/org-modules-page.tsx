import { useQuery } from '@tanstack/react-query'
import { Blocks, KeyRound, ShieldAlert, ShieldCheck, Users } from 'lucide-react'

import { PageContainer } from '@/components/layout/page-container'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Alert } from '@/components/ui/feedback'
import { PageHeader } from '@/components/ui/page-header'
import { Skeleton } from '@/components/ui/skeleton'
import { ErrorState } from '@/components/ui/states'
import { useOrgModules } from '@/features/organization/hooks'
import { ApiError } from '@/lib/api-error'
import { api } from '@/services/http'

interface LicenseStatusResponse {
  status: 'ENABLED' | 'INVALID'
  licenseId?: string
  orgName?: string
  organizationId?: string
  allowedModules?: string[]
  issuedAt?: string
  licenseVersion?: number
  perpetual?: boolean
  unlimitedUsers?: boolean
  reason?: string
}

const STATUS_LABEL: Record<string, string> = {
  ENABLED: 'Đang kích hoạt',
  active: 'Đang kích hoạt',
  DISABLED: 'Chưa cấp phép',
  disabled: 'Chưa cấp phép',
  INVALID: 'License không hợp lệ',
}

export function OrgModulesPage() {
  const modulesQuery = useOrgModules()
  const licenseQuery = useQuery({
    queryKey: ['license', 'status'],
    queryFn: async () => {
      const { data } = await api.get<LicenseStatusResponse>('/api/v1/license/status')
      return data
    },
  })

  const modules = modulesQuery.data ?? []
  const license = licenseQuery.data
  const activeCount = modules.filter(
    (module) => module.status === 'ENABLED' || module.status === 'active',
  ).length

  if (modulesQuery.isError) {
    const apiError = ApiError.from(modulesQuery.error)
    return (
      <PageContainer>
        <PageHeader
          eyebrow="Tổ chức · Bản quyền"
          title="Bản quyền & Module"
          description="Trạng thái License và danh sách module được cấp phép cho tổ chức."
        />
        <ErrorState
          className="mt-6"
          title="Không tải được thông tin module"
          description={apiError.message}
          onRetry={() => void modulesQuery.refetch()}
        />
      </PageContainer>
    )
  }

  return (
    <PageContainer>
      <PageHeader
        eyebrow="Tổ chức · Bản quyền"
        title="Bản quyền & Module"
        description="Thông tin License On-Premise và danh sách module được phép sử dụng. Chỉ kỹ sư triển khai mới có quyền kích hoạt hoặc cập nhật License."
        actions={
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              void modulesQuery.refetch()
              void licenseQuery.refetch()
            }}
          >
            Làm mới
          </Button>
        }
        meta={
          <Badge tone="brand">
            {activeCount}/{modules.length} module đang kích hoạt
          </Badge>
        }
      />

      {license?.status === 'INVALID' ? (
        <Alert tone="warning" className="mt-5" title="Chưa kích hoạt License hợp lệ">
          {license.reason ?? 'Hệ thống chưa có License Key hợp lệ.'} Vui lòng liên hệ kỹ sư triển
          khai để nạp License.
        </Alert>
      ) : null}

      <Card className="mt-5">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <KeyRound className="size-4 text-jade-700" aria-hidden="true" />
            Thông tin License (Chỉ đọc)
          </CardTitle>
        </CardHeader>
        <CardContent>
          {licenseQuery.isLoading ? (
            <Skeleton className="h-20 rounded-md" />
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <p className="text-2xs uppercase tracking-wider text-ink-400">Mã License</p>
                <p className="mt-1 font-mono text-sm font-semibold text-ink-900">
                  {license?.licenseId ?? 'Chưa có'}
                </p>
              </div>
              <div>
                <p className="text-2xs uppercase tracking-wider text-ink-400">Tổ chức</p>
                <p className="mt-1 text-sm font-semibold text-ink-900">
                  {license?.orgName ?? '—'}
                </p>
              </div>
              <div>
                <p className="text-2xs uppercase tracking-wider text-ink-400">Trạng thái bản quyền</p>
                <div className="mt-1 flex items-center gap-2">
                  <Badge
                    tone={license?.status === 'ENABLED' ? 'success' : 'warning'}
                    dot
                  >
                    {license?.status === 'ENABLED' ? 'Đang hoạt động · Vĩnh viễn' : 'Chưa hợp lệ'}
                  </Badge>
                </div>
              </div>
              <div>
                <p className="text-2xs uppercase tracking-wider text-ink-400">Phạm vi tài khoản</p>
                <p className="mt-1 flex items-center gap-1.5 text-sm font-semibold text-ink-900">
                  <Users className="size-4 text-ink-400" aria-hidden="true" />
                  Không giới hạn số lượng
                </p>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      <div className="mt-5 grid gap-4 md:grid-cols-2">
        {modulesQuery.isLoading
          ? Array.from({ length: 4 }).map((_, index) => (
              <Skeleton key={index} className="h-[116px] rounded-lg" />
            ))
          : modules.map((module) => {
              const isEnabled = module.status === 'ENABLED' || module.status === 'active'
              return (
                <Card key={module.code} className="overflow-hidden">
                  <CardContent className="flex items-start gap-3 py-4">
                    <span className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-md bg-jade-50 text-jade-700">
                      <Blocks className="size-4" aria-hidden="true" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <p className="text-sm font-semibold text-ink-900">{module.name}</p>
                        {isEnabled ? (
                          <Badge tone="success" size="sm">
                            <ShieldCheck className="size-3" aria-hidden="true" />
                            Đã cấp phép
                          </Badge>
                        ) : (
                          <Badge tone="neutral" size="sm">
                            <ShieldAlert className="size-3" aria-hidden="true" />
                            {STATUS_LABEL[module.status] ?? module.status}
                          </Badge>
                        )}
                      </div>
                      <p className="mt-1 text-xs text-ink-500">
                        {isEnabled
                          ? 'Đã kích hoạt trong gói License hiện tại'
                          : 'Không nằm trong gói License hiện tại'}
                      </p>
                    </div>
                  </CardContent>
                </Card>
              )
            })}
      </div>
    </PageContainer>
  )
}

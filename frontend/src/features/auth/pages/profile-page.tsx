import { useQuery } from '@tanstack/react-query'
import {
  BadgeCheck,
  Building2,
  Calendar,
  GraduationCap,
  KeyRound,
  LogOut,
  Mail,
  Phone,
  ShieldCheck,
  UserRound,
} from 'lucide-react'
import { Link } from 'react-router-dom'

import { PageContainer } from '@/components/layout/page-container'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { PageHeader } from '@/components/ui/page-header'
import { Spinner } from '@/components/ui/skeleton'
import { ErrorState } from '@/components/ui/states'
import { useLogout, useSession } from '@/features/auth/hooks'
import { ApiError } from '@/lib/api-error'
import { getInitials } from '@/lib/format'
import { api } from '@/services/http'

interface UserProfileResponse {
  userId: string
  fullName: string | null
  staffCode: string | null
  studentCode: string | null
  email: string | null
  phone: string | null
  dateOfBirth: string | null
  departmentName: string | null
  positionNames: string[]
  className: string | null
  status: string | null
}

function roleLabel(roles: string[]): string {
  if (roles.includes('SUPER_ADMIN')) return 'Quản trị hệ thống'
  if (roles.some((role) => role === 'OWNER' || role === 'ORG_OWNER')) return 'Chủ tổ chức'
  if (roles.includes('MANAGER')) return 'Quản lý phòng ban'
  if (roles.includes('TEACHER')) return 'Giáo viên'
  if (roles.includes('STUDENT')) return 'Sinh viên'
  return 'Nhân viên'
}

export function ProfilePage() {
  const session = useSession()
  const logout = useLogout()

  const profileQuery = useQuery({
    queryKey: ['users', 'me', 'profile'],
    enabled: Boolean(session),
    queryFn: async () => {
      const { data } = await api.get<UserProfileResponse>('/users/me/profile')
      return data
    },
  })

  if (!session) return null

  const profile = profileQuery.data
  const displayName = profile?.fullName ?? session.user.fullName ?? session.user.username
  const email = profile?.email ?? session.user.email ?? '—'
  const phone = profile?.phone ?? '—'
  const positionsText =
    profile?.positionNames && profile.positionNames.length > 0
      ? profile.positionNames.join(', ')
      : roleLabel(session.roles)
  const dobText = profile?.dateOfBirth
    ? new Intl.DateTimeFormat('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' }).format(
        new Date(profile.dateOfBirth),
      )
    : null

  return (
    <PageContainer>
      <PageHeader
        eyebrow="Cá nhân"
        title="Hồ sơ cá nhân"
        actions={
          <>
            <Button variant="outline" size="sm" asChild>
              <Link to="/doi-mat-khau">
                <KeyRound aria-hidden="true" />
                Đổi mật khẩu
              </Link>
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => logout.mutate()}
              disabled={logout.isPending}
            >
              <LogOut aria-hidden="true" />
              Đăng xuất
            </Button>
          </>
        }
      />

      <div className="mt-6 grid gap-5 lg:grid-cols-3">
        <Card className="lg:col-span-1">
          <CardContent className="flex flex-col items-center py-7 text-center">
            <Avatar size="lg" className="size-16 text-lg">
              <AvatarFallback>{getInitials(displayName)}</AvatarFallback>
            </Avatar>
            <h2 className="mt-3 text-lg font-semibold text-ink-900">{displayName}</h2>
            <p className="text-sm text-ink-500">@{session.user.username}</p>
            <div className="mt-3 flex flex-wrap items-center justify-center gap-1.5">
              <Badge tone="brand">{roleLabel(session.roles)}</Badge>
              {session.user.mustChangePassword ? (
                <Badge tone="warning">Đang dùng mật khẩu tạm</Badge>
              ) : (
                <Badge tone="success">Đang hoạt động</Badge>
              )}
            </div>
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Thông tin cá nhân</CardTitle>
          </CardHeader>
          <CardContent className="pt-2">
            {profileQuery.isLoading ? <Spinner label="Đang tải hồ sơ…" /> : null}
            {profileQuery.isError ? (
              <ErrorState
                title="Không tải được thông tin hồ sơ"
                description={ApiError.from(profileQuery.error).message}
                onRetry={() => void profileQuery.refetch()}
              />
            ) : (
              <dl className="grid gap-4 text-sm sm:grid-cols-2">
                <div className="space-y-1">
                  <dt className="flex items-center gap-2 text-xs text-ink-500">
                    <UserRound className="size-4" aria-hidden="true" />
                    Họ và tên
                  </dt>
                  <dd className="font-medium text-ink-900">{displayName}</dd>
                </div>

                {profile?.staffCode ? (
                  <div className="space-y-1">
                    <dt className="flex items-center gap-2 text-xs text-ink-500">
                      <BadgeCheck className="size-4" aria-hidden="true" />
                      Mã nhân sự
                    </dt>
                    <dd className="font-medium text-ink-900">{profile.staffCode}</dd>
                  </div>
                ) : null}

                {profile?.studentCode ? (
                  <div className="space-y-1">
                    <dt className="flex items-center gap-2 text-xs text-ink-500">
                      <GraduationCap className="size-4" aria-hidden="true" />
                      Mã sinh viên
                    </dt>
                    <dd className="font-medium text-ink-900">{profile.studentCode}</dd>
                  </div>
                ) : null}

                <div className="space-y-1">
                  <dt className="flex items-center gap-2 text-xs text-ink-500">
                    <Mail className="size-4" aria-hidden="true" />
                    Email
                  </dt>
                  <dd className="font-medium text-ink-900">{email}</dd>
                </div>

                <div className="space-y-1">
                  <dt className="flex items-center gap-2 text-xs text-ink-500">
                    <Phone className="size-4" aria-hidden="true" />
                    Số điện thoại
                  </dt>
                  <dd className="font-medium text-ink-900">{phone}</dd>
                </div>

                {dobText ? (
                  <div className="space-y-1">
                    <dt className="flex items-center gap-2 text-xs text-ink-500">
                      <Calendar className="size-4" aria-hidden="true" />
                      Ngày sinh
                    </dt>
                    <dd className="font-medium text-ink-900">{dobText}</dd>
                  </div>
                ) : null}

                <div className="space-y-1">
                  <dt className="flex items-center gap-2 text-xs text-ink-500">
                    <Building2 className="size-4" aria-hidden="true" />
                    Tổ chức
                  </dt>
                  <dd className="font-medium text-ink-900">
                    {session.user.organizationName ?? 'Tổ chức hiện tại'}
                  </dd>
                </div>

                {profile?.className ? (
                  <div className="space-y-1">
                    <dt className="flex items-center gap-2 text-xs text-ink-500">
                      <GraduationCap className="size-4" aria-hidden="true" />
                      Lớp học
                    </dt>
                    <dd className="font-medium text-ink-900">{profile.className}</dd>
                  </div>
                ) : (
                  <div className="space-y-1">
                    <dt className="flex items-center gap-2 text-xs text-ink-500">
                      <Building2 className="size-4" aria-hidden="true" />
                      Đơn vị / Phòng ban
                    </dt>
                    <dd className="font-medium text-ink-900">
                      {profile?.departmentName ?? 'Cấp tổ chức'}
                    </dd>
                  </div>
                )}

                <div className="space-y-1">
                  <dt className="flex items-center gap-2 text-xs text-ink-500">
                    <ShieldCheck className="size-4" aria-hidden="true" />
                    {profile?.studentCode ? 'Vai trò' : 'Chức vụ / Vai trò'}
                  </dt>
                  <dd className="font-medium text-ink-900">{positionsText}</dd>
                </div>
              </dl>
            )}
          </CardContent>
        </Card>
      </div>
    </PageContainer>
  )
}

import { screen } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { orgModulesApi } from '@/features/organization/api'
import type * as OrganizationApi from '@/features/organization/api'
import { OrgModulesPage } from '@/features/organization/pages/org-modules-page'
import type { OrganizationModule } from '@/features/organization/types'
import { ApiError } from '@/lib/api-error'
import { api } from '@/services/http'
import { renderPage, signInAs } from '@/tests/render-page'

vi.mock('@/features/organization/api', async (importOriginal) => {
  const actual = await importOriginal<typeof OrganizationApi>()
  return {
    ...actual,
    orgModulesApi: {
      ...actual.orgModulesApi,
      mine: vi.fn(),
    },
  }
})

const modules: OrganizationModule[] = [
  { code: 'STUDENT_MANAGEMENT', name: 'Quản lý đào tạo', isCore: false, status: 'ENABLED', lockedByAdmin: false },
  { code: 'FACILITY_MANAGEMENT', name: 'Quản lý cơ sở vật chất', isCore: false, status: 'DISABLED', lockedByAdmin: false },
]

beforeEach(() => {
  vi.mocked(orgModulesApi.mine).mockResolvedValue(modules)
  vi.spyOn(api, 'get').mockResolvedValue({
    data: {
      status: 'ENABLED',
      licenseId: 'MEMS-2026-001',
      orgName: 'ABC Company',
      maxUsers: 100,
      currentUsers: 5,
      expiresAt: '2027-12-24T00:00:00Z',
    },
  } as never)
  signInAs()
})

describe('OrgModulesPage — Bản quyền & Module (chỉ đọc)', () => {
  it('hiển thị thông tin License và trạng thái module chỉ đọc, không có nút bật/tắt cho OWNER', async () => {
    renderPage(<OrgModulesPage />)

    expect(await screen.findByText('MEMS-2026-001')).toBeInTheDocument()
    expect(screen.getByText('ABC Company')).toBeInTheDocument()
    expect(screen.getByText('Đang hoạt động · Vĩnh viễn')).toBeInTheDocument()
    expect(screen.getByText('Không giới hạn số lượng')).toBeInTheDocument()
    expect(screen.queryByText(/\/ 100/)).not.toBeInTheDocument()
    expect(screen.getByText('Quản lý đào tạo')).toBeInTheDocument()
    expect(screen.getByText('Đã cấp phép')).toBeInTheDocument()
    expect(screen.getByText('Chưa cấp phép')).toBeInTheDocument()
    expect(screen.queryByRole('switch')).not.toBeInTheDocument()
  })

  it('hiển thị lỗi khi không tải được danh sách module', async () => {
    vi.mocked(orgModulesApi.mine).mockRejectedValue(new ApiError({ status: 403, message: 'Forbidden' }))

    renderPage(<OrgModulesPage />)

    expect(await screen.findByText('Không tải được thông tin module', {}, { timeout: 4000 })).toBeInTheDocument()
  })
})

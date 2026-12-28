import { QueryClientProvider } from '@tanstack/react-query'
import { renderHook, waitFor } from '@testing-library/react'
import type { ReactNode } from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { departmentsApi } from '@/features/organization/api'
import { useCreateDepartment, useDepartments } from '@/features/organization/hooks'
import { appQueryClient } from '@/lib/cache-config'
import { useSessionStore } from '@/stores/session-store'
import { signInAs } from '@/tests/render-page'

function wrapper({ children }: { children: ReactNode }) {
  return <QueryClientProvider client={appQueryClient}>{children}</QueryClientProvider>
}

describe('Frontend Cache & Security Isolation', () => {
  beforeEach(() => {
    appQueryClient.clear()
    vi.restoreAllMocks()
  })

  it('không gọi lại API khi dữ liệu danh mục còn trong TTL (cache hit)', async () => {
    const spy = vi.spyOn(departmentsApi, 'list').mockResolvedValue([
      { id: 'd1', name: 'Phòng Giáo vụ', description: null, modules: [], createdAt: '' },
    ])

    const first = renderHook(() => useDepartments(), { wrapper })
    await waitFor(() => expect(first.result.current.isSuccess).toBe(true))
    expect(spy).toHaveBeenCalledTimes(1)

    // Mount lại hook ở màn hình khác khi cache còn hạn: 0 request mới được gửi
    const second = renderHook(() => useDepartments(), { wrapper })
    await waitFor(() => expect(second.result.current.isSuccess).toBe(true))
    expect(spy).toHaveBeenCalledTimes(1)
  })

  it('làm mới cache (invalidation) ngay sau khi tạo phòng ban mới', async () => {
    const listSpy = vi.spyOn(departmentsApi, 'list').mockResolvedValue([])
    const createSpy = vi.spyOn(departmentsApi, 'create').mockResolvedValue({
      id: 'd2',
      name: 'Phòng Mới',
      description: null,
      modules: [],
      createdAt: '',
    })

    const deptHook = renderHook(() => useDepartments(), { wrapper })
    await waitFor(() => expect(deptHook.result.current.isSuccess).toBe(true))
    expect(listSpy).toHaveBeenCalledTimes(1)

    const createHook = renderHook(() => useCreateDepartment(), { wrapper })
    await createHook.result.current.mutateAsync({ name: 'Phòng Mới', moduleCodes: [] })

    expect(createSpy).toHaveBeenCalledTimes(1)
    await waitFor(() => expect(listSpy).toHaveBeenCalledTimes(2))
  })

  it('xoá sạch toàn bộ cache khi đăng xuất để tránh rò rỉ dữ liệu giữa các tài khoản', async () => {
    signInAs({ user: { id: 'user-A', organizationId: 'org-A' } })
    const spy = vi.spyOn(departmentsApi, 'list').mockResolvedValue([
      { id: 'd-orgA', name: 'Phòng Tổ chức A', description: null, modules: [], createdAt: '' },
    ])

    const hookA = renderHook(() => useDepartments(), { wrapper })
    await waitFor(() => expect(hookA.result.current.data?.[0]?.name).toBe('Phòng Tổ chức A'))
    expect(spy).toHaveBeenCalledTimes(1)

    // Đăng xuất tài khoản A -> cache bị xoá sạch
    useSessionStore.getState().clear()
    expect(appQueryClient.getQueryCache().getAll()).toHaveLength(0)

    // Tài khoản B đăng nhập -> bắt buộc gọi lại API thay vì đọc dữ liệu của A
    spy.mockResolvedValueOnce([
      { id: 'd-orgB', name: 'Phòng Tổ chức B', description: null, modules: [], createdAt: '' },
    ])
    signInAs({ user: { id: 'user-B', organizationId: 'org-B' } })
    const hookB = renderHook(() => useDepartments(), { wrapper })
    await waitFor(() => expect(hookB.result.current.data?.[0]?.name).toBe('Phòng Tổ chức B'))
    expect(spy).toHaveBeenCalledTimes(2)
  })
})

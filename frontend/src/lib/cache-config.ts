import { QueryClient } from '@tanstack/react-query'
import { isAxiosError } from 'axios'

/**
 * Thời gian sống (TTL - staleTime) phân tầng theo mức độ biến động của dữ liệu.
 * Dữ liệu nhạy cảm / cá nhân luôn dùng REALTIME (0ms) hoặc xoá sạch khi đổi phiên.
 */
export const CACHE_TTL = {
  /** Danh mục tĩnh: quyền, gói quyền, chuyên môn, danh mục môn, môn học, CTĐT, module tổ chức. */
  STATIC: 10 * 60_000,
  /** Cấu trúc tổ chức bán tĩnh: phòng ban, chức vụ, khung tiết học. */
  SEMI_STATIC: 5 * 60_000,
  /** Danh sách vận hành: lớp học, giáo viên, sinh viên, phòng, thiết bị, kho vật tư. */
  OPERATIONAL: 60_000,
  /** Dữ liệu thời gian thực / nhạy cảm: hộp duyệt, thông báo, nhật ký, lịch cá nhân. */
  REALTIME: 0,
} as const

export const CACHE_GC_TIME = {
  LONG: 30 * 60_000,
  DEFAULT: 10 * 60_000,
} as const

export function createQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        // 404/403 và các 4xx khác là lỗi cố định: thử lại chỉ nhân đôi request.
        retry: (failureCount, error) => {
          if (isAxiosError(error)) {
            const status = error.response?.status
            if (status && status >= 400 && status < 500) return false
          }
          return failureCount < 1
        },
        staleTime: CACHE_TTL.OPERATIONAL,
        refetchOnWindowFocus: false,
        gcTime: CACHE_GC_TIME.DEFAULT,
      },
      mutations: {
        retry: 0,
      },
    },
  })
}

/** Singleton QueryClient dùng trong ứng dụng thật để có thể xoá sạch cache khi đăng xuất / đổi tài khoản. */
export const appQueryClient = createQueryClient()

export function clearAppQueryCache(): void {
  appQueryClient.clear()
}

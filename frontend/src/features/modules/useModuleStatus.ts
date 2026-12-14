import { useQuery } from '@tanstack/react-query';
import { isSuperAdminRole } from '../auth/permissions';
import { useAuthStore } from '../../stores/authStore';
import {
  fetchModuleStatus,
  MODULE_STATUS_STALE_TIME,
  moduleStatusKey,
  type ModuleStatusMap,
} from './moduleApi';

/**
 * Trạng thái module của tổ chức hiện tại (`GET /api/v1/modules/status`).
 *
 * Trả về map `{ code: status }` để menu (và page) tra cứu O(1). Lỗi được ném ra
 * nguyên với `ModuleApiError` — hook KHÔNG trả map rỗng giả thành công, tránh
 * hiện menu sai khi không tải được trạng thái (`NFR-REL-001`).
 *
 * SUPER_ADMIN không thuộc tổ chức nào → BE trả 403 `ORGANIZATION_REQUIRED`,
 * nên không gọi khi tài khoản là quản trị hệ thống.
 */
export function useModuleStatus() {
  const isSuperAdmin = useAuthStore((s) => isSuperAdminRole(s.backendRoles));
  return useQuery<ModuleStatusMap>({
    queryKey: moduleStatusKey,
    enabled: !isSuperAdmin,
    queryFn: async () => {
      const items = await fetchModuleStatus();
      return Object.fromEntries(items.map((item) => [item.code, item.status])) as ModuleStatusMap;
    },
    staleTime: MODULE_STATUS_STALE_TIME,
  });
}

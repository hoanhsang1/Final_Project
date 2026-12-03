import type { PropsWithChildren } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { homePathFor } from '../../features/auth/landing';
import { canAccessFacilityArea } from '../../features/auth/permissions';
import { MSG_S4 } from '../../features/sprint4/sprint4Messages';
import { useAuthStore } from '../../stores/authStore';
import StatusScreen from '../StatusScreen/StatusScreen';

/**
 * Chặn route khu vực cơ sở vật chất (`/co-so-vat-chat`) — dùng chung helper
 * quyền với landing/menu. Cho phép: OWNER/ORG_OWNER hoặc user có một quyền
 * facility/issue. ⚠️ Chỉ UX; quyền thật do backend chặn.
 */
export default function FacilityGuard({ children }: PropsWithChildren) {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const backendRoles = useAuthStore((s) => s.backendRoles);
  const permissions = useAuthStore((s) => s.permissions);
  const role = useAuthStore((s) => s.role);
  const navigate = useNavigate();

  if (!isAuthenticated) return <Navigate to="/dang-nhap" replace />;

  if (!canAccessFacilityArea({ backendRoles, permissions })) {
    return (
      <StatusScreen
        code="403"
        title={MSG_S4.NO_PERMISSION}
        action={{
          label: 'Về trang chủ',
          onClick: () => navigate(homePathFor({ backendRoles, permissions, role })),
        }}
        fullHeight
      />
    );
  }

  return <>{children}</>;
}

import type { PropsWithChildren } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { homePathFor } from '../../features/auth/landing';
import { canAccessAcademicArea } from '../../features/auth/permissions';
import { MSG_S4 } from '../../features/sprint4/sprint4Messages';
import { useAuthStore } from '../../stores/authStore';
import StatusScreen from '../StatusScreen/StatusScreen';

/**
 * Chặn route khu vực đào tạo (`/dao-tao`).
 * Chủ tổ chức (OWNER/ORG_OWNER) chỉ dùng /to-chuc, không vào đây.
 * User có permission PEOPLE_* / CLASS_* / SCHEDULE_* mới được vào.
 * ⚠️ Chỉ UX; quyền thật do backend chặn.
 */
export default function AcademicGuard({ children }: PropsWithChildren) {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const backendRoles = useAuthStore((s) => s.backendRoles);
  const permissions = useAuthStore((s) => s.permissions);
  const role = useAuthStore((s) => s.role);
  const navigate = useNavigate();
  const { pathname } = useLocation();

  if (!isAuthenticated) return <Navigate to="/dang-nhap" replace />;

  // Hai màn dưới đây KHÔNG thuộc nghiệp vụ đào tạo mà là việc của chính người
  // dùng: chủ tổ chức duyệt yêu cầu chuyển phòng ban/nghỉ việc và xem quyền của
  // mình. Nếu chặn cả hai thì người duyệt duy nhất không có đường vào.
  const isOwnWork =
    pathname === '/dao-tao/duyet-yeu-cau' || pathname === '/dao-tao/quyen-cua-toi';

  if (!canAccessAcademicArea({ backendRoles, permissions }) && !isOwnWork) {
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

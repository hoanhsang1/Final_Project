import { Navigate, useNavigate } from 'react-router-dom';
import StatusScreen from '../../components/StatusScreen/StatusScreen';
import { logout } from '../../features/auth/authApi';
import { areaPathFor } from '../../features/auth/landing';
import { useAuthStore } from '../../stores/authStore';

/**
 * Trang chủ `/trang-chu` — cửa vào duy nhất của mọi vai trò.
 *
 * - Có khu vực làm việc → chuyển thẳng tới khu vực đó (quản trị / tổ chức /
 *   đào tạo / cơ sở vật chất) để người dùng không phải bấm thêm bước.
 * - Chưa được gán quyền nào → màn giải thích + Đăng xuất, thay vì màn
 *   "Bạn đang là …" của `/xem-thu` (không có gì để làm tiếp).
 * - Chưa đăng nhập → về form đăng nhập.
 */
export default function HomePage() {
  const navigate = useNavigate();
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const backendRoles = useAuthStore((s) => s.backendRoles);
  const permissions = useAuthStore((s) => s.permissions);
  const clearSession = useAuthStore((s) => s.clearSession);

  if (!isAuthenticated) return <Navigate to="/dang-nhap" replace />;

  const area = areaPathFor({ backendRoles, permissions });
  if (area) return <Navigate to={area} replace />;

  const handleLogout = async () => {
    try {
      await logout();
    } catch {
      // Lỗi mạng không được chặn người dùng thoát phiên.
    }
    clearSession();
    navigate('/dang-nhap', { replace: true });
  };

  return (
    <StatusScreen
      code="403"
      title="Tài khoản chưa được gán quyền"
      description="Tài khoản của bạn chưa có quyền dùng màn nào. Hãy liên hệ quản trị viên tổ chức để được cấp quyền, hoặc đăng xuất để đăng nhập bằng tài khoản khác."
      action={{ label: 'Đăng xuất', onClick: () => void handleLogout() }}
    />
  );
}

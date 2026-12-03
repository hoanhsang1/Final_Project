import { useNavigate } from 'react-router-dom';
import StatusScreen from '../../components/StatusScreen/StatusScreen';
import { homePathFor } from '../../features/auth/landing';
import { useAuthStore } from '../../stores/authStore';

/**
 * Trang 404 — lối thoát phải đưa người dùng về **khu vực của chính họ**.
 *
 * Trước đây người đã đăng nhập (giáo viên, chủ tổ chức, học sinh) vẫn bị đưa
 * về form đăng nhập, tưởng như vừa bị đăng xuất. Người chưa đăng nhập mới về
 * `/dang-nhap`.
 *
 * Tiêu đề giữ đúng chuỗi "Không tìm thấy trang" — `router.test` và e2e
 * `ux-console.spec` đang assert theo chuỗi này.
 */
export default function NotFoundPage() {
  const navigate = useNavigate();
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const backendRoles = useAuthStore((s) => s.backendRoles);
  const permissions = useAuthStore((s) => s.permissions);
  const role = useAuthStore((s) => s.role);

  const home = isAuthenticated
    ? homePathFor({ backendRoles, permissions, role })
    : '/dang-nhap';

  return (
    <StatusScreen
      code="404"
      title="Không tìm thấy trang"
      description="Đường dẫn bạn truy cập không tồn tại hoặc đã được chuyển sang nơi khác. Bạn có thể quay lại trang quen thuộc để tiếp tục."
      action={{
        label: isAuthenticated ? 'Về trang chủ' : 'Về trang đăng nhập',
        onClick: () => navigate(home),
      }}
      fullHeight
    />
  );
}

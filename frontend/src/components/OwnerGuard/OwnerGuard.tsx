import type { PropsWithChildren } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { homePathFor } from '../../features/auth/landing';
import { MSG_OWNER } from '../../features/owner/ownerMessages';
import { useAuthStore } from '../../stores/authStore';
import StatusScreen from '../StatusScreen/StatusScreen';

/**
 * Chặn route khu vực quản lý tổ chức của Owner (`/to-chuc`).
 *
 * Thứ tự kiểm (quan trọng):
 * 1. Chưa đăng nhập → chuyển về `/dang-nhap`.
 * 2. Đã đăng nhập nhưng không phải Owner → hiện 403 **tại chỗ**.
 * 3. Hợp lệ → render con.
 *
 * Chấp nhận cả `OWNER` (mã hiện hành) lẫn `ORG_OWNER` (mã cũ trong seed) để tài
 * khoản tạo trước Sprint 3 không bị khoá ngoài.
 *
 * ⚠️ Guard chỉ để UX: quyền thật do PeopleService chặn bằng
 * `@PreAuthorize("hasRole('OWNER')")`. Ẩn UI KHÔNG phải bảo mật.
 */
export default function OwnerGuard({ children }: PropsWithChildren) {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const backendRoles = useAuthStore((s) => s.backendRoles);
  const permissions = useAuthStore((s) => s.permissions);
  const role = useAuthStore((s) => s.role);
  const navigate = useNavigate();

  // 1. Chưa đăng nhập.
  if (!isAuthenticated) {
    return <Navigate to="/dang-nhap" replace />;
  }

  // 2. Đã đăng nhập nhưng không phải chủ tổ chức.
  if (!backendRoles.includes('OWNER') && !backendRoles.includes('ORG_OWNER')) {
    return (
      <StatusScreen
        code="403"
        title={MSG_OWNER.NO_PERMISSION}
        // Không đẩy người đã đăng nhập về trang đăng nhập: đưa về trang làm việc.
        action={{
          label: 'Về trang chủ',
          onClick: () => navigate(homePathFor({ backendRoles, permissions, role })),
        }}
        fullHeight
      />
    );
  }

  // 3. Hợp lệ.
  return <>{children}</>;
}

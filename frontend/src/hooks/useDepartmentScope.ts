import { useSearchParams } from 'react-router-dom';
import { useAuthStore } from '../stores/authStore';

/**
 * Phạm vi phòng ban của màn nghiệp vụ — KHÔNG bao giờ bắt người dùng nhập UUID.
 *
 * Thứ tự ưu tiên:
 * 1. `?departmentId=` trên URL — giữ cho liên kết cũ/bookmark và cho tài khoản
 *    quản lý nhiều phòng ban mở thẳng một phòng ban cụ thể.
 * 2. Phòng ban trong phiên đăng nhập (claim `departmentId` của JWT) — trường hợp
 *    thường gặp: giáo vụ thuộc đúng một phòng ban.
 *
 * Trả `''` khi tài khoản không thuộc phòng ban nào; màn hình khi đó phải nói rõ
 * bằng tiếng Việt là chưa có phạm vi làm việc, không hiện ô nhập mã.
 */
export function useDepartmentScope(): {
  departmentId: string;
  /** Ghi phòng ban đã chọn vào URL (giữ được liên kết khi gửi cho đồng nghiệp). */
  setDepartmentId: (departmentId: string) => void;
} {
  const [searchParams, setSearchParams] = useSearchParams();
  const sessionDepartmentId = useAuthStore((state) => state.departmentId);
  const departmentId = searchParams.get('departmentId') ?? sessionDepartmentId ?? '';
  const setDepartmentId = (next: string) => {
    setSearchParams(next ? { departmentId: next } : {}, { replace: true });
  };
  return { departmentId, setDepartmentId };
}

import { getAcademicMenu } from '../sprint4/academicMenu';
import { canAccessFacilityArea, isOwnerRole } from './permissions';
import type { RoleId } from './roles';

export type LandingTarget = string;

/**
 * Khu vực làm việc thật của phiên hiện tại — `null` khi tài khoản chưa được
 * gán quyền nào dùng được.
 *
 * Không trả `/trang-chu`: nơi gọi cần phân biệt "có khu vực" với "chưa có",
 * nếu không sẽ thành vòng chuyển hướng `/trang-chu` → `/trang-chu`.
 */
export function areaPathFor(state: {
  backendRoles: string[];
  permissions: string[];
}): string | null {
  if (state.backendRoles.includes('SUPER_ADMIN')) return '/quan-tri';
  if (isOwnerRole(state.backendRoles)) return '/to-chuc';

  if (state.permissions.length === 0) return null;

  const hasAcademicMenu =
    getAcademicMenu(state.permissions, false, state.backendRoles).length > 0;
  if (hasAcademicMenu) return '/dao-tao';
  if (canAccessFacilityArea(state)) return '/co-so-vat-chat';

  return null;
}

/**
 * Đích sau đăng nhập / khi resolve index của `/dao-tao`.
 *
 * Tài khoản chưa gán quyền đi `/trang-chu` để thấy lời giải thích có việc cần
 * làm, thay vì màn "Bạn đang là …" của `/xem-thu` (không có gì để bấm tiếp).
 *
 * File riêng (không gộp vào `permissions.ts`) vì `getAcademicMenu` đã import
 * `permissions.ts` — gộp lại sẽ tạo vòng import.
 */
export function landingPathFor(state: {
  backendRoles: string[];
  permissions: string[];
  role: RoleId | null;
}): LandingTarget {
  return areaPathFor(state) ?? '/trang-chu';
}

/**
 * Đích của mọi nút "Về trang chủ" cho người ĐÃ đăng nhập.
 *
 * Trước đây các guard điều hướng về `/`; route index lại chuyển thẳng
 * `/dang-nhap` nên người đã đăng nhập bấm xong lại thấy form đăng nhập.
 */
export function homePathFor(state: {
  backendRoles: string[];
  permissions: string[];
  role: RoleId | null;
}): string {
  return landingPathFor(state);
}

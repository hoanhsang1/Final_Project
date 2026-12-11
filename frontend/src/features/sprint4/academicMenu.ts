import { createElement, type ReactNode, type SVGProps } from 'react';
import type { ConsoleMenuItem } from '../admin/consoleMenu';
import { MSG_ACADEMIC } from '../academic/academicCatalogMessages';
import {
  canViewClasses,
  canViewStudentClasses,
  canViewStudentSelf,
  canViewStudents,
  canViewTeacherClasses,
  canViewTeacherSelf,
  canViewTeachers,
  hasAnyPermissionWithAliases,
} from '../auth/permissions';
import { MSG_AUTO } from '../schedule/autoScheduleMessages';
import { MSG_SCHEDULE } from '../schedule/scheduleMessages';
import { MSG_MY_FACILITY } from '../facility/facilityMessages';
import { MSG_S4, MSG_SELF, MSG_STUDENT } from './sprint4Messages';

type SvgChild = readonly [tag: 'rect' | 'path' | 'circle', props: Record<string, string | number>];

function svgIcon(children: readonly SvgChild[], props?: SVGProps<SVGSVGElement>): ReactNode {
  return createElement(
    'svg',
    {
      viewBox: '0 0 16 16',
      width: '1em',
      height: '1em',
      fill: 'none',
      stroke: 'currentColor',
      strokeWidth: '1.4',
      strokeLinecap: 'round',
      strokeLinejoin: 'round',
      'aria-hidden': true,
      focusable: 'false',
      ...props,
    },
    ...children.map(([tag, childProps], index) => createElement(tag, { key: index, ...childProps })),
  );
}

function TeacherIcon(): ReactNode {
  return svgIcon([
    ['circle', { cx: 8, cy: 5, r: 2.2 }],
    ['path', { d: 'M3.5 13c0-2.2 2-4 4.5-4s4.5 1.8 4.5 4' }],
    ['rect', { x: 10.5, y: 2.5, width: 3.5, height: 2.5, rx: 0.5 }],
    ['path', { d: 'M12.25 5v1.2' }],
  ]);
}

function ClassIcon(): ReactNode {
  return svgIcon([
    ['path', { d: 'M3 3.5h7.5a1 1 0 0 1 1 1v8a1 1 0 0 1-1 1H3z' }],
    ['path', { d: 'M5.5 3.5v10M3 6h8.5M13 5v7' }],
  ]);
}

function StudentIcon(): ReactNode {
  return svgIcon([
    ['circle', { cx: 8, cy: 5, r: 2.2 }],
    ['path', { d: 'M3.5 13c0-2.2 2-4 4.5-4s4.5 1.8 4.5 4' }],
    ['path', { d: 'M11 9.5l1.5 1.5L15 8.5' }],
  ]);
}

function ScheduleIcon(): ReactNode {
  return svgIcon([
    ['rect', { x: 2.5, y: 3.5, width: 11, height: 10, rx: 1 }],
    ['path', { d: 'M2.5 6.5h11M5 2v3M11 2v3' }],
  ]);
}

function ImpactsIcon(): ReactNode {
  return svgIcon([
    ['rect', { x: 2.5, y: 3.5, width: 11, height: 10, rx: 1 }],
    ['path', { d: 'M2.5 6.5h11M5 2v3M11 2v3' }],
    ['path', { d: 'M8 8l3 5H5l3-5Z' }],
    ['path', { d: 'M8 10v1.5M8 12.5h.01' }],
  ]);
}

function MyScheduleIcon(): ReactNode {
  return svgIcon([
    ['circle', { cx: 6, cy: 5, r: 2 }],
    ['path', { d: 'M2.5 12.5c0-2 1.6-3.5 3.5-3.5s3.5 1.5 3.5 3.5' }],
    ['circle', { cx: 11.5, cy: 10.5, r: 3 }],
    ['path', { d: 'M11.5 8.8v1.9l1.3 0.8' }],
  ]);
}

function AutoScheduleIcon(): ReactNode {
  return svgIcon([
    ['rect', { x: 2.5, y: 3.5, width: 11, height: 10, rx: 1 }],
    ['path', { d: 'M2.5 6.5h11M5 2v3M11 2v3' }],
    ['path', { d: 'M10 7.5l1 2 2.2 1-2.2 1-1 2.2-1-2.2-2.2-1 2.2-1z' }],
  ]);
}

function SelfIcon(): ReactNode {
  return svgIcon([
    ['path', { d: 'M2.5 7.5 8 3l5.5 4.5' }],
    ['path', { d: 'M4.5 7v5.5h7V7' }],
    ['path', { d: 'M7 12.5V9.5h2v3' }],
  ]);
}

function SubjectIcon(): ReactNode {
  return svgIcon([
    ['path', { d: 'M2.5 4.5h11v8h-11z' }],
    ['path', { d: 'M5 4.5v8M8 6.5h3.5M8 9h2.5' }],
  ]);
}

function CurriculumIcon(): ReactNode {
  return svgIcon([
    ['path', { d: 'M4 2.5v11h8v-11z' }],
    ['path', { d: 'M2.5 5h8M2.5 8h8M2.5 11h8' }],
    ['path', { d: 'M10 7l1 1 2-2.5' }],
  ]);
}

/** Nhãn nhóm trên menu Đào tạo — nguồn duy nhất cho `group` của các mục. */
export const ACADEMIC_MENU_GROUPS = {
  self: 'Cá nhân',
  manage: 'Quản lý',
  schedule: 'Lịch',
} as const;

/**
 * Menu khu vực Đào tạo — chỉ hiện mục người dùng thật sự xem được (§9).
 * Không còn fallback "hiện cả hai": fallback cũ đưa người chỉ có CLASS_VIEW vào
 * màn giáo viên và nhận lỗi 403.
 */
export function getAcademicMenu(
  permissions: string[],
  isOwner: boolean,
  backendRoles: string[] = [],
): ConsoleMenuItem[] {
  const items: ConsoleMenuItem[] = [];
  // JWT của TEACHER và STUDENT có CÙNG self-permission → chỉ `backendRoles`
  // được phép phân biệt hai vai trò (xem gate trong permissions.ts).
  const selfState = { backendRoles, permissions };
  const isTeacher = canViewTeacherSelf(selfState);
  const isStudent = canViewStudentSelf(selfState);

  if (isTeacher || isStudent) {
    items.push({
      key: 'trang-ca-nhan',
      label: MSG_SELF.TITLE_HOME,
      path: '/dao-tao/trang-ca-nhan',
      exact: true,
      icon: createElement(SelfIcon),
      group: ACADEMIC_MENU_GROUPS.self,
    });
  }
  if (isTeacher) {
    items.push({
      key: 'ho-so-cua-toi',
      label: MSG_SELF.PROFILE_TEACHER,
      path: '/dao-tao/giao-vien/cua-toi',
      exact: true,
      icon: createElement(TeacherIcon),
      group: ACADEMIC_MENU_GROUPS.self,
    });
  } else if (isStudent) {
    items.push({
      key: 'ho-so-cua-toi',
      label: MSG_SELF.PROFILE_STUDENT,
      path: '/dao-tao/hoc-sinh/cua-toi',
      exact: true,
      icon: createElement(StudentIcon),
      group: ACADEMIC_MENU_GROUPS.self,
    });
  }
  // "Lớp của tôi" cần role tương ứng VÀ self-permission tương ứng; alias
  // UPPERCASE/dotted đều được helper xử lý.
  if (canViewTeacherClasses(selfState)) {
    items.push({
      key: 'lop-cua-toi',
      label: MSG_SELF.MY_CLASSES,
      path: '/dao-tao/lop-hoc-cua-toi',
      exact: false,
      icon: createElement(ClassIcon),
      group: ACADEMIC_MENU_GROUPS.self,
    });
  } else if (canViewStudentClasses(selfState)) {
    items.push({
      key: 'lop-cua-toi',
      label: MSG_SELF.MY_CLASSES,
      path: '/dao-tao/hoc-sinh/lop-cua-toi',
      exact: false,
      icon: createElement(ClassIcon),
      group: ACADEMIC_MENU_GROUPS.self,
    });
  }
  // Học sinh báo sự cố thiết bị trong phòng học của lớp mình.
  if (isStudent) {
    items.push({
      key: 'bao-su-co',
      label: MSG_MY_FACILITY.TITLE,
      path: '/dao-tao/bao-su-co',
      exact: true,
      icon: createElement(ImpactsIcon),
      group: ACADEMIC_MENU_GROUPS.self,
    });
  }

  if (canViewTeachers(isOwner, permissions)) {
    items.push({
      key: 'giao-vien',
      label: MSG_S4.MENU_TEACHERS,
      path: '/dao-tao/giao-vien',
      exact: false,
      icon: createElement(TeacherIcon),
      group: ACADEMIC_MENU_GROUPS.manage,
    });
  }
  if (canViewClasses(isOwner, permissions)) {
    items.push({
      key: 'lop-hoc',
      label: MSG_S4.MENU_CLASSES,
      path: '/dao-tao/lop-hoc',
      exact: false,
      icon: createElement(ClassIcon),
      group: ACADEMIC_MENU_GROUPS.manage,
    });
  }
  // `getAcademicMenu` chỉ nhận `isOwner` boolean; dựng state tối thiểu để dùng
  // chung `canViewStudents` với màn danh sách (một nguồn quyết định).
  if (canViewStudents({ backendRoles: isOwner ? ['OWNER'] : [], permissions })) {
    items.push({
      key: 'hoc-sinh',
      label: MSG_STUDENT.TITLE,
      path: '/dao-tao/hoc-sinh',
      exact: false,
      icon: createElement(StudentIcon),
      group: ACADEMIC_MENU_GROUPS.manage,
    });
  }
  // Danh mục đào tạo (D2) — thêm SAU các mục cũ để không đổi landing/menu cũ.
  if (isOwner || hasAnyPermissionWithAliases(permissions, ['subject.view'])) {
    items.push({
      key: 'mon-hoc',
      label: MSG_ACADEMIC.SUBJECT_TITLE,
      path: '/dao-tao/mon-hoc',
      exact: false,
      icon: createElement(SubjectIcon),
      group: ACADEMIC_MENU_GROUPS.manage,
    });
  }
  if (isOwner || hasAnyPermissionWithAliases(permissions, ['curriculum.view'])) {
    items.push({
      key: 'chuong-trinh-dao-tao',
      label: MSG_ACADEMIC.CURRICULUM_TITLE,
      path: '/dao-tao/chuong-trinh-dao-tao',
      exact: false,
      icon: createElement(CurriculumIcon),
      group: ACADEMIC_MENU_GROUPS.manage,
    });
  }
  // Lịch dùng helper alias-aware của Task 1: `schedule.view`/`SCHEDULE_VIEW` và
  // `schedule.self_view`/`SCHEDULE_SELF_VIEW` đều được nhận diện. Hai mục độc lập
  // — người chỉ có `schedule.self_view` vẫn thấy lịch cá nhân dù không xem được
  // lịch phòng ban (và ngược lại).
  if (isOwner || hasAnyPermissionWithAliases(permissions, ['schedule.view'])) {
    items.push({
      key: 'lich',
      label: MSG_SCHEDULE.MENU_SCHEDULE,
      path: '/dao-tao/lich',
      exact: false,
      icon: createElement(ScheduleIcon),
      group: ACADEMIC_MENU_GROUPS.schedule,
    });
  }
  // Buổi bị ảnh hưởng cùng mức quyền với lịch phòng ban (không phải self-view).
  // Đặt NGAY SAU `lich` để không đổi mục đầu tiên mà `landing.ts`/router dùng.
  if (isOwner || hasAnyPermissionWithAliases(permissions, ['schedule.view'])) {
    items.push({
      key: 'impacts',
      label: MSG_SCHEDULE.IMPACTS_TITLE,
      path: '/dao-tao/lich/buoi-bi-anh-huong',
      exact: false,
      icon: createElement(ImpactsIcon),
      group: ACADEMIC_MENU_GROUPS.schedule,
    });
  }
  // Xếp lịch tự động là thao tác ghi — chỉ chủ tổ chức hoặc schedule.create.
  // Người chỉ có schedule.view không thấy mục này.
  if (isOwner || hasAnyPermissionWithAliases(permissions, ['schedule.create'])) {
    items.push({
      key: 'tu-dong-xep-lich',
      label: MSG_AUTO.MENU_AUTO_SCHEDULE,
      path: '/dao-tao/tu-dong-xep-lich',
      exact: false,
      icon: createElement(AutoScheduleIcon),
      group: ACADEMIC_MENU_GROUPS.schedule,
    });
  }
  // Nhập lịch: nơi giáo vụ xếp buổi vào bảng nháp theo tuần trước khi ghi vào lịch.
  if (isOwner || hasAnyPermissionWithAliases(permissions, ['schedule.view', 'schedule.create'])) {
    items.push({
      key: 'lich-nhap',
      label: 'Nhập lịch',
      path: '/dao-tao/lich-nhap',
      exact: false,
      icon: createElement(AutoScheduleIcon),
      group: ACADEMIC_MENU_GROUPS.schedule,
    });
  }
  // Cấu hình tiết học: BE đòi `schedule.config` cho CẢ đường đọc, nên ai không có
  // quyền này không thấy mục (tránh mở vào rồi nhận thông báo không có quyền).
  if (isOwner || hasAnyPermissionWithAliases(permissions, ['schedule.config'])) {
    items.push({
      key: 'cau-hinh-lich',
      label: 'Cấu hình tiết học',
      path: '/dao-tao/cau-hinh-lich',
      exact: true,
      icon: createElement(ScheduleIcon),
      group: ACADEMIC_MENU_GROUPS.schedule,
    });
  }
  // Hộp duyệt: người có quyền duyệt một trong ba loại yêu cầu (BE vẫn là nơi
  // quyết định cuối — danh sách do `approval-capabilities` trả về).
  if (
    isOwner ||
    hasAnyPermissionWithAliases(permissions, [
      'class.approve_close',
      'employee.approve_transfer',
      'employee.approve_resignation',
    ])
  ) {
    items.push({
      key: 'duyet-yeu-cau',
      label: 'Hộp duyệt yêu cầu',
      path: '/dao-tao/duyet-yeu-cau',
      exact: false,
      icon: createElement(ImpactsIcon),
      group: ACADEMIC_MENU_GROUPS.manage,
    });
  }
  // Quyền hiệu lực: ai trong khu vực đào tạo cũng xem được quyền của CHÍNH MÌNH.
  // Chỉ thêm khi người dùng thực sự dùng khu vực này — nếu thêm vô điều kiện, nhân
  // viên cơ sở vật chất sẽ bị đẩy vào `/dao-tao` thay vì khu vực CSVC của họ.
  if (items.length > 0) {
    items.push({
      key: 'quyen-cua-toi',
      label: 'Quyền hiệu lực của tôi',
      path: '/dao-tao/quyen-cua-toi',
      exact: true,
      icon: createElement(SelfIcon),
      group: ACADEMIC_MENU_GROUPS.self,
    });
  }
  if (isOwner || hasAnyPermissionWithAliases(permissions, ['schedule.self_view'])) {
    items.push({
      key: 'lich-cua-toi',
      label: MSG_SCHEDULE.MENU_MY_SCHEDULE,
      path: '/dao-tao/lich-cua-toi',
      exact: false,
      icon: createElement(MyScheduleIcon),
      group: ACADEMIC_MENU_GROUPS.schedule,
    });
  }
  return items;
}

/**
 * Menu hiển thị trong console Đào tạo (`AcademicConsoleLayout`).
 *
 * OWNER quản lý tổ chức ở `/to-chuc` và bị `canAccessAcademicArea` chặn khỏi
 * `/dao-tao` — trừ hai màn "việc của tôi". Vì vậy console chỉ bày đúng hai mục
 * đó cho OWNER; trước đây bày cả Giáo viên/Lớp/Học sinh/Lịch nên bấm vào là 403.
 */
const OWNER_OWN_WORK_KEYS = new Set(['duyet-yeu-cau', 'quyen-cua-toi']);

export function getAcademicConsoleMenu(
  permissions: string[],
  isOwner: boolean,
  backendRoles: string[] = [],
): ConsoleMenuItem[] {
  const items = getAcademicMenu(permissions, isOwner, backendRoles);
  return isOwner ? items.filter((item) => OWNER_OWN_WORK_KEYS.has(item.key)) : items;
}

export function activeAcademicMenuKey(pathname: string): string | null {
  // Các path self phải được nhận diện TRƯỚC prefix cũ: `/giao-vien/cua-toi`,
  // `/hoc-sinh/cua-toi`, `/lop-hoc-cua-toi` đều bắt đầu bằng prefix quản lý.
  if (
    pathname === '/dao-tao/trang-ca-nhan' ||
    pathname.startsWith('/dao-tao/trang-ca-nhan/')
  ) {
    return 'trang-ca-nhan';
  }
  if (
    pathname === '/dao-tao/giao-vien/cua-toi' ||
    pathname.startsWith('/dao-tao/giao-vien/cua-toi/') ||
    pathname === '/dao-tao/hoc-sinh/cua-toi' ||
    pathname.startsWith('/dao-tao/hoc-sinh/cua-toi/')
  ) {
    return 'ho-so-cua-toi';
  }
  if (
    pathname === '/dao-tao/lop-hoc-cua-toi' ||
    pathname.startsWith('/dao-tao/lop-hoc-cua-toi/') ||
    pathname === '/dao-tao/hoc-sinh/lop-cua-toi' ||
    pathname.startsWith('/dao-tao/hoc-sinh/lop-cua-toi/')
  ) {
    return 'lop-cua-toi';
  }

  if (pathname === '/dao-tao/quyen-cua-toi') return 'quyen-cua-toi';
  if (pathname === '/dao-tao/bao-su-co' || pathname.startsWith('/dao-tao/bao-su-co/')) {
    return 'bao-su-co';
  }
  if (pathname.startsWith('/dao-tao/duyet-yeu-cau')) return 'duyet-yeu-cau';
  if (pathname === '/dao-tao/cau-hinh-lich') return 'cau-hinh-lich';
  // `/dao-tao/lich-nhap` phải nhận diện TRƯỚC prefix `/dao-tao/lich`.
  if (pathname === '/dao-tao/lich-nhap' || pathname.startsWith('/dao-tao/lich-nhap/')) {
    return 'lich-nhap';
  }
  if (pathname.startsWith('/dao-tao/hoc-sinh')) return 'hoc-sinh';
  if (pathname.startsWith('/dao-tao/mon-hoc')) return 'mon-hoc';
  if (pathname.startsWith('/dao-tao/chuong-trinh-dao-tao')) return 'chuong-trinh-dao-tao';
  if (pathname.startsWith('/dao-tao/lop-hoc')) return 'lop-hoc';
  if (pathname.startsWith('/dao-tao/giao-vien')) return 'giao-vien';
  // Màn auto-xếp phải được nhận diện trước khi so với prefix `/dao-tao/lich`.
  if (
    pathname === '/dao-tao/tu-dong-xep-lich' ||
    pathname.startsWith('/dao-tao/tu-dong-xep-lich/')
  ) {
    return 'tu-dong-xep-lich';
  }
  // Kiểm tra lịch cá nhân TRƯỚC: `/dao-tao/lich-cua-toi` cũng bắt đầu bằng
  // `/dao-tao/lich`, nếu không sẽ bị nhầm sang mục lịch phòng ban.
  if (pathname === '/dao-tao/lich-cua-toi' || pathname.startsWith('/dao-tao/lich-cua-toi/')) {
    return 'lich-cua-toi';
  }
  // `/dao-tao/lich/buoi-bi-anh-huong` là màn riêng, phải nhận diện TRƯỚC prefix
  // `/dao-tao/lich` nếu không sẽ luôn bị gắn nhầm sang mục lịch phòng ban.
  if (
    pathname === '/dao-tao/lich/buoi-bi-anh-huong' ||
    pathname.startsWith('/dao-tao/lich/buoi-bi-anh-huong/')
  ) {
    return 'impacts';
  }
  if (pathname === '/dao-tao/lich' || pathname.startsWith('/dao-tao/lich/')) return 'lich';
  return null;
}

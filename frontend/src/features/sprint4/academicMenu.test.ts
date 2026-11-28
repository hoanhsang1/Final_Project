import { describe, expect, it } from 'vitest';
import { getAcademicMenu } from './academicMenu';

describe('getAcademicMenu groups', () => {
  it('OWNER có nhóm Quản lý rồi Lịch, thứ tự link giữ nguyên', () => {
    const menu = getAcademicMenu([], true, []);

    expect([...new Set(menu.map((item) => item.group))]).toEqual(['Quản lý', 'Lịch']);
    expect(menu.map((item) => item.key)).toEqual([
      'giao-vien', 'lop-hoc', 'hoc-sinh', 'lich', 'impacts',
      'tu-dong-xep-lich', 'lich-cua-toi',
    ]);
  });

  it('TEACHER có class.self_view + schedule.view/self_view → Cá nhân rồi Lịch', () => {
    const menu = getAcademicMenu(
      ['class.self_view', 'schedule.view', 'schedule.self_view'],
      false,
      ['TEACHER'],
    );

    expect([...new Set(menu.map((item) => item.group))]).toEqual(['Cá nhân', 'Lịch']);
    expect(menu.map((item) => item.key)).toEqual([
      'trang-ca-nhan', 'ho-so-cua-toi', 'lop-cua-toi', 'lich', 'impacts', 'lich-cua-toi',
    ]);
  });

  it('STUDENT có student.self_view nhưng không có lịch phòng ban → chỉ nhóm Cá nhân', () => {
    const menu = getAcademicMenu(['student.self_view'], false, ['STUDENT']);

    expect([...new Set(menu.map((item) => item.group))]).toEqual(['Cá nhân']);
    expect(menu.map((item) => item.key)).toEqual([
      'trang-ca-nhan', 'ho-so-cua-toi', 'lop-cua-toi',
    ]);
  });
});

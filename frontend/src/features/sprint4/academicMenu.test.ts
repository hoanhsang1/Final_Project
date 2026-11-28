import { describe, expect, it } from 'vitest';
import { activeAcademicMenuKey, getAcademicMenu } from './academicMenu';

describe('getAcademicMenu groups', () => {
  it('OWNER có nhóm Quản lý rồi Lịch, thứ tự link giữ nguyên', () => {
    const menu = getAcademicMenu([], true, []);

    expect([...new Set(menu.map((item) => item.group))]).toEqual(['Quản lý', 'Lịch']);
    expect(menu.map((item) => item.key)).toEqual([
      'giao-vien', 'lop-hoc', 'hoc-sinh', 'mon-hoc', 'chuong-trinh-dao-tao',
      'lich', 'impacts', 'tu-dong-xep-lich', 'lich-cua-toi',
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

  it('người chỉ có quyền xem môn học/CTĐT thấy 2 mục Quản lý, không thấy lịch', () => {
    const menu = getAcademicMenu(['subject.view', 'curriculum.view'], false, []);

    expect([...new Set(menu.map((item) => item.group))]).toEqual(['Quản lý']);
    expect(menu.map((item) => item.key)).toEqual(['mon-hoc', 'chuong-trinh-dao-tao']);
  });

  it('active key nhận diện route môn học và CTĐT (kể cả route con)', () => {
    expect(activeAcademicMenuKey('/dao-tao/mon-hoc')).toBe('mon-hoc');
    expect(activeAcademicMenuKey('/dao-tao/chuong-trinh-dao-tao/c1')).toBe('chuong-trinh-dao-tao');
  });
});

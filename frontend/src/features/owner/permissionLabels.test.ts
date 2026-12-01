import { describe, expect, it } from 'vitest';
import { permissionLabel, UNKNOWN_PERMISSION_LABEL } from './permissionLabels';

// Khớp PermissionCatalog.java của IdentityService — thêm mã mới thì phải thêm nhãn ở đây.
const PERMISSION_CODES = [
  'employee.view',
  'employee.create',
  'employee.edit',
  'employee.delete',
  'employee.reset_password',
  'employee.assign_position',
  'employee.view_detail',
  'employee.resign',
  'employee.approve_resignation',
  'employee.transfer',
  'employee.approve_transfer',
  'teacher.change_status',
  'position.view',
  'position.manage',
  'department.view',
  'department.manage',
  'student.view',
  'student.create',
  'student.edit',
  'student.delete',
  'student.create_account',
  'class.view',
  'class.create',
  'class.edit',
  'class.delete',
  'class.assign_teacher',
  'class.teacher.reassign',
  'class.cancel',
  'class.request_close',
  'class.approve_close',
  'class.reopen',
  'subject.view',
  'subject.manage',
  'curriculum.view',
  'curriculum.manage',
  'student.self_view',
  'class.self_view',
  'schedule.self_view',
  'schedule.view',
  'schedule.create',
  'schedule.edit',
  'schedule.update',
  'schedule.cancel_session',
  'schedule.delete',
  'schedule.config',
  'facility.view',
  'facility.manage',
  'facility.room.view',
  'facility.room.create',
  'facility.room.update',
  'facility.room.delete',
  'facility.equipment.view',
  'facility.equipment.create',
  'facility.equipment.update',
  'facility.equipment.delete',
  'facility.issue.report',
  'facility.issue.resolve',
  'org.audit.view',
];

describe('permissionLabel', () => {
  it.each(PERMISSION_CODES)('%s hiện thành việc cần làm bằng tiếng Việt', (code) => {
    const label = permissionLabel(code);
    expect(label).not.toBe(code);
    expect(label).not.toMatch(/[._]/);
    expect(label.length).toBeGreaterThan(3);
  });

  it('mã lạ không bị đổ nguyên ra giao diện', () => {
    expect(permissionLabel('something.brand_new')).toBe(UNKNOWN_PERMISSION_LABEL);
  });
});

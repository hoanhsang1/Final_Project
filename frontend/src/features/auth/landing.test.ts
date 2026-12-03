import { describe, expect, it } from 'vitest';
import { areaPathFor, landingPathFor } from './landing';

describe('landingPathFor', () => {
  it('SUPER_ADMIN vào console quản trị', () => {
    expect(
      landingPathFor({
        backendRoles: ['SUPER_ADMIN'],
        permissions: [],
        role: 'platform-admin',
      }),
    ).toBe('/quan-tri');
  });

  it('OWNER vào console tổ chức', () => {
    expect(
      landingPathFor({ backendRoles: ['OWNER'], permissions: [], role: 'org-owner' }),
    ).toBe('/to-chuc');
  });

  it('quyền UPPERCASE legacy của cán bộ đào tạo vào /dao-tao', () => {
    expect(
      landingPathFor({
        backendRoles: ['ACADEMIC_STAFF'],
        permissions: ['CLASS_READ', 'PEOPLE_READ', 'SCHEDULE_READ'],
        role: 'academic-staff',
      }),
    ).toBe('/dao-tao');
  });

  it('quyền dotted của nhân viên vào /dao-tao', () => {
    expect(
      landingPathFor({
        backendRoles: ['STAFF'],
        permissions: ['class.view', 'student.view'],
        role: 'academic-staff',
      }),
    ).toBe('/dao-tao');
  });

  it('nhân viên cơ sở vật chất vào khu vực CSVC', () => {
    expect(
      landingPathFor({
        backendRoles: ['FACILITY_STAFF'],
        permissions: ['FACILITY_READ', 'INCIDENT_CREATE'],
        role: null,
      }),
    ).toBe('/co-so-vat-chat');
  });

  it('tài khoản chưa gán quyền vào trang chủ để thấy hướng dẫn', () => {
    expect(
      landingPathFor({ backendRoles: ['TEACHER'], permissions: [], role: 'teacher' }),
    ).toBe('/trang-chu');
    expect(
      landingPathFor({ backendRoles: ['FACILITY_STAFF'], permissions: [], role: null }),
    ).toBe('/trang-chu');
  });
});

describe('areaPathFor', () => {
  it('trả null khi chưa có khu vực nào dùng được', () => {
    expect(areaPathFor({ backendRoles: ['TEACHER'], permissions: [] })).toBeNull();
  });

  it('trả khu vực thật khi có quyền', () => {
    expect(areaPathFor({ backendRoles: ['STAFF'], permissions: ['class.view'] })).toBe('/dao-tao');
  });
});

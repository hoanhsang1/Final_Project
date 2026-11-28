import { describe, expect, it } from 'vitest';
import { consoleMenu } from './consoleMenu';

describe('CONSOLE_MENU groups', () => {
  it('gán đúng nhóm theo spec và giữ thứ tự mục', () => {
    expect(consoleMenu().map((item) => [item.key, item.group])).toEqual([
      ['tong-quan', 'Tổng quan'],
      ['to-chuc', 'Tổ chức'],
      ['to-chuc-tat-ca', 'Tổ chức'],
      ['module', 'Hệ thống'],
      ['tai-khoan', 'Hệ thống'],
      ['nhat-ky', 'Hệ thống'],
    ]);
  });

  it('lọc module không làm đổi thứ tự nhóm còn lại', () => {
    const items = consoleMenu({
      ORGANIZATION_MANAGEMENT: 'not_registered',
      MODULE_MANAGEMENT: 'not_registered',
      ACCOUNT_MANAGEMENT: 'not_registered',
    });

    expect(items.map((item) => item.key)).toEqual(['tong-quan', 'to-chuc', 'nhat-ky']);
    expect([...new Set(items.map((item) => item.group))]).toEqual([
      'Tổng quan', 'Tổ chức', 'Hệ thống',
    ]);
  });
});

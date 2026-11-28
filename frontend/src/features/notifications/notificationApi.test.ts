import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  fetchNotifications,
  markAllNotificationsRead,
  markNotificationRead,
  notificationErrorMessage,
} from './notificationApi';

const mockGet = vi.fn();
const mockPost = vi.fn();

vi.mock('../../lib/api', () => ({
  apiClient: {
    get: (...args: unknown[]) => mockGet(...args),
    post: (...args: unknown[]) => mockPost(...args),
  },
}));

const NOTIFICATION = {
  id: 'n1',
  type: 'ORG_APPROVED',
  title: 'Tổ chức đã được duyệt',
  body: 'Tổ chức A đã được duyệt',
  entityType: 'ORGANIZATION',
  entityId: 'org-1',
  readAt: null,
  createdAt: '2026-11-28T08:00:00Z',
};

beforeEach(() => {
  mockGet.mockReset();
  mockPost.mockReset();
});

describe('notificationApi', () => {
  it('fetchNotifications gọi GET /api/notifications', async () => {
    mockGet.mockResolvedValue({ data: [NOTIFICATION] });

    await expect(fetchNotifications()).resolves.toEqual([NOTIFICATION]);
    expect(mockGet).toHaveBeenCalledWith('/api/notifications');
  });

  it('markNotificationRead gọi POST /api/notifications/{id}/read và encode id', async () => {
    mockPost.mockResolvedValue({ data: undefined });

    await expect(markNotificationRead('n/1')).resolves.toBeUndefined();
    expect(mockPost).toHaveBeenCalledWith('/api/notifications/n%2F1/read');
  });

  it('markAllNotificationsRead gọi POST /api/notifications/read-all', async () => {
    mockPost.mockResolvedValue({ data: { updated: 3 } });

    await expect(markAllNotificationsRead()).resolves.toEqual({ updated: 3 });
    expect(mockPost).toHaveBeenCalledWith('/api/notifications/read-all');
  });

  it('trả thông báo tiếng Việt khi backend trả message', async () => {
    mockGet.mockRejectedValueOnce({
      response: { status: 500, data: { message: 'Lỗi máy chủ' } },
    });

    await expect(fetchNotifications()).rejects.toThrow('Lỗi máy chủ');
  });

  it('không có response thì báo lỗi kết nối', () => {
    expect(notificationErrorMessage(new Error('network'))).toBe(
      'Không kết nối được máy chủ. Vui lòng kiểm tra kết nối và thử lại.',
    );
  });
});

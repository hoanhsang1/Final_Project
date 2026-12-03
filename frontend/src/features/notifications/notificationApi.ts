import { apiClient } from '../../lib/api';
import { getApiCode } from '../platform/errorCodes';
import { isVietnameseText } from '../platform/vietnameseText';
import { MSG_NOTIFICATION } from './notificationMessages';
import type { MarkAllReadResult, NotificationItem } from './types';

export class NotificationApiError extends Error {
  readonly code?: string;
  readonly status?: number;

  constructor(message: string, options: { code?: string; status?: number } = {}) {
    super(message);
    this.name = 'NotificationApiError';
    this.code = options.code;
    this.status = options.status;
  }
}

interface ErrorInfo {
  code?: string;
  status?: number;
  message: string;
}

function errorInfo(error: unknown): ErrorInfo {
  const response = (error as { response?: { status?: number; data?: { message?: unknown } } } | null)
    ?.response;
  const raw = response?.data?.message;
  return {
    code: getApiCode(error),
    status: response?.status,
    message: typeof raw === 'string' ? raw.trim() : '',
  };
}

function vietnameseMessage(info: ErrorInfo): string {
  if (info.message && isVietnameseText(info.message)) return info.message;
  if (info.status === undefined) return MSG_NOTIFICATION.NETWORK_ERROR;
  if (info.status === 401) return MSG_NOTIFICATION.SESSION_EXPIRED;
  if (info.status === 403) return MSG_NOTIFICATION.FORBIDDEN;
  return MSG_NOTIFICATION.LOAD_FAILED;
}

function toNotificationApiError(error: unknown): NotificationApiError {
  const info = errorInfo(error);
  return new NotificationApiError(vietnameseMessage(info), { code: info.code, status: info.status });
}

async function request<T>(fn: () => Promise<{ data: T }>): Promise<T> {
  try {
    const { data } = await fn();
    return data;
  } catch (error) {
    throw toNotificationApiError(error);
  }
}

export function notificationErrorMessage(error: unknown): string {
  if (error instanceof NotificationApiError) return error.message;
  return vietnameseMessage(errorInfo(error));
}

export const fetchNotifications = (): Promise<NotificationItem[]> =>
  request(() => apiClient.get<NotificationItem[]>('/api/notifications'));

export const markNotificationRead = (id: string): Promise<void> =>
  request(() =>
    apiClient.post<void>(`/api/notifications/${encodeURIComponent(id)}/read`),
  ).then(() => undefined);

export const markAllNotificationsRead = (): Promise<MarkAllReadResult> =>
  request(() => apiClient.post<MarkAllReadResult>('/api/notifications/read-all'));

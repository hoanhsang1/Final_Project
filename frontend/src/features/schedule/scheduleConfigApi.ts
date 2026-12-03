import { apiClient } from '../../lib/api';
import { getApiCode } from '../platform/errorCodes';
import { SCHEDULE_CONFIG_ERROR_MESSAGES, MSG_SCHEDULE_CONFIG } from './scheduleConfigMessages';

/** Một tiết trong lưới tiết cấp tổ chức — giờ dạng `HH:mm` (BE @JsonFormat). */
export interface TimeSlotConfig {
  id?: string;
  periodNo: number;
  name: string | null;
  startTime: string;
  endTime: string;
  joinsNext: boolean;
  isActive: boolean;
}

export interface TimeSlotConfigResponse {
  slots: TimeSlotConfig[];
}

export interface TimeSlotConfigPayload {
  slots: Omit<TimeSlotConfig, 'id'>[];
}

export class ScheduleConfigApiError extends Error {
  readonly code?: string;
  readonly status?: number;

  constructor(message: string, options: { code?: string; status?: number } = {}) {
    super(message);
    this.name = 'ScheduleConfigApiError';
    this.code = options.code;
    this.status = options.status;
  }
}

function messageFor(error: unknown): string {
  const response = (error as { response?: { status?: number } } | null)?.response;
  const code = getApiCode(error);
  if (code && SCHEDULE_CONFIG_ERROR_MESSAGES[code]) return SCHEDULE_CONFIG_ERROR_MESSAGES[code];
  if (response?.status === 403) return SCHEDULE_CONFIG_ERROR_MESSAGES.FORBIDDEN;
  if (response?.status === undefined) return MSG_SCHEDULE_CONFIG.LOAD_ERROR;
  return MSG_SCHEDULE_CONFIG.SAVE_ERROR;
}

function toApiError(error: unknown): ScheduleConfigApiError {
  const status = (error as { response?: { status?: number } } | null)?.response?.status;
  return new ScheduleConfigApiError(messageFor(error), { code: getApiCode(error), status });
}

export function scheduleConfigErrorMessage(error: unknown): string {
  if (error instanceof ScheduleConfigApiError) return error.message;
  return messageFor(error);
}

async function request<T>(fn: () => Promise<{ data: T }>): Promise<T> {
  try {
    const { data } = await fn();
    return data;
  } catch (error) {
    throw toApiError(error);
  }
}

/** `GET /api/schedule-config/time-slots` — cần quyền `schedule.config`. */
export const fetchTimeSlots = (): Promise<TimeSlotConfigResponse> =>
  request(() => apiClient.get<TimeSlotConfigResponse>('/api/schedule-config/time-slots'));

/** `PUT /api/schedule-config/time-slots` — thay toàn bộ lưới tiết của tổ chức. */
export const replaceTimeSlots = (
  payload: TimeSlotConfigPayload,
): Promise<TimeSlotConfigResponse> =>
  request(() =>
    apiClient.put<TimeSlotConfigResponse>('/api/schedule-config/time-slots', payload),
  );

/** `HH:mm` hợp lệ, có so sánh giờ kết thúc sau giờ bắt đầu. */
export function isValidSlotTime(startTime: string, endTime: string): boolean {
  const pattern = /^([01]\d|2[0-3]):[0-5]\d$/;
  if (!pattern.test(startTime.trim()) || !pattern.test(endTime.trim())) return false;
  return endTime.trim() > startTime.trim();
}

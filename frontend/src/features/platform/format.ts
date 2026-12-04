/**
 * Định dạng ngày giờ dùng chung cho **mọi khu vực** (`/quan-tri`, `/to-chuc`,
 * `/dao-tao`).
 *
 * Đặt ở `features/platform` thay vì `features/sprint4/labels` để màn quản trị
 * không phải import chéo sang module đào tạo.
 */
import dayjs from 'dayjs';
import timezone from 'dayjs/plugin/timezone';
import utc from 'dayjs/plugin/utc';

dayjs.extend(utc);
dayjs.extend(timezone);

/** Mọi mốc thời gian hiển thị theo giờ Việt Nam, không phụ thuộc múi giờ máy. */
const VN_TIMEZONE = 'Asia/Ho_Chi_Minh';

/**
 * Chuỗi có kèm múi giờ (`Z` hoặc `+07:00`) mới cần đổi sang giờ Việt Nam.
 * Chuỗi không kèm múi giờ (`2026-12-01T07:30:00`, `2026-12-01`) được hiểu là
 * giờ địa phương của trường — đổi múi giờ sẽ làm lệch ngày/giờ.
 */
function hasTimezone(value: string): boolean {
  return /(?:Z|[+-]\d{2}:?\d{2})$/i.test(value.trim());
}

function toVietnamTime(value: string | number) {
  const parsed = dayjs(value);
  if (!parsed.isValid()) return null;
  return typeof value === 'number' || hasTimezone(value)
    ? parsed.tz(VN_TIMEZONE)
    : parsed;
}

/**
 * `DD/MM/YYYY HH:mm` — định dạng chốt trong
 * `docs/phase-1/frontend-ui-plan.md` (bảng log: "Thời gian → DD/MM/YYYY HH:mm").
 *
 * Giá trị thiếu hoặc không parse được trả `—`: không trả chuỗi gốc, vì chuỗi đó
 * có thể là ISO hoặc rác kỹ thuật lọt ra UI.
 *
 * `number` = epoch milliseconds (mốc lưu nháp cục bộ), không phải chuỗi BE.
 */
export function formatDateTime(value?: string | number | null): string {
  if (value === undefined || value === null || value === '') return '—';
  const parsed = toVietnamTime(value);
  return parsed ? parsed.format('DD/MM/YYYY HH:mm') : '—';
}

/**
 * `DD/MM/YYYY` — ngày thuần (ngày sinh, ngày tạo, khoảng ngày của nháp lịch).
 * Giá trị thiếu/không parse được trả `—`, không trả chuỗi gốc.
 */
export function formatDate(value?: string | null): string {
  if (!value) return '—';
  const parsed = toVietnamTime(value);
  return parsed ? parsed.format('DD/MM/YYYY') : '—';
}

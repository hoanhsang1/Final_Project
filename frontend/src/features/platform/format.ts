/**
 * Định dạng ngày giờ dùng chung cho **mọi khu vực** (`/quan-tri`, `/to-chuc`,
 * `/dao-tao`).
 *
 * Đặt ở `features/platform` thay vì `features/sprint4/labels` để màn quản trị
 * không phải import chéo sang module đào tạo.
 */
import dayjs from 'dayjs';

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
  const parsed = dayjs(value);
  return parsed.isValid() ? parsed.format('DD/MM/YYYY HH:mm') : '—';
}

/**
 * `DD/MM/YYYY` — ngày thuần (ngày sinh, ngày tạo, khoảng ngày của nháp lịch).
 * Giá trị thiếu/không parse được trả `—`, không trả chuỗi gốc.
 */
export function formatDate(value?: string | null): string {
  if (!value) return '—';
  const parsed = dayjs(value);
  return parsed.isValid() ? parsed.format('DD/MM/YYYY') : '—';
}

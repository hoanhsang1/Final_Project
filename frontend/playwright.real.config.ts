import base from './playwright.config';
import { defineConfig } from '@playwright/test';

/**
 * Cấu hình cho bộ e2e **chạy API thật** (`e2e/real-api.e2e.ts`), tách khỏi
 * `playwright.config.ts` để 126 ca mock không bị đỏ oan khi không có BE.
 * `webServer: undefined`: tự bật preview với gateway thật (máy này không có npm trong PATH).
 *
 *   VITE_API_TARGET=http://127.0.0.1:9080 $NODE node_modules/vite/bin/vite.js preview \
 *     --host 127.0.0.1 --port 5173 --strictPort
 *   $NODE node_modules/@playwright/test/cli.js test --config playwright.real.config.ts
 *
 * Cổng PHẢI là 5173 (khớp `baseURL`): gateway nhận `Origin: http://127.0.0.1:<port>` và
 * CORS chỉ cho 5173, cổng khác bị 403 'Invalid CORS request' ngay ở bước đăng nhập.
 */
export default defineConfig({
  ...base,
  testMatch: '**/real-api.e2e.ts',
  use: { ...base.use, baseURL: 'http://127.0.0.1:5173' },
  // DB e2e là tài nguyên dùng chung: chạy tuần tự để số liệu đọc được ổn định.
  fullyParallel: false,
  workers: 1,
  webServer: undefined,
});

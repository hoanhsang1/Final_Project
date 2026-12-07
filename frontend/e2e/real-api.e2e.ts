import { expect, test, type Page } from '@playwright/test';

/**
 * E2E **trên API thật** — KHÔNG một dòng `page.route` nào.
 *
 * Khác hẳn `e2e/*.spec.ts` (mock + JWT giả): ở đây FE chạy bản build `vite preview`
 * nhưng `/api` được Vite proxy sang gateway thật (mặc định `http://127.0.0.1:9080`),
 * DB là `mems_e2e_*` đã nạp `seed-e2e.sql`. Đăng nhập thật bằng tài khoản seed
 * (`Sample@123456`) → token thật, quyền thật, dữ liệu thật.
 *
 * Điều kiện: `docs/phase-1/e2e/run-services.sh` đang chạy và preview bật bằng
 * `VITE_API_TARGET=http://127.0.0.1:9080`.
 *
 * Tên file cố ý là `.e2e.ts` (không phải `.spec.ts`) để Playwright KHÔNG nhặt nó
 * trong lần chạy bộ mock (`playwright.config.ts`), tránh 126 ca mock đỏ oan vì
 * không có BE. Chạy riêng bằng `playwright.real.config.ts`.
 */

const PASSWORD = 'Sample@123456';
/**
 * /to-chuc render danh sách phòng ban, không hiển thị tên tổ chức.
 * Dùng tên phòng ban của org 1 trong `seed-e2e.sql` làm bằng chứng dữ liệu thật.
 */
const DEPT1_NAME = 'To Hoc vu E2E';
const NO_CLASSES_ERROR = 'Không tải được danh sách lớp học.';

async function loginViaUi(page: Page, username: string): Promise<void> {
  await page.goto('/dang-nhap');
  await page.getByLabel('Tên đăng nhập').fill(username);
  await page.getByLabel('Mật khẩu', { exact: true }).fill(PASSWORD);
  await page.getByRole('button', { name: 'Đăng nhập' }).click();
  await expect(page).not.toHaveURL(/\/dang-nhap$/);
}

/** Đăng nhập thẳng qua gateway để lấy token thật cho các assert mức API. */
async function apiLogin(page: Page, username: string, password = PASSWORD) {
  return page.request.post('/api/v1/auth/login', {
    data: { username, password },
  });
}

test.describe('API thật — đăng nhập và khu vực đào tạo', () => {
  test('TC-REAL-01 — giáo vụ đăng nhập thật (không JWT giả) vào đúng /dao-tao', async ({ page }) => {
    const loginResponse = page.waitForResponse(
      (r) => r.url().includes('/api/v1/auth/login') && r.request().method() === 'POST',
    );

    await loginViaUi(page, 'e2e_giao_vu');

    // 1) Đăng nhập đi qua gateway thật và trả 200 (mock cũ không hề gọi endpoint này).
    expect((await loginResponse).status()).toBe(200);
    await expect(page).toHaveURL(/\/dao-tao/);

    // 2) Token thật đã được lưu — có 3 phần JWT, không phải chuỗi giả `...sig`.
    const token = await page.evaluate(() => window.localStorage.getItem('mems.accessToken'));
    expect(token?.split('.')).toHaveLength(3);

    // 3) Menu khu vực đào tạo render từ quyền thật.
    await expect(page.getByRole('link', { name: 'Lớp học' }).first()).toBeVisible();
  });

  test('TC-REAL-02 — /dao-tao/lop-hoc đọc 10 lớp thật từ DB e2e', async ({ page }) => {
    await loginViaUi(page, 'e2e_giao_vu');

    const classesResponse = page.waitForResponse(
      (r) => r.url().includes('/api/classes') && r.request().method() === 'GET',
    );
    await page.goto('/dao-tao/lop-hoc');

    const response = await classesResponse;
    expect(response.status()).toBe(200);
    const body = (await response.json()) as { items?: unknown[]; total?: number };

    // Số liệu THẬT do BE trả, không phải fixture: seed-e2e.sql có đúng 10 lớp 10A…10O.
    const total = body.total ?? body.items?.length ?? 0;
    console.log(`[REAL] GET /api/classes → HTTP ${response.status()}, total=${total}`);
    expect(total).toBe(10);

    await expect(page.getByText('10 lớp', { exact: true })).toBeVisible();
    await expect(page.getByRole('row').filter({ hasText: '10A' }).first()).toBeVisible();
    await expect(page.getByRole('row').filter({ hasText: '10G' }).first()).toBeVisible();
    await expect(page.getByText(NO_CLASSES_ERROR)).toHaveCount(0);
  });

  test('TC-REAL-03 — /dao-tao/hoc-sinh đọc học sinh thật, không rơi vào trạng thái lỗi', async ({
    page,
  }) => {
    await loginViaUi(page, 'e2e_giao_vu');

    const studentsResponse = page.waitForResponse(
      (r) => r.url().includes('/api/students') && r.request().method() === 'GET',
    );
    await page.goto('/dao-tao/hoc-sinh');

    const response = await studentsResponse;
    expect(response.status()).toBe(200);
    const body = (await response.json()) as { items?: unknown[]; total?: number };
    const total = body.total ?? body.items?.length ?? 0;
    console.log(`[REAL] GET /api/students → HTTP ${response.status()}, total=${total}`);
    expect(total).toBeGreaterThan(0);

    // `E2E-SELF` là học sinh có thật trong seed-e2e.sql.
    await expect(page.getByText('E2E-SELF', { exact: true }).first()).toBeVisible();
  });
});

test.describe('API thật — hợp đồng tầng API (quyền do BE quyết định)', () => {
  test('TC-REAL-04 — thiếu token thì gateway/BE trả 401, không trả dữ liệu', async ({ page }) => {
    const response = await page.request.get('/api/classes');

    console.log(`[REAL] GET /api/classes (không token) → HTTP ${response.status()}`);
    expect(response.status()).toBe(401);
  });

  test('TC-REAL-05 — sai mật khẩu thì 401 từ BE, không cấp token', async ({ page }) => {
    const response = await apiLogin(page, 'e2e_giao_vu', 'sai-mat-khau-123');

    expect(response.status()).toBe(401);
    expect(await response.text()).not.toContain('accessToken');
  });

  test('TC-REAL-06 — token giáo vụ gọi /api/classes được 200 kèm dữ liệu thật', async ({
    page,
  }) => {
    const login = await apiLogin(page, 'e2e_giao_vu');
    expect(login.status()).toBe(200);
    const { accessToken } = (await login.json()) as { accessToken: string };

    const response = await page.request.get('/api/classes', {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    expect(response.status()).toBe(200);

    const body = (await response.json()) as { items?: unknown[] };
    expect(Array.isArray(body.items)).toBe(true);
    expect(body.items?.length ?? 0).toBeGreaterThan(0);
  });
});

test.describe('API thật — chủ tổ chức và chặn khu vực đào tạo', () => {
  test('TC-REAL-07 — OWNER thấy tổ chức thật của mình ở /to-chuc, bị chặn khỏi /dao-tao', async ({
    page,
  }) => {
    await loginViaUi(page, 'e2e_owner');
    await expect(page).toHaveURL(/\/to-chuc/);

    // Phòng ban lấy từ DB thật (seed-e2e.sql), không phải fixture của mock.
    await expect(page.getByText(DEPT1_NAME).first()).toBeVisible();

    // Gõ thẳng URL khu vực đào tạo → màn 403 của FE (luật: OWNER chỉ dùng /to-chuc).
    await page.goto('/dao-tao/lop-hoc');
    await expect(page.getByText('Truy cập bị hạn chế', { exact: true })).toBeVisible();
  });
});

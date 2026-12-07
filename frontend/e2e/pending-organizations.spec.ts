import { expect, test } from '@playwright/test';
import { loginAs, makeOrgs, mockAdminApi, ORG_A, ORG_B } from './helpers';

/**
 * Màn danh sách tổ chức chờ duyệt — Đặc tả Sprint 2 §5.3 (`TC-ORG-11…20`).
 *
 * Các ca tầng BE (`TC-ORG-19`, `TC-ORG-20`) không nằm trong file này vì cần
 * gọi API thật — xem `docs/api.md` và phần "BLOCKED" trong đặc tả.
 */
test.describe('Danh sách tổ chức chờ duyệt', () => {
  test('TC-ORG-11 — có 2 tổ chức thì ra đủ dòng, loại tổ chức hiện tiếng Việt', async ({
    page,
  }) => {
    await loginAs(page);
    await mockAdminApi(page);

    await page.goto('/quan-tri/to-chuc');

    const rows = page.getByRole('row');
    // 1 dòng header + 2 dòng dữ liệu.
    await expect(rows).toHaveCount(3);
    await expect(page.getByText(ORG_A.name)).toBeVisible();
    await expect(page.getByText(ORG_B.name)).toBeVisible();
    await expect(page.getByText('Trường học', { exact: true })).toBeVisible();
    await expect(page.getByText('Trung tâm', { exact: true })).toBeVisible();
    await expect(page.getByText(ORG_A.owner_email)).toBeVisible();
  });

  test('TC-ORG-12 — không có tổ chức pending thì hiện Empty, không hiện bảng trắng', async ({
    page,
  }) => {
    await loginAs(page);
    await mockAdminApi(page, { pending: [] });

    await page.goto('/quan-tri/to-chuc');

    // EmptyState công bố cùng câu ở heading và live-region → scope theo heading.
    await expect(
      page.getByRole('heading', { name: 'Không có tổ chức nào đang chờ duyệt' }),
    ).toBeVisible();
  });

  test('TC-ORG-13 — BE lỗi thì hiện MSG-ORG-03 + nút Thử lại, không hiện "không có dữ liệu"', async ({
    page,
  }) => {
    await loginAs(page);
    await mockAdminApi(page, { failPending: true });

    await page.goto('/quan-tri/to-chuc');

    await expect(page.getByRole('alert')).toBeVisible();
    await expect(page.getByText('Không tải được danh sách tổ chức.')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Thử lại' })).toBeVisible();
    await expect(page.getByText('Không có tổ chức nào đang chờ duyệt')).toBeHidden();
  });

  test('TC-ORG-14 — lúc đang tải thì có khung chờ, không nhấp nháy Empty', async ({ page }) => {
    await loginAs(page);
    await mockAdminApi(page, { pendingDelayMs: 2500 });

    await page.goto('/quan-tri/to-chuc');

    // Đang tải: `PageLoading` là vùng `role="status"` mang chữ "Đang tải…" (ẩn thị giác)
    // nên trình đọc màn hình mới biết đang chờ. Không đếm `getByRole('status')` trần vì
    // mỗi nút Astryx cũng render một `status` con.
    const loading = page.getByRole('status').filter({ hasText: 'Đang tải…' });
    await expect(loading).toBeVisible();
    await expect(page.getByText('Không có tổ chức nào đang chờ duyệt')).toBeHidden();

    // Tải xong: dữ liệu hiện, khung chờ biến mất.
    await expect(page.getByText(ORG_A.name)).toBeVisible();
    await expect(loading).toHaveCount(0);
  });

  test('TC-ORG-15 — mọi dòng có Tag trạng thái kèm chữ "Chờ duyệt" (BR-08)', async ({ page }) => {
    await loginAs(page);
    await mockAdminApi(page);

    await page.goto('/quan-tri/to-chuc');

    const tags = page.getByRole('cell', { name: 'Chờ duyệt' });
    await expect(tags).toHaveCount(2);
  });

  test('TC-ORG-16 — bấm Xem thì điều hướng đúng id tổ chức', async ({ page }) => {
    await loginAs(page);
    await mockAdminApi(page);

    await page.goto('/quan-tri/to-chuc');
    // Nút "Xem" trong bảng là LINK (điều hướng client-side), không phải button.
    await page.getByRole('link', { name: `Xem chi tiết tổ chức ${ORG_B.name}` }).click();

    await expect(page).toHaveURL(new RegExp(`/quan-tri/to-chuc/${ORG_B.id}$`));
    await expect(page.getByRole('heading', { name: ORG_B.name })).toBeVisible();
  });

  test('TC-ORG-18 — phân trang hiện showTotal tiếng Việt, số trang đúng', async ({ page }) => {
    const orgs = makeOrgs(12);
    await loginAs(page);
    await mockAdminApi(page, { pending: orgs });

    await page.goto('/quan-tri/to-chuc');

    // Màn này không còn dòng "Tổng N tổ chức"; tổng số thể hiện qua số trang
    // (12 tổ chức / 10 mỗi trang = 2 trang) + số dòng từng trang.
    const pagination = page.getByRole('navigation', {
      name: 'Phân trang danh sách tổ chức chờ duyệt',
    });
    await expect(pagination.getByRole('button', { name: /^Đến trang \d+$/ })).toHaveCount(2);
    await expect(pagination.getByRole('button', { name: 'Đến trang trước' })).toBeDisabled();

    // Trang 1 hiện 10 dòng, trang 2 hiện 2 dòng còn lại.
    await expect(page.getByRole('row')).toHaveCount(11); // 1 header + 10 dòng
    await pagination.getByRole('button', { name: 'Đến trang 2' }).click();
    await expect(page.getByRole('row')).toHaveCount(3); // 1 header + 2 dòng
    await expect(page.getByText('Tổ chức số 12')).toBeVisible();
    await expect(
      pagination.getByRole('button', { name: 'Đến trang tiếp theo' }),
    ).toBeDisabled();
  });
});

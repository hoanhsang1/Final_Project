import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { UseQueryResult } from '@tanstack/react-query';
import { describe, expect, it, vi } from 'vitest';
import { AdminApiError } from '../../features/admin/adminApi';
import { LOAD_ERROR_MESSAGE } from '../../features/platform/loadError';
import type { AuditLogItem, PageResponse } from '../../features/admin/types';
import AuditLogTable from './AuditLogTable';

type AuditQuery = UseQueryResult<PageResponse<AuditLogItem>>;

const EMPTY_PAGE: PageResponse<AuditLogItem> = { items: [], total: 0, page: 1, size: 20 };

/**
 * Dựng kết quả query tối thiểu — component chỉ đọc các cờ trạng thái và `data`,
 * nên không cần chạy mạng thật.
 */
function makeQuery(overrides: Partial<Record<keyof AuditQuery, unknown>> = {}): AuditQuery {
  return {
    data: undefined,
    isPending: false,
    isError: false,
    isFetching: false,
    refetch: vi.fn(),
    ...overrides,
  } as unknown as AuditQuery;
}

function renderTable(query: AuditQuery) {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={queryClient}>
      <AuditLogTable
        query={query}
        page={1}
        pageSize={20}
        emptyText="Chưa có sự kiện nào"
        errorText="Không tải được nhật ký."
      />
    </QueryClientProvider>,
  );
}

describe('AuditLogTable — nhánh 404 "tính năng đang chờ backend"', () => {
  it('404 ở endpoint collection → báo đang hoàn thiện, KHÔNG hiện câu rỗng/lỗi tải', () => {
    renderTable(
      makeQuery({
        isError: true,
        error: new AdminApiError('Not Found', 404),
      }),
    );

    expect(
      screen.getByText('Tính năng này đang được hoàn thiện. Vui lòng quay lại sau.'),
    ).toBeInTheDocument();
    expect(screen.queryByText('Chưa có sự kiện nào')).not.toBeInTheDocument();
    expect(screen.queryByText('Không tải được nhật ký.')).not.toBeInTheDocument();
    expect(screen.queryByText(LOAD_ERROR_MESSAGE.NOT_FOUND)).not.toBeInTheDocument();
  });

  it('404 vẫn có nút "Thử lại" gọi lại query', async () => {
    const refetch = vi.fn();
    renderTable(makeQuery({ isError: true, error: new AdminApiError('Not Found', 404), refetch }));

    await userEvent.click(screen.getByRole('button', { name: 'Thử lại' }));

    expect(refetch).toHaveBeenCalledTimes(1);
  });

  it('lỗi khác 404 (500) → hiện câu lỗi tải dữ liệu, KHÔNG báo "đang hoàn thiện"', () => {
    renderTable(makeQuery({ isError: true, error: new AdminApiError('Server Error', 500) }));

    expect(screen.getByText('Không tải được nhật ký.')).toBeInTheDocument();
    expect(screen.getByText(LOAD_ERROR_MESSAGE.SERVER)).toBeInTheDocument();
    expect(
      screen.queryByText('Tính năng này đang được hoàn thiện. Vui lòng quay lại sau.'),
    ).not.toBeInTheDocument();
  });

  it('không có sự kiện → câu rỗng của màn, không phải câu 404', () => {
    renderTable(makeQuery({ data: EMPTY_PAGE }));

    expect(screen.getByText('Chưa có sự kiện nào')).toBeInTheDocument();
    expect(
      screen.queryByText('Tính năng này đang được hoàn thiện. Vui lòng quay lại sau.'),
    ).not.toBeInTheDocument();
  });
});

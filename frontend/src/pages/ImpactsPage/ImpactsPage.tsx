import {
  Badge,
  Banner,
  Button,
  HStack,
  pixel,
  proportional,
  Selector,
  Stack,
  Table,
} from '@astryxdesign/core';
import type { TableColumn } from '@astryxdesign/core';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { AppLink } from '../../components/AppLink/AppLink';
import EmptyState from '../../components/EmptyState/EmptyState';
import ForbiddenNotice from '../../components/ForbiddenNotice/ForbiddenNotice';
import PageHeader from '../../components/PageHeader/PageHeader';
import PageLoading from '../../components/PageLoading/PageLoading';
import { hasAnyPermissionWithAliases, isOwnerRole } from '../../features/auth/permissions';
import { formatDateTime } from '../../features/sprint4/labels';
import { fetchImpacts, scheduleErrorMessage } from '../../features/schedule/scheduleApi';
import { MSG_SCHEDULE } from '../../features/schedule/scheduleMessages';
import type { SessionImpact } from '../../features/schedule/types';
import { useAuthStore } from '../../stores/authStore';
import { useDepartmentScope } from '../../hooks/useDepartmentScope';

type ImpactRow = SessionImpact & Record<string, unknown>;

/** Bộ lọc trạng thái — người dùng chọn, không gõ mã. `PENDING` không có trong
 * bảng trạng thái nên trước đây gõ đúng chữ vẫn ra rỗng. */
const IMPACT_STATUS_OPTIONS = [
  { value: 'OPEN', label: 'Chờ xử lý' },
  { value: 'RESOLVED', label: 'Đã xử lý' },
  { value: 'DISMISSED', label: 'Bỏ qua' },
];

/**
 * Nhãn cho người dùng — không in mã kỹ thuật (`FACILITY_INCIDENT`) hay UUID nguồn.
 * BE hiện chỉ phát một loại nguồn; giá trị lạ rơi về câu chung.
 */
function impactSourceLabel(sourceType?: string | null): string {
  if (!sourceType) return 'Thay đổi từ hệ thống';
  if (sourceType === 'FACILITY_INCIDENT') return 'Sự cố phòng học hoặc thiết bị';
  return 'Thay đổi từ hệ thống';
}

/** Trạng thái xử lý của buổi bị ảnh hưởng. */
function impactStatusLabel(status?: string | null): string {
  switch ((status ?? '').toUpperCase()) {
    case 'OPEN':
      return 'Chờ xử lý';
    case 'RESOLVED':
      return 'Đã xử lý';
    case 'DISMISSED':
      return 'Bỏ qua';
    default:
      return 'Chưa rõ trạng thái';
  }
}

/** Màn danh sách buổi bị ảnh hưởng (`/dao-tao/lich/buoi-bi-anh-huong`). */
export default function ImpactsPage() {
  // Phòng ban lấy từ phiên đăng nhập (hoặc `?departmentId=` khi mở từ liên kết).
  const { departmentId } = useDepartmentScope();
  const permissions = useAuthStore((s) => s.permissions);
  const backendRoles = useAuthStore((s) => s.backendRoles);
  const canView =
    isOwnerRole(backendRoles) || hasAnyPermissionWithAliases(permissions, ['schedule.view']);

  const [statusInput, setStatusInput] = useState('');
  const [status, setStatus] = useState('');

  const listQuery = useQuery({
    queryKey: ['schedule-impacts', departmentId, status],
    queryFn: () => fetchImpacts({ departmentId, status: status || undefined }),
    enabled: canView && Boolean(departmentId),
  });

  const columns: TableColumn<ImpactRow>[] = [
    {
      key: 'className',
      header: 'Lớp',
      width: proportional(1, { minWidth: 140 }),
      renderCell: (row) => row.className || 'Lớp chưa đặt tên',
    },
    {
      key: 'source',
      header: 'Nguồn ảnh hưởng',
      width: proportional(1, { minWidth: 200 }),
      renderCell: (row) => impactSourceLabel(row.sourceType),
    },
    {
      key: 'startTime',
      header: 'Bắt đầu',
      width: pixel(180),
      renderCell: (row) => formatDateTime(row.startTime),
    },
    {
      key: 'status',
      header: 'Trạng thái',
      width: pixel(140),
      renderCell: (row) => <Badge variant="neutral" label={impactStatusLabel(row.status)} />,
    },
    {
      key: 'details',
      header: 'Chi tiết',
      width: proportional(1, { minWidth: 200 }),
      renderCell: (row) => row.details || '—',
    },
  ];

  return (
    <Stack direction="vertical" gap={4}>
      <PageHeader
        title={MSG_SCHEDULE.IMPACTS_TITLE}
        extra={<AppLink to="/dao-tao/lich">{MSG_SCHEDULE.BACK_TO_SCHEDULE}</AppLink>}
      >
        {canView ? (
          <HStack gap={3} wrap="wrap" align="end">
            <Selector
              label={MSG_SCHEDULE.STATUS}
              hasClear
              placeholder="Tất cả trạng thái"
              options={IMPACT_STATUS_OPTIONS}
              value={statusInput || null}
              onChange={(value) => setStatusInput(value ?? '')}
            />
            <Button
              variant="secondary"
              size="lg"
              label={MSG_SCHEDULE.SEARCH}
              onClick={() => setStatus(statusInput.trim())}
            />
          </HStack>
        ) : null}
      </PageHeader>

      {!canView ? (
        <ForbiddenNotice />
      ) : !departmentId ? (
        <Banner
          status="warning"
          title={MSG_SCHEDULE.DEPARTMENT_HINT}
          description={MSG_SCHEDULE.DEPARTMENT_MISSING}
          collapsible={false}
          role="status"
        />
      ) : listQuery.isError ? (
        <Banner
          status="error"
          title={MSG_SCHEDULE.IMPACTS_LOAD_ERROR}
          description={scheduleErrorMessage(listQuery.error)}
          collapsible={false}
          role="alert"
          endContent={
            <Button
              variant="secondary"
              size="sm"
              label={MSG_SCHEDULE.RETRY}
              onClick={() => listQuery.refetch()}
            />
          }
        />
      ) : listQuery.isLoading ? (
        <PageLoading />
      ) : (
        <Table<ImpactRow>
          data={(listQuery.data ?? []) as ImpactRow[]}
          columns={columns}
          idKey="id"
          hasHover
          textOverflow="truncate"
          emptyState={<EmptyState description={MSG_SCHEDULE.IMPACTS_EMPTY} compact />}
        />
      )}
    </Stack>
  );
}

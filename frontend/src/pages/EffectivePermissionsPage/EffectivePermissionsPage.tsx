import {
  Badge,
  Banner,
  Button,
  HStack,
  Stack,
  Table,
  Text,
  TextInput,
  VStack,
  pixel,
  proportional,
} from '@astryxdesign/core';
import type { TableColumn } from '@astryxdesign/core';
import { useQuery } from '@tanstack/react-query';
import { useMemo, useState } from 'react';
import EmptyState from '../../components/EmptyState/EmptyState';
import ForbiddenNotice from '../../components/ForbiddenNotice/ForbiddenNotice';
import PageHeader from '../../components/PageHeader/PageHeader';
import PageLoading from '../../components/PageLoading/PageLoading';
import {
  MSG_EFFECTIVE_PERMISSIONS as MSG,
  effectivePermissionsErrorMessage,
  fetchEffectivePermissions,
  permissionGroupLabel,
} from '../../features/auth/effectivePermissionsApi';
import { permissionLabel } from '../../features/owner/permissionLabels';

type Row = {
  code: string;
  label: string;
  group: string;
  scopes: string[];
  delegated: boolean;
};

function scopeLabel(scope: string): string {
  if (scope === 'ORGANIZATION') return MSG.SCOPE_ORGANIZATION;
  if (scope.startsWith('DEPARTMENT')) return MSG.SCOPE_DEPARTMENT;
  return scope;
}

/**
 * Màn "Quyền hiệu lực của tôi" (`/dao-tao/quyen-cua-toi`).
 *
 * Trả lời câu hỏi hay gặp khi phân quyền: "tài khoản này *thực sự* có quyền gì?" —
 * quyền trong JWT chỉ là ảnh chụp lúc đăng nhập, còn BE chốt lại từ role + phòng ban
 * + uỷ quyền. Đây là bản chỉ đọc, không có hành động ghi.
 */
export default function EffectivePermissionsPage() {
  const [keyword, setKeyword] = useState('');

  const query = useQuery({
    queryKey: ['effective-permissions', 'me'],
    queryFn: fetchEffectivePermissions,
    staleTime: 60_000,
  });

  const rows = useMemo<Row[]>(() => {
    const data = query.data;
    if (!data) return [];
    const delegated = new Set(data.delegatedPermissions);
    return data.permissions
      .map((code) => ({
        code,
        // Người dùng thấy tên công việc; mã quyền chỉ là chi tiết phụ bên dưới.
        label: permissionLabel(code),
        group: permissionGroupLabel(code),
        scopes: data.permissionScopes[code] ?? [],
        delegated: delegated.has(code),
      }))
      .sort((a, b) => a.group.localeCompare(b.group) || a.label.localeCompare(b.label));
  }, [query.data]);

  const filtered = useMemo(() => {
    const needle = keyword.trim().toLowerCase();
    if (!needle) return rows;
    return rows.filter(
      (row) =>
        row.label.toLowerCase().includes(needle) ||
        row.group.toLowerCase().includes(needle) ||
        // Người quen mã cũ vẫn tìm được, nhưng mã không hiện ở cột chính.
        row.code.toLowerCase().includes(needle),
    );
  }, [keyword, rows]);

  const columns: TableColumn<Row>[] = [
    {
      key: 'label',
      header: MSG.COL_CODE,
      width: proportional(2, { minWidth: 220 }),
      renderCell: (row) => (
        <Text type="body">{row.label}</Text>
      ),
    },
    {
      key: 'group',
      header: MSG.COL_GROUP,
      width: proportional(1, { minWidth: 160 }),
      renderCell: (row) => <Text type="supporting">{row.group}</Text>,
    },
    {
      key: 'scopes',
      header: MSG.COL_SCOPE,
      width: proportional(1, { minWidth: 150 }),
      renderCell: (row) => (row.scopes.length === 0 ? '—' : row.scopes.map(scopeLabel).join(', ')),
    },
    {
      key: 'delegated',
      header: MSG.COL_DELEGATED,
      width: pixel(120),
      renderCell: (row) =>
        row.delegated ? <Badge variant="info" label={MSG.DELEGATED_ON} /> : MSG.DELEGATED_OFF,
    },
  ];

  const forbidden = (query.error as { status?: number } | null)?.status === 403;

  if (forbidden) {
    return (
      <Stack direction="vertical" gap={4}>
        <PageHeader title={MSG.TITLE} />
        <ForbiddenNotice title="Bạn không có quyền xem thông tin này." />
      </Stack>
    );
  }

  const loadError = query.isError ? effectivePermissionsErrorMessage(query.error) : null;

  return (
    <Stack direction="vertical" gap={4}>
      <PageHeader
        title={MSG.TITLE}
        subtitle={MSG.DESCRIPTION}
        extra={
          <Button
            variant="secondary"
            label={MSG.REFRESH}
            isLoading={query.isFetching && !query.isPending}
            onClick={() => void query.refetch()}
          />
        }
      />

      {query.isError ? (
        <Banner
          status="error"
          title={MSG.LOAD_ERROR}
          description={loadError ?? undefined}
          collapsible={false}
          role="alert"
          endContent={
            <Button
              variant="secondary"
              size="sm"
              label={MSG.RETRY}
              onClick={() => void query.refetch()}
            />
          }
        />
      ) : query.isPending ? (
        <PageLoading label={MSG.LOADING} />
      ) : rows.length === 0 ? (
        <EmptyState description={MSG.EMPTY} />
      ) : (
        <VStack gap={4}>
          <HStack gap={6} wrap="wrap">
            <VStack gap={1}>
              <Text type="supporting">{MSG.TOTAL}</Text>
              <Text type="large">{rows.length}</Text>
            </VStack>
            <VStack gap={1}>
              <Text type="supporting">{MSG.DEPARTMENT}</Text>
              <Text type="body">
                {query.data?.departmentId ? MSG.DEPARTMENT_SELF : MSG.NO_DEPARTMENT}
              </Text>
            </VStack>
          </HStack>

          <TextInput
            label={MSG.SEARCH_LABEL}
            placeholder={MSG.SEARCH_PLACEHOLDER}
            value={keyword}
            onChange={setKeyword}
          />

          <Table<Row>
            data={filtered}
            columns={columns}
            idKey="code"
            hasHover
            textOverflow="truncate"
            emptyState={<EmptyState description={MSG.NO_RESULT} compact />}
          />

          <Text type="supporting">{MSG.NOTE}</Text>
        </VStack>
      )}
    </Stack>
  );
}

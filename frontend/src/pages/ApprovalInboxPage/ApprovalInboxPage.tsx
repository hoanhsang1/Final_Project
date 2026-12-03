import {
  Badge,
  Banner,
  Button,
  HStack,
  Stack,
  Tab,
  TabList,
  Table,
  Text,
  VStack,
  pixel,
  proportional,
} from '@astryxdesign/core';
import type { TableColumn } from '@astryxdesign/core';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import EmptyState from '../../components/EmptyState/EmptyState';
import ForbiddenNotice from '../../components/ForbiddenNotice/ForbiddenNotice';
import PageHeader from '../../components/PageHeader/PageHeader';
import PageLoading from '../../components/PageLoading/PageLoading';
import {
  MSG_APPROVAL,
  approvalErrorMessage,
  approvalStatusLabel,
  approvalStepLabel,
  classKindLabel,
  fetchApprovalCapabilities,
  fetchApprovalInbox,
} from '../../features/approval/approvalApi';
import type {
  ClassLifecycleItem,
  ResignationRequestItem,
  TransferRequestItem,
} from '../../features/approval/approvalApi';
import { formatDateTime } from '../../features/sprint4/labels';
import ApprovalDecisionDialog from './ApprovalDecisionDialog';
import type { DecisionTarget } from './ApprovalDecisionDialog';

type TabKey = 'transfer' | 'resignation' | 'class';

/** Chi tiết lỗi chỉ hiện khi khác câu tiêu đề — tránh lặp cùng một câu hai lần. */
function errorDetail(error: unknown): string | undefined {
  const text = approvalErrorMessage(error, MSG_APPROVAL.LOAD_ERROR);
  return text === MSG_APPROVAL.LOAD_ERROR ? undefined : text;
}

type TransferRow = TransferRequestItem & Record<string, unknown>;
type ResignationRow = ResignationRequestItem & Record<string, unknown>;
type ClassRow = ClassLifecycleItem & Record<string, unknown>;

/**
 * Màn "Hộp duyệt yêu cầu" (`/dao-tao/duyet-yeu-cau`).
 *
 * Ba loại việc chờ duyệt có thật trong BE và gộp được ở một endpoint:
 * điều chuyển phòng ban (4 bước), nghỉ việc (theo phòng ban), vòng đời lớp
 * (đóng/huỷ lớp). Việc **đổi lịch** chưa có endpoint nên chưa có tab — xem
 * `docs/yeu-cau-be-con-thieu.md`.
 *
 * Không suy quyền từ menu/quyền JWT: `approval-capabilities` là câu trả lời của
 * policy nghiệp vụ; không có thẩm quyền thì cả màn là trạng thái "không có quyền".
 */
export default function ApprovalInboxPage() {
  const queryClient = useQueryClient();
  const [tab, setTab] = useState<TabKey>('transfer');
  const [target, setTarget] = useState<DecisionTarget | null>(null);

  const capabilitiesQuery = useQuery({
    queryKey: ['approval-capabilities'],
    queryFn: fetchApprovalCapabilities,
    staleTime: 60_000,
  });

  const canUseInbox = capabilitiesQuery.data?.any === true;

  const inboxQuery = useQuery({
    queryKey: ['approval-inbox'],
    queryFn: () => fetchApprovalInbox('PENDING'),
    enabled: canUseInbox,
  });

  const invalidate = () => {
    void queryClient.invalidateQueries({ queryKey: ['approval-inbox'] });
    void queryClient.invalidateQueries({ queryKey: ['approval-capabilities'] });
  };

  const transfers = inboxQuery.data?.transfers ?? [];
  const resignations = inboxQuery.data?.resignations ?? [];
  const classes = inboxQuery.data?.classLifecycle ?? [];

  const transferColumns: TableColumn<TransferRow>[] = [
    {
      key: 'person',
      header: MSG_APPROVAL.COL_PERSON,
      width: proportional(2, { minWidth: 180 }),
      renderCell: (row) => row.fullName ?? row.username ?? row.userId,
    },
    {
      key: 'route',
      header: MSG_APPROVAL.COL_ROUTE,
      width: proportional(2, { minWidth: 220 }),
      renderCell: (row) =>
        `${row.fromDepartmentName ?? MSG_APPROVAL.NO_VALUE} → ${row.toDepartmentName ?? MSG_APPROVAL.NO_VALUE}`,
    },
    {
      key: 'steps',
      header: MSG_APPROVAL.COL_STEPS,
      width: proportional(1, { minWidth: 160 }),
      renderCell: (row) =>
        row.actionableSteps.length === 0
          ? MSG_APPROVAL.NO_VALUE
          : row.actionableSteps.map(approvalStepLabel).join(', '),
    },
    {
      key: 'requestedAt',
      header: MSG_APPROVAL.COL_REQUESTED_AT,
      width: pixel(160),
      renderCell: (row) => formatDateTime(row.requestedAt),
    },
    {
      key: 'actions',
      header: MSG_APPROVAL.COL_ACTIONS,
      width: pixel(140),
      renderCell: (row) => (
        <Button
          variant="ghost"
          size="sm"
          label={MSG_APPROVAL.VIEW}
          aria-label={`${MSG_APPROVAL.VIEW} ${row.fullName ?? row.id}`}
          onClick={() => setTarget({ kind: 'transfer', item: row })}
        />
      ),
    },
  ];

  const resignationColumns: TableColumn<ResignationRow>[] = [
    {
      key: 'person',
      header: MSG_APPROVAL.COL_PERSON,
      width: proportional(2, { minWidth: 180 }),
      renderCell: (row) => row.fullName ?? row.username ?? row.userId,
    },
    {
      key: 'department',
      header: 'Phòng ban',
      width: proportional(2, { minWidth: 180 }),
      renderCell: (row) => row.departmentName ?? row.departmentId,
    },
    {
      key: 'reason',
      header: MSG_APPROVAL.COL_REASON,
      width: proportional(2, { minWidth: 200 }),
      renderCell: (row) => row.reason ?? MSG_APPROVAL.NO_VALUE,
    },
    {
      key: 'status',
      header: MSG_APPROVAL.COL_STATUS,
      width: pixel(130),
      renderCell: (row) => (
        <Badge variant={row.status === 'PENDING' ? 'warning' : 'neutral'} label={approvalStatusLabel(row.status)} />
      ),
    },
    {
      key: 'actions',
      header: MSG_APPROVAL.COL_ACTIONS,
      width: pixel(140),
      renderCell: (row) => (
        <Button
          variant="ghost"
          size="sm"
          label={MSG_APPROVAL.VIEW}
          aria-label={`${MSG_APPROVAL.VIEW} ${row.fullName ?? row.id}`}
          onClick={() => setTarget({ kind: 'resignation', item: row })}
        />
      ),
    },
  ];

  const classColumns: TableColumn<ClassRow>[] = [
    {
      key: 'classCode',
      header: MSG_APPROVAL.COL_CLASS,
      width: proportional(2, { minWidth: 180 }),
      renderCell: (row) => [row.classCode, row.className].filter(Boolean).join(' — ') || row.classId,
    },
    {
      key: 'kind',
      header: MSG_APPROVAL.COL_KIND,
      width: pixel(140),
      renderCell: (row) => classKindLabel(row.kind),
    },
    {
      key: 'studentCount',
      header: MSG_APPROVAL.COL_SIZE,
      width: pixel(100),
      renderCell: (row) => String(row.studentCount),
    },
    {
      key: 'reason',
      header: MSG_APPROVAL.COL_REASON,
      width: proportional(2, { minWidth: 200 }),
      renderCell: (row) => row.reason ?? MSG_APPROVAL.NO_VALUE,
    },
    {
      key: 'requestedAt',
      header: MSG_APPROVAL.COL_REQUESTED_AT,
      width: pixel(160),
      renderCell: (row) => formatDateTime(row.requestedAt),
    },
    {
      key: 'actions',
      header: MSG_APPROVAL.COL_ACTIONS,
      width: pixel(140),
      renderCell: (row) => (
        <Button
          variant="ghost"
          size="sm"
          label={MSG_APPROVAL.VIEW}
          aria-label={`${MSG_APPROVAL.VIEW} ${row.classCode ?? row.classId}`}
          onClick={() => setTarget({ kind: 'class', item: row })}
        />
      ),
    },
  ];

  if (capabilitiesQuery.isError) {
    return (
      <Stack direction="vertical" gap={4}>
        <PageHeader title={MSG_APPROVAL.TITLE} subtitle={MSG_APPROVAL.DESCRIPTION} />
        <Banner
          status="error"
          title={MSG_APPROVAL.LOAD_ERROR}
          description={errorDetail(capabilitiesQuery.error)}
          collapsible={false}
          role="alert"
          endContent={
            <Button
              variant="secondary"
              size="sm"
              label={MSG_APPROVAL.RETRY}
              onClick={() => void capabilitiesQuery.refetch()}
            />
          }
        />
      </Stack>
    );
  }

  if (capabilitiesQuery.isPending) {
    return (
      <Stack direction="vertical" gap={4}>
        <PageHeader title={MSG_APPROVAL.TITLE} subtitle={MSG_APPROVAL.DESCRIPTION} />
        <PageLoading label={MSG_APPROVAL.LOADING} />
      </Stack>
    );
  }

  if (!canUseInbox) {
    return (
      <Stack direction="vertical" gap={4}>
        <PageHeader title={MSG_APPROVAL.TITLE} subtitle={MSG_APPROVAL.DESCRIPTION} />
        <ForbiddenNotice title={MSG_APPROVAL.NO_PERMISSION} />
      </Stack>
    );
  }

  return (
    <Stack direction="vertical" gap={4}>
      <PageHeader
        title={MSG_APPROVAL.TITLE}
        subtitle={MSG_APPROVAL.DESCRIPTION}
        extra={
          <Button
            variant="secondary"
            label={MSG_APPROVAL.REFRESH}
            isLoading={inboxQuery.isFetching && !inboxQuery.isPending}
            onClick={() => void inboxQuery.refetch()}
          />
        }
      />

      {inboxQuery.isError ? (
        <Banner
          status="error"
          title={MSG_APPROVAL.LOAD_ERROR}
          description={errorDetail(inboxQuery.error)}
          collapsible={false}
          role="alert"
          endContent={
            <Button
              variant="secondary"
              size="sm"
              label={MSG_APPROVAL.RETRY}
              onClick={() => void inboxQuery.refetch()}
            />
          }
        />
      ) : (
        <VStack gap={4}>
          <TabList
            value={tab}
            onChange={(value) => setTab(value as TabKey)}
            role="tablist"
            hasDivider
            aria-label={MSG_APPROVAL.TITLE}
          >
            <Tab
              value="transfer"
              label={`${MSG_APPROVAL.TAB_TRANSFER} (${transfers.length})`}
              panelId="approval-panel-transfer"
            />
            <Tab
              value="resignation"
              label={`${MSG_APPROVAL.TAB_RESIGNATION} (${resignations.length})`}
              panelId="approval-panel-resignation"
            />
            <Tab
              value="class"
              label={`${MSG_APPROVAL.TAB_CLASS} (${classes.length})`}
              panelId="approval-panel-class"
            />
          </TabList>

          <div
            id={`approval-panel-${tab}`}
            role="tabpanel"
            tabIndex={-1}
            style={{ paddingTop: 'var(--spacing-4)' }}
          >
            {inboxQuery.isPending ? (
              <PageLoading label={MSG_APPROVAL.LOADING} />
            ) : tab === 'transfer' ? (
              <Table<TransferRow>
                data={transfers as TransferRow[]}
                columns={transferColumns}
                idKey="id"
                hasHover
                textOverflow="truncate"
                emptyState={<EmptyState description={MSG_APPROVAL.EMPTY_TRANSFER} compact />}
              />
            ) : tab === 'resignation' ? (
              <Table<ResignationRow>
                data={resignations as ResignationRow[]}
                columns={resignationColumns}
                idKey="id"
                hasHover
                textOverflow="truncate"
                emptyState={<EmptyState description={MSG_APPROVAL.EMPTY_RESIGNATION} compact />}
              />
            ) : (
              <Table<ClassRow>
                data={classes as ClassRow[]}
                columns={classColumns}
                idKey="classId"
                hasHover
                textOverflow="truncate"
                emptyState={<EmptyState description={MSG_APPROVAL.EMPTY_CLASS} compact />}
              />
            )}
          </div>

          <HStack gap={2} align="center">
            <Text type="supporting">{MSG_APPROVAL.NOTE_NOT_SCHEDULE}</Text>
          </HStack>
        </VStack>
      )}

      <ApprovalDecisionDialog
        target={target}
        onClose={() => setTarget(null)}
        onDecided={invalidate}
      />
    </Stack>
  );
}

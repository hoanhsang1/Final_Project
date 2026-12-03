import {
  Badge,
  Banner,
  Button,
  CheckboxList,
  CheckboxListItem,
  DateRangeInput,
  Dialog,
  DialogHeader,
  HStack,
  MultiSelector,
  Stack,
  Table,
  Text,
  VStack,
  pixel,
  proportional,
} from '@astryxdesign/core';
import type { DateRange, TableColumn } from '@astryxdesign/core';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import EmptyState from '../../components/EmptyState/EmptyState';
import ForbiddenNotice from '../../components/ForbiddenNotice/ForbiddenNotice';
import PageHeader from '../../components/PageHeader/PageHeader';
import PageLoading from '../../components/PageLoading/PageLoading';
import { hasAnyPermissionWithAliases, isOwnerRole } from '../../features/auth/permissions';
import { classOptionLabel, DAYS_OPTIONS } from '../../features/schedule/autoScheduleHelpers';
import { sessionDaysFromValues } from '../../features/schedule/autoScheduleHelpers';
import {
  DRAFT_STATUS_LABEL,
  MSG_DRAFT,
  createDraft,
  discardDraft,
  draftErrorMessage,
  fetchDrafts,
} from '../../features/schedule/draftScheduleApi';
import type { DraftSummary } from '../../features/schedule/draftScheduleApi';
import { formatPeriod, formatDateTime } from '../../features/sprint4/labels';
import { fetchClasses } from '../../features/sprint4/sprint4Api';
import { linkWithDepartmentId } from '../../components/AppLink/AppLink';
import { useDepartmentScope } from '../../hooks/useDepartmentScope';
import { useFormState } from '../../hooks/useFormState';
import { useNotify } from '../../hooks/useNotify';
import { useAuthStore } from '../../stores/authStore';
import DraftDetailDialog from './DraftDetailDialog';

type Row = DraftSummary & Record<string, unknown>;

type CreateValues = {
  classIds: string[];
  dateRange: DateRange | null;
  days: string[];
};

const STATUS_BADGE: Record<string, 'info' | 'success' | 'neutral' | 'warning'> = {
  DRAFT: 'info',
  CONFIRMED: 'success',
  DISCARDED: 'neutral',
  FAILED: 'warning',
};

/**
 * Màn "Nhập lịch" (`/dao-tao/lich-nhap?departmentId=…`).
 *
 * Vì sao cần: xếp lịch tự động trước đây ghi thẳng buổi học (`dryRun=false`). Với
 * nháp, cán bộ giáo vụ tạo một lần, xem theo tuần, sửa tay từng buổi, rồi mới xác
 * nhận — và bước xác nhận là transaction: hoặc ghi đủ, hoặc không ghi gì (409 kèm
 * danh sách buổi lỗi).
 */
export default function DraftSchedulePage() {
  const notify = useNotify();
  const queryClient = useQueryClient();
  // Phòng ban lấy từ phiên đăng nhập (hoặc `?departmentId=` khi mở từ liên kết).
  const { departmentId } = useDepartmentScope();
  const permissions = useAuthStore((s) => s.permissions);
  const backendRoles = useAuthStore((s) => s.backendRoles);
  const isOwner = isOwnerRole(backendRoles);
  const canView =
    isOwner ||
    hasAnyPermissionWithAliases(permissions, ['schedule.view', 'schedule.create']);
  const canWrite = isOwner || hasAnyPermissionWithAliases(permissions, ['schedule.create']);

  const [createOpen, setCreateOpen] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [detailId, setDetailId] = useState<string | null>(null);
  const [discarding, setDiscarding] = useState<DraftSummary | null>(null);
  const [dialogError, setDialogError] = useState<string | null>(null);

  const form = useFormState<CreateValues>(
    { classIds: [], dateRange: null, days: [] },
    {
      classIds: (value) => (value.length > 0 ? undefined : MSG_DRAFT.REQUIRED_CLASS),
      dateRange: (value) => (value && value.start && value.end ? undefined : MSG_DRAFT.REQUIRED_DATE),
    },
  );

  const draftsQuery = useQuery({
    queryKey: ['schedule-drafts', departmentId],
    queryFn: () => fetchDrafts(departmentId),
    enabled: canView && Boolean(departmentId),
  });

  const classesQuery = useQuery({
    queryKey: ['classes', { scope: 'draft' }],
    queryFn: () => fetchClasses(),
    enabled: canWrite && createOpen,
  });

  const createMutation = useMutation({
    mutationFn: (values: CreateValues) =>
      createDraft(departmentId, {
        classIds: values.classIds,
        dateFrom: values.dateRange?.start ?? '',
        dateTo: values.dateRange?.end ?? '',
        sessionDays: sessionDaysFromValues(values.days),
      }),
    onSuccess: () => {
      notify.success(MSG_DRAFT.CREATED);
      setCreateOpen(false);
      form.reset();
      void queryClient.invalidateQueries({ queryKey: ['schedule-drafts', departmentId] });
    },
    onError: (error) => setFormError(draftErrorMessage(error, MSG_DRAFT.CREATE_ERROR)),
  });

  const discardMutation = useMutation({
    mutationFn: (draftId: string) => discardDraft(departmentId, draftId),
    onSuccess: () => {
      notify.success(MSG_DRAFT.DISCARDED);
      setDiscarding(null);
      void queryClient.invalidateQueries({ queryKey: ['schedule-drafts', departmentId] });
    },
    onError: (error) => setDialogError(draftErrorMessage(error, MSG_DRAFT.DISCARD_ERROR)),
  });

  const columns: TableColumn<Row>[] = [
    {
      key: 'status',
      header: MSG_DRAFT.COL_STATUS,
      width: pixel(130),
      renderCell: (row) => (
        <Badge
          variant={STATUS_BADGE[row.status] ?? 'neutral'}
          label={DRAFT_STATUS_LABEL[row.status] ?? row.status}
        />
      ),
    },
    {
      key: 'classIds',
      header: MSG_DRAFT.COL_CLASSES,
      width: proportional(2, { minWidth: 200 }),
      renderCell: (row) => `${row.classIds.length} lớp`,
    },
    {
      key: 'range',
      header: MSG_DRAFT.COL_RANGE,
      width: proportional(1, { minWidth: 180 }),
      renderCell: (row) => formatPeriod(row.dateFrom, row.dateTo),
    },
    {
      key: 'itemCount',
      header: MSG_DRAFT.COL_ITEMS,
      width: pixel(90),
      renderCell: (row) => row.itemCount.toString(),
    },
    {
      key: 'unscheduledCount',
      header: MSG_DRAFT.COL_UNSCHEDULED,
      width: pixel(110),
      renderCell: (row) => (row.unscheduledCount > 0 ? `${row.unscheduledCount}` : '0'),
    },
    {
      key: 'createdAt',
      header: MSG_DRAFT.COL_CREATED,
      width: pixel(160),
      renderCell: (row) => formatDateTime(row.createdAt),
    },
    {
      key: 'actions',
      header: MSG_DRAFT.COL_ACTIONS,
      width: pixel(190),
      renderCell: (row) => (
        <HStack gap={2}>
          <Button
            variant="ghost"
            size="sm"
            label={MSG_DRAFT.VIEW}
            aria-label={`${MSG_DRAFT.ROW_ACTION} ${formatPeriod(row.dateFrom, row.dateTo)} — ${MSG_DRAFT.VIEW}`}
            onClick={() => {
              setDialogError(null);
              setDetailId(row.id);
            }}
          />
          {canWrite && row.status === 'DRAFT' ? (
            <Button
              variant="ghost"
              size="sm"
              label={MSG_DRAFT.DISCARD}
              aria-label={`${MSG_DRAFT.ROW_ACTION} ${formatPeriod(row.dateFrom, row.dateTo)} — ${MSG_DRAFT.DISCARD}`}
              onClick={() => {
                setDialogError(null);
                setDiscarding(row);
              }}
            />
          ) : null}
        </HStack>
      ),
    },
  ];

  if (!canView) {
    return (
      <Stack direction="vertical" gap={4}>
        <PageHeader title={MSG_DRAFT.TITLE} />
        <ForbiddenNotice title={MSG_DRAFT.NO_PERMISSION} />
      </Stack>
    );
  }

  const listError = draftsQuery.isError
    ? draftErrorMessage(draftsQuery.error, MSG_DRAFT.LOAD_ERROR)
    : null;

  return (
    <Stack direction="vertical" gap={4}>
      <PageHeader
        title={MSG_DRAFT.TITLE}
        subtitle={MSG_DRAFT.DESCRIPTION}
        breadcrumb={[
          { title: MSG_DRAFT.BREADCRUMB, href: linkWithDepartmentId('/dao-tao/lich', departmentId) },
          { title: MSG_DRAFT.TITLE },
        ]}
        extra={
          canWrite ? (
            <Button
              variant="primary"
              label={MSG_DRAFT.CREATE}
              isDisabled={!departmentId}
              onClick={() => {
                setFormError(null);
                setCreateOpen(true);
              }}
            />
          ) : undefined
        }
      />

      {!departmentId ? (
        <EmptyState description={MSG_DRAFT.NEED_DEPARTMENT} />
      ) : draftsQuery.isError ? (
        <Banner
          status="error"
          title={MSG_DRAFT.LOAD_ERROR}
          description={listError ?? undefined}
          collapsible={false}
          role="alert"
          endContent={
            <Button
              variant="secondary"
              size="sm"
              label={MSG_DRAFT.RETRY}
              onClick={() => void draftsQuery.refetch()}
            />
          }
        />
      ) : draftsQuery.isPending ? (
        <PageLoading label={MSG_DRAFT.LOADING} />
      ) : (
        <Table<Row>
          data={(draftsQuery.data ?? []) as Row[]}
          columns={columns}
          idKey="id"
          hasHover
          textOverflow="truncate"
          emptyState={
            <EmptyState
              description={MSG_DRAFT.EMPTY}
              action={
                canWrite && departmentId
                  ? { label: MSG_DRAFT.CREATE, onClick: () => setCreateOpen(true) }
                  : undefined
              }
              compact
            />
          }
        />
      )}

      <Text type="supporting">
        <a href={linkWithDepartmentId('/dao-tao/lich', departmentId)}>← Xem lịch đào tạo</a>
      </Text>

      <Dialog
        isOpen={createOpen}
        onOpenChange={(next) => {
          if (!next) setCreateOpen(false);
        }}
        purpose="form"
        width={640}
      >
        <DialogHeader
          title={MSG_DRAFT.CREATE_TITLE}
          onOpenChange={(next) => {
            if (!next) setCreateOpen(false);
          }}
        />
        <form
          noValidate
          onSubmit={(event) => {
            event.preventDefault();
            if (!form.validate()) return;
            setFormError(null);
            createMutation.mutate(form.values);
          }}
        >
          <VStack gap={4} style={{ marginTop: 'var(--spacing-4)' }}>
            {formError ? (
              <Banner status="error" title={formError} collapsible={false} role="alert" />
            ) : null}
            <Text type="supporting">{MSG_DRAFT.CREATE_HELP}</Text>

            {classesQuery.isPending ? (
              <PageLoading label={MSG_DRAFT.LOADING} />
            ) : classesQuery.isError ? (
              <Banner
                status="error"
                title={MSG_DRAFT.LOAD_ERROR}
                description={draftErrorMessage(classesQuery.error, MSG_DRAFT.LOAD_ERROR)}
                collapsible={false}
                role="alert"
              />
            ) : (
              <MultiSelector
                label={MSG_DRAFT.CLASS_LABEL}
                options={(classesQuery.data?.items ?? []).map((row) => ({
                  value: row.id,
                  label: classOptionLabel(row),
                }))}
                value={form.values.classIds}
                onChange={(value) => form.setValue('classIds', value)}
              />
            )}
            {form.errorOf('classIds') ? (
              <Text type="supporting">{form.errorOf('classIds')}</Text>
            ) : null}

            <DateRangeInput
              label={MSG_DRAFT.DATE_LABEL}
              value={form.values.dateRange}
              onChange={(value) => form.setValue('dateRange', value)}
            />
            {form.errorOf('dateRange') ? (
              <Text type="supporting">{form.errorOf('dateRange')}</Text>
            ) : null}

            <CheckboxList
              label={MSG_DRAFT.DAYS_LABEL}
              value={form.values.days}
              onChange={(days) => form.setValue('days', days)}
            >
              {DAYS_OPTIONS.map((day) => (
                <CheckboxListItem key={day.value} value={day.value} label={day.label} />
              ))}
            </CheckboxList>

            <HStack justify="end" gap={2}>
              <Button
                variant="secondary"
                size="lg"
                label={MSG_DRAFT.CLOSE}
                onClick={() => setCreateOpen(false)}
              />
              <Button
                type="submit"
                variant="primary"
                size="lg"
                label={MSG_DRAFT.CREATE_SUBMIT}
                isLoading={createMutation.isPending}
              />
            </HStack>
          </VStack>
        </form>
      </Dialog>

      <Dialog
        isOpen={discarding !== null}
        onOpenChange={(next) => {
          if (!next) setDiscarding(null);
        }}
        purpose="form"
        width={520}
      >
        <DialogHeader
          title={MSG_DRAFT.DISCARD_TITLE}
          onOpenChange={(next) => {
            if (!next) setDiscarding(null);
          }}
        />
        <VStack gap={4} style={{ marginTop: 'var(--spacing-4)' }}>
          {dialogError ? (
            <Banner status="error" title={dialogError} collapsible={false} role="alert" />
          ) : null}
          <Text>{MSG_DRAFT.DISCARD_BODY}</Text>
          <HStack justify="end" gap={2}>
            <Button
              variant="secondary"
              size="lg"
              label={MSG_DRAFT.CLOSE}
              onClick={() => setDiscarding(null)}
            />
            <Button
              variant="primary"
              size="lg"
              label={MSG_DRAFT.DISCARD_OK}
              isLoading={discardMutation.isPending}
              onClick={() => {
                if (discarding) discardMutation.mutate(discarding.id);
              }}
            />
          </HStack>
        </VStack>
      </Dialog>

      <DraftDetailDialog
        departmentId={departmentId}
        draftId={detailId}
        canWrite={canWrite}
        onClose={() => setDetailId(null)}
        onChanged={() =>
          void queryClient.invalidateQueries({ queryKey: ['schedule-drafts', departmentId] })
        }
      />
    </Stack>
  );
}

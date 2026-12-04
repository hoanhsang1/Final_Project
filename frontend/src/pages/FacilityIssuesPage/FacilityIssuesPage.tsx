import {
  Badge,
  Banner,
  Button,
  Dialog,
  DialogHeader,
  HStack,
  pixel,
  proportional,
  Selector,
  Stack,
  Table,
  Text,
  TextInput,
  VStack,
} from '@astryxdesign/core';
import type { TableColumn } from '@astryxdesign/core';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { FormEvent } from 'react';
import { useState } from 'react';
import { AppLink, linkWithDepartmentId } from '../../components/AppLink/AppLink';
import EmptyState from '../../components/EmptyState/EmptyState';
import ForbiddenNotice from '../../components/ForbiddenNotice/ForbiddenNotice';
import PageHeader from '../../components/PageHeader/PageHeader';
import PageLoading from '../../components/PageLoading/PageLoading';
import {
  canAccessFacilityArea,
  hasAnyPermissionWithAliases,
  isOwnerRole,
} from '../../features/auth/permissions';
import {
  facilityErrorMessage,
  fetchEquipment,
  fetchFacilityIssues,
  reportFacilityIssue,
  resolveFacilityIssue,
} from '../../features/facility/facilityApi';
import {
  ISSUE_STATUS_LABEL,
  MSG_FACILITY_ISSUES,
} from '../../features/facility/facilityMessages';
import { ISSUE_STATUSES } from '../../features/facility/types';
import type { FacilityIssue } from '../../features/facility/types';
import { formatDateTime } from '../../features/sprint4/labels';
import DepartmentChooser from '../../components/DepartmentChooser/DepartmentChooser';
import { useDepartmentScope } from '../../hooks/useDepartmentScope';
import { useFormState } from '../../hooks/useFormState';
import { useNotify } from '../../hooks/useNotify';
import { useAuthStore } from '../../stores/authStore';

type IssueRow = FacilityIssue & Record<string, unknown>;

type ReportFormValues = {
  equipmentId: string;
  description: string;
};

const EMPTY_REPORT_FORM: ReportFormValues = {
  equipmentId: '',
  description: '',
};

/** Màn sự cố (`/co-so-vat-chat/su-co`) — lọc status, báo cáo, xử lý. */
export default function FacilityIssuesPage() {
  const notify = useNotify();
  const queryClient = useQueryClient();
  // Phòng ban lấy từ phiên đăng nhập (hoặc `?departmentId=` khi mở từ liên kết).
  const { departmentId, setDepartmentId } = useDepartmentScope();

  const permissions = useAuthStore((s) => s.permissions);
  const backendRoles = useAuthStore((s) => s.backendRoles);
  const isOwner = isOwnerRole(backendRoles);
  // KHÔNG có `facility.issue.view` — dùng chung gate khu vực CSVC (đã gồm
  // OWNER/FACILITY_VIEW/MANAGE và alias report/resolve). FACILITY_READ chỉ cho đọc;
  // canReport/canResolve vẫn giữ gate riêng.
  const canView = canAccessFacilityArea({ backendRoles, permissions });
  const canReport = isOwner || hasAnyPermissionWithAliases(permissions, ['facility.issue.report']);
  const canResolve =
    isOwner || hasAnyPermissionWithAliases(permissions, ['facility.issue.resolve']);

  const [statusInput, setStatusInput] = useState('');
  const [status, setStatus] = useState('');
  const [reportOpen, setReportOpen] = useState(false);
  const [reportError, setReportError] = useState<string | null>(null);

  const reportForm = useFormState<ReportFormValues>(EMPTY_REPORT_FORM, {
    equipmentId: (value) =>
      value.trim() ? undefined : MSG_FACILITY_ISSUES.REQUIRED_EQUIPMENT,
    description: (value) => (value.trim() ? undefined : MSG_FACILITY_ISSUES.REQUIRED_DESCRIPTION),
  });

  /**
   * Chỉ tải danh sách thiết bị khi mở hộp báo sự cố: người chỉ có quyền
   * `facility.issue.report` có thể bị 403 ở `/equipment` — hiện thông báo rõ
   * thay vì bắt họ gõ mã thiết bị.
   */
  const equipmentQuery = useQuery({
    queryKey: ['facility-equipment', departmentId],
    queryFn: () => fetchEquipment(departmentId),
    enabled: canReport && Boolean(departmentId) && reportOpen,
  });

  const equipmentOptions = (equipmentQuery.data ?? []).map((item) => ({
    value: item.id,
    label: [item.assetCode, item.name].filter(Boolean).join(' — '),
  }));

  const issuesQuery = useQuery({
    queryKey: ['facility-issues', departmentId, status],
    queryFn: () => fetchFacilityIssues({ departmentId, status: status || undefined }),
    enabled: canView && Boolean(departmentId),
  });

  const invalidateIssues = () => queryClient.invalidateQueries({ queryKey: ['facility-issues'] });

  const reportMut = useMutation({
    mutationFn: (payload: {
      equipmentId: string;
      description: string;
      photoUrl: string | null;
    }) => reportFacilityIssue(departmentId, payload),
    onSuccess: () => {
      notify.success(MSG_FACILITY_ISSUES.REPORTED);
      closeReport();
      invalidateIssues();
    },
    onError: (error) => {
      const message = facilityErrorMessage(error);
      setReportError(message);
      notify.error(message);
    },
  });

  const resolveMut = useMutation({
    mutationFn: (issueId: string) => resolveFacilityIssue(departmentId, issueId),
    onSuccess: () => {
      notify.success(MSG_FACILITY_ISSUES.RESOLVED);
      invalidateIssues();
    },
    onError: (error) => notify.error(facilityErrorMessage(error)),
  });

  function closeReport() {
    setReportOpen(false);
    setReportError(null);
    reportForm.reset(EMPTY_REPORT_FORM);
  }

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!reportForm.validate()) return;
    reportMut.mutate({
      equipmentId: reportForm.values.equipmentId.trim(),
      description: reportForm.values.description.trim(),
      photoUrl: null,
    });
  };

  const columns: TableColumn<IssueRow>[] = [
    {
      key: 'equipmentName',
      header: MSG_FACILITY_ISSUES.EQUIPMENT,
      width: proportional(1, { minWidth: 160 }),
      renderCell: (row) => row.equipmentName || 'Thiết bị chưa đặt tên',
    },
    {
      key: 'description',
      header: MSG_FACILITY_ISSUES.DESCRIPTION,
      width: proportional(2, { minWidth: 220 }),
      renderCell: (row) => row.description,
    },
    {
      key: 'status',
      header: MSG_FACILITY_ISSUES.STATUS,
      width: pixel(150),
      renderCell: (row) => (
        <Badge variant="neutral" label={ISSUE_STATUS_LABEL[row.status] ?? row.status ?? '—'} />
      ),
    },
    {
      key: 'createdAt',
      header: 'Ngày báo',
      width: pixel(190),
      renderCell: (row) => formatDateTime(row.createdAt),
    },
    {
      key: 'resolvedAt',
      header: 'Ngày xử lý',
      width: pixel(190),
      renderCell: (row) => formatDateTime(row.resolvedAt),
    },
  ];

  if (canResolve) {
    columns.push({
      key: 'actions',
      header: MSG_FACILITY_ISSUES.ACTIONS,
      width: pixel(190),
      renderCell: (row) => (
        <HStack gap={2}>
          <Button
            variant="ghost"
            size="sm"
            label={MSG_FACILITY_ISSUES.RESOLVE}
            aria-label={MSG_FACILITY_ISSUES.RESOLVE}
            isDisabled={row.status === 'resolved' || resolveMut.isPending}
            onClick={() => resolveMut.mutate(row.id)}
          />
        </HStack>
      ),
    });
  }

  return (
    <Stack direction="vertical" gap={4}>
      <PageHeader
        title={MSG_FACILITY_ISSUES.TITLE}
        subtitle={MSG_FACILITY_ISSUES.SUBTITLE}
        extra={
          <AppLink to={linkWithDepartmentId('/co-so-vat-chat', departmentId)}>
            {MSG_FACILITY_ISSUES.BACK_TO_FACILITY}
          </AppLink>
        }
      >
        {canView ? (
          <HStack gap={3} wrap="wrap" align="end">
            <Selector
              label={MSG_FACILITY_ISSUES.STATUS}
              hasClear
              placeholder="Tất cả trạng thái"
              options={ISSUE_STATUSES.map((value) => ({
                value,
                label: ISSUE_STATUS_LABEL[value] ?? value,
              }))}
              value={statusInput || null}
              onChange={(value) => setStatusInput(value ?? '')}
            />
            <Button
              variant="secondary"
              size="lg"
              label={MSG_FACILITY_ISSUES.SEARCH}
              onClick={() => setStatus(statusInput.trim())}
            />
            {canReport ? (
              <Button
                variant="primary"
                size="lg"
                label={MSG_FACILITY_ISSUES.ADD}
                onClick={() => {
                  setReportError(null);
                  reportForm.reset(EMPTY_REPORT_FORM);
                  setReportOpen(true);
                }}
              />
            ) : null}
          </HStack>
        ) : null}
      </PageHeader>

      {!canView ? (
        <ForbiddenNotice />
      ) : !departmentId ? (
        isOwner ? (
          <DepartmentChooser departmentId={departmentId} onSelect={setDepartmentId} />
        ) : (
          <Banner
            status="warning"
            title={MSG_FACILITY_ISSUES.DEPARTMENT_HINT}
            description={MSG_FACILITY_ISSUES.DEPARTMENT_MISSING}
            collapsible={false}
            role="status"
          />
        )
      ) : issuesQuery.isError ? (
        <Banner
          status="error"
          title={MSG_FACILITY_ISSUES.LOAD_ERROR}
          description={facilityErrorMessage(issuesQuery.error)}
          collapsible={false}
          role="alert"
          endContent={
            <Button
              variant="secondary"
              size="sm"
              label={MSG_FACILITY_ISSUES.RETRY}
              onClick={() => issuesQuery.refetch()}
            />
          }
        />
      ) : issuesQuery.isLoading ? (
        <PageLoading />
      ) : (
        <Table<IssueRow>
          data={(issuesQuery.data ?? []) as IssueRow[]}
          columns={columns}
          idKey="id"
          hasHover
          textOverflow="truncate"
          emptyState={
            <EmptyState
              description={MSG_FACILITY_ISSUES.EMPTY}
              action={
                canReport ? { label: MSG_FACILITY_ISSUES.ADD, onClick: () => setReportOpen(true) } : undefined
              }
              compact
            />
          }
        />
      )}

      <Dialog
        isOpen={reportOpen}
        onOpenChange={(open) => {
          if (!open) closeReport();
        }}
        purpose="form"
        width={640}
      >
        <DialogHeader
          title={MSG_FACILITY_ISSUES.ADD}
          onOpenChange={(open) => {
            if (!open) closeReport();
          }}
        />
        {reportOpen ? (
          <form noValidate onSubmit={handleSubmit} style={{ marginTop: 'var(--spacing-4)' }}>
            <VStack gap={4}>
              {reportError ? (
                <Banner status="error" title={reportError} collapsible={false} role="alert" />
              ) : null}
              {equipmentQuery.isError ? (
                <Banner
                  status="error"
                  title={MSG_FACILITY_ISSUES.LOAD_EQUIPMENT_ERROR}
                  description={facilityErrorMessage(equipmentQuery.error)}
                  collapsible={false}
                  role="alert"
                  endContent={
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      label={MSG_FACILITY_ISSUES.RETRY}
                      onClick={() => equipmentQuery.refetch()}
                    />
                  }
                />
              ) : equipmentQuery.isLoading ? (
                <Text type="supporting">{MSG_FACILITY_ISSUES.LOADING_EQUIPMENT}</Text>
              ) : equipmentOptions.length === 0 ? (
                <Banner
                  status="warning"
                  title={MSG_FACILITY_ISSUES.NO_EQUIPMENT}
                  collapsible={false}
                  role="status"
                />
              ) : (
                <Selector
                  label={MSG_FACILITY_ISSUES.EQUIPMENT}
                  options={equipmentOptions}
                  placeholder="Chọn thiết bị đang gặp sự cố"
                  hasClear
                  value={reportForm.values.equipmentId || null}
                  onChange={(value) => reportForm.setValue('equipmentId', value ?? '')}
                  isDisabled={reportMut.isPending}
                  status={
                    reportForm.errorOf('equipmentId')
                      ? { type: 'error', message: reportForm.errorOf('equipmentId') }
                      : undefined
                  }
                />
              )}
              <TextInput
                label={MSG_FACILITY_ISSUES.DESCRIPTION}
                description={MSG_FACILITY_ISSUES.DESCRIPTION_HINT}
                value={reportForm.values.description}
                onChange={(value) => reportForm.setValue('description', value)}
                isDisabled={reportMut.isPending}
                status={
                  reportForm.errorOf('description')
                    ? { type: 'error', message: reportForm.errorOf('description') }
                    : undefined
                }
              />
              <HStack justify="end" gap={2}>
                <Button
                  type="button"
                  variant="secondary"
                  size="lg"
                  label={MSG_FACILITY_ISSUES.CANCEL}
                  onClick={closeReport}
                />
                <Button
                  type="submit"
                  variant="primary"
                  size="lg"
                  label={MSG_FACILITY_ISSUES.SUBMIT}
                  isLoading={reportMut.isPending}
                />
              </HStack>
            </VStack>
          </form>
        ) : null}
      </Dialog>
    </Stack>
  );
}

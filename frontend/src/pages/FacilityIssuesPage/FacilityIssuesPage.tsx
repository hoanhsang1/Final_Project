import {
  Badge,
  Banner,
  Button,
  Dialog,
  DialogHeader,
  FileInput,
  HStack,
  IconButton,
  SegmentedControl,
  SegmentedControlItem,
  Selector,
  Stack,
  Table,
  Text,
  TextInput,
  VStack,
  pixel,
  proportional,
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
  assignFacilityIssue,
  facilityErrorMessage,
  fetchEquipment,
  fetchFacilityIssues,
  fetchIssueAssignees,
  reportFacilityIssue,
  resolveFacilityIssue,
  uploadIssuePhoto,
} from '../../features/facility/facilityApi';
import { ISSUE_STATUS_LABEL, MSG_FACILITY_ISSUES } from '../../features/facility/facilityMessages';
import { ISSUE_STATUSES } from '../../features/facility/types';
import type { FacilityIssue, IssueReportPayload } from '../../features/facility/types';
import { formatDateTime } from '../../features/platform/format';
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

const PHOTO_ACCEPT = 'image/jpeg,image/png,image/webp';
/** 5 MB — cùng ngưỡng với BE (`PhotoStorage`). */
const PHOTO_MAX_BYTES = 5 * 1024 * 1024;

/** Icon cho 2 nút trong ô "Thao tác" (ô hẹp — nhãn đầy đủ nằm ở `label`/`aria-label`). */
function AssignIcon() {
  return (
    <svg
      viewBox="0 0 16 16"
      width="1em"
      height="1em"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <circle cx="6" cy="5" r="2.5" />
      <path d="M1.5 13.5c0-2.2 2-3.5 4.5-3.5s4.5 1.3 4.5 3.5" />
      <path d="M12.5 5.5v4M10.5 7.5h4" />
    </svg>
  );
}

function ResolveIcon() {
  return (
    <svg
      viewBox="0 0 16 16"
      width="1em"
      height="1em"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <path d="M3 8.5l3 3 7-7" />
    </svg>
  );
}

/** Màn sự cố (`/co-so-vat-chat/su-co`) — lọc, báo cáo, phân công, xử lý. */
export default function FacilityIssuesPage() {
  const notify = useNotify();
  const queryClient = useQueryClient();
  // Phòng ban lấy từ phiên đăng nhập (hoặc `?departmentId=` khi mở từ liên kết).
  const { departmentId, setDepartmentId } = useDepartmentScope();

  const permissions = useAuthStore((s) => s.permissions);
  const backendRoles = useAuthStore((s) => s.backendRoles);
  const userId = useAuthStore((s) => s.userId);
  const isOwner = isOwnerRole(backendRoles);
  // KHÔNG có `facility.issue.view` — dùng chung gate khu vực CSVC (đã gồm
  // OWNER/FACILITY_VIEW/MANAGE và alias report/resolve). FACILITY_READ chỉ cho đọc;
  // canReport/canResolve vẫn giữ gate riêng.
  const canView = canAccessFacilityArea({ backendRoles, permissions });
  const canReport = isOwner || hasAnyPermissionWithAliases(permissions, ['facility.issue.report']);
  const canResolve =
    isOwner || hasAnyPermissionWithAliases(permissions, ['facility.issue.resolve']);
  // Người quản lý CSVC xử lý được cả việc đã phân công cho người khác (tránh tắc).
  const canManageFacility =
    isOwner || hasAnyPermissionWithAliases(permissions, ['facility.manage', 'FACILITY_MANAGE']);

  const [statusInput, setStatusInput] = useState('');
  const [status, setStatus] = useState('');
  const [scope, setScope] = useState<'all' | 'mine'>('all');
  const [reportOpen, setReportOpen] = useState(false);
  const [reportError, setReportError] = useState<string | null>(null);
  const [photo, setPhoto] = useState<File | null>(null);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [assignTarget, setAssignTarget] = useState<FacilityIssue | null>(null);
  const [assigneeId, setAssigneeId] = useState('');
  const [assignError, setAssignError] = useState<string | null>(null);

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
    queryKey: ['facility-issues', departmentId, status, scope],
    queryFn: () =>
      fetchFacilityIssues({
        departmentId,
        status: status || undefined,
        assignee: scope === 'mine' ? 'me' : undefined,
      }),
    enabled: canView && Boolean(departmentId),
  });

  const assigneesQuery = useQuery({
    queryKey: ['facility-issue-assignees', departmentId],
    queryFn: () => fetchIssueAssignees(departmentId),
    enabled: canResolve && Boolean(departmentId) && assignTarget !== null,
  });

  const assigneeOptions = (assigneesQuery.data ?? []).map((person) => ({
    value: person.userId,
    label: person.fullName || MSG_FACILITY_ISSUES.UNKNOWN_PERSON,
  }));

  const invalidateIssues = () => queryClient.invalidateQueries({ queryKey: ['facility-issues'] });

  const reportMut = useMutation({
    mutationFn: async ({ payload, file }: { payload: IssueReportPayload; file: File | null }) => {
      const created = await reportFacilityIssue(departmentId, payload);
      if (!file) return created;
      try {
        return await uploadIssuePhoto(departmentId, created.id, file);
      } catch {
        // Sự cố đã lưu; chỉ ảnh hỏng — báo riêng, không làm hỏng cả thao tác.
        return created;
      }
    },
    onSuccess: (created, variables) => {
      notify.success(MSG_FACILITY_ISSUES.REPORTED);
      if (variables.file && !created.photoUrl) {
        notify.error(MSG_FACILITY_ISSUES.PHOTO_UPLOAD_FAILED);
      }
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

  const assignMut = useMutation({
    mutationFn: ({ issueId, personId }: { issueId: string; personId: string }) =>
      assignFacilityIssue(departmentId, issueId, personId),
    onSuccess: () => {
      notify.success(MSG_FACILITY_ISSUES.ASSIGN_SAVED);
      closeAssign();
      invalidateIssues();
    },
    onError: (error) => {
      const message = facilityErrorMessage(error);
      setAssignError(message);
      notify.error(message);
    },
  });

  function closeReport() {
    setReportOpen(false);
    setReportError(null);
    setPhoto(null);
    setPhotoError(null);
    reportForm.reset(EMPTY_REPORT_FORM);
  }

  function closeAssign() {
    setAssignTarget(null);
    setAssigneeId('');
    setAssignError(null);
  }

  const handlePhotoChange = (file: File | File[] | null) => {
    if (Array.isArray(file)) {
      setPhoto(file[0] ?? null);
      return;
    }
    if (file && file.size > PHOTO_MAX_BYTES) {
      setPhoto(null);
      setPhotoError(MSG_FACILITY_ISSUES.PHOTO_TOO_LARGE);
      return;
    }
    setPhotoError(null);
    setPhoto(file);
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!reportForm.validate()) return;
    reportMut.mutate({
      payload: {
        equipmentId: reportForm.values.equipmentId.trim(),
        description: reportForm.values.description.trim(),
        photoUrl: null,
      },
      file: photo,
    });
  };

  const openAssign = (issue: FacilityIssue) => {
    setAssignTarget(issue);
    setAssigneeId(issue.assignedTo ?? '');
    setAssignError(null);
  };

  const columns: TableColumn<IssueRow>[] = [
    {
      // Tổng bề rộng cột = 712 px để bảng vừa khung ở khổ 1024 (712 px)
      // và 768 (736 px), không phải cuộn ngang — giống bảng "Sự cố của tôi".
      key: 'equipmentName',
      header: MSG_FACILITY_ISSUES.EQUIPMENT,
      width: pixel(74),
      renderCell: (row) => row.equipmentName || 'Thiết bị chưa đặt tên',
    },
    {
      key: 'description',
      header: MSG_FACILITY_ISSUES.DESCRIPTION,
      // `proportional` (sàn 100 px): cột này nhận hết bề rộng dư khi khung rộng,
      // các cột khác giữ nguyên bề rộng đã đặt. Tổng sàn vẫn = 712 px nên bảng
      // vừa khung ở 1024 (712) và 768 (736), không phải cuộn ngang.
      width: proportional(1, { minWidth: 100 }),
      renderCell: (row) => row.description,
    },
    {
      key: 'status',
      header: MSG_FACILITY_ISSUES.STATUS,
      width: pixel(96),
      renderCell: (row) => (
        <Badge variant="neutral" label={ISSUE_STATUS_LABEL[row.status] ?? row.status ?? '—'} />
      ),
    },
    {
      key: 'reportedBy',
      header: MSG_FACILITY_ISSUES.REPORTED_BY,
      width: pixel(86),
      renderCell: (row) => row.reportedByName || MSG_FACILITY_ISSUES.UNKNOWN_PERSON,
    },
    {
      key: 'assignedTo',
      header: MSG_FACILITY_ISSUES.ASSIGNED_TO,
      width: pixel(96),
      renderCell: (row) => {
        if (row.status === 'resolved') {
          return row.resolvedByName || MSG_FACILITY_ISSUES.UNKNOWN_PERSON;
        }
        return row.assignedByName || MSG_FACILITY_ISSUES.UNASSIGNED;
      },
    },
    {
      // Gộp 2 cột ngày vào 1 cột để bảng vừa khung 1128 ở khổ 1440 (không phải cuộn ngang).
      key: 'time',
      header: MSG_FACILITY_ISSUES.TIME,
      width: pixel(128),
      renderCell: (row) => (
        <VStack gap={0}>
          <Text type="supporting">
            {`${MSG_FACILITY_ISSUES.TIME_REPORTED}: ${formatDateTime(row.createdAt)}`}
          </Text>
          <Text type="supporting">
            {`${MSG_FACILITY_ISSUES.TIME_RESOLVED}: ${formatDateTime(row.resolvedAt)}`}
          </Text>
        </VStack>
      ),
    },
    {
      key: 'photo',
      header: MSG_FACILITY_ISSUES.PHOTO,
      width: pixel(46),
      renderCell: (row) =>
        row.photoUrl ? (
          <a href={row.photoUrl} target="_blank" rel="noopener noreferrer">
            {MSG_FACILITY_ISSUES.PHOTO_VIEW}
          </a>
        ) : (
          '—'
        ),
    },
  ];

  if (canResolve) {
    columns.push({
      key: 'actions',
      header: MSG_FACILITY_ISSUES.ACTIONS,
      // 86: đủ chỗ cho 2 nút icon (Phân công + Đánh dấu đã xử lý). Nhãn đầy đủ
      // vẫn là tên truy cập của nút, nên trình đọc màn hình và test không đổi.
      width: pixel(86),
      renderCell: (row) => {
        const resolved = row.status === 'resolved';
        const assignedToOther =
          !resolved && !canManageFacility && Boolean(row.assignedTo) && row.assignedTo !== userId;
        return (
          <HStack gap={1}>
            <IconButton
              variant="ghost"
              size="sm"
              icon={<AssignIcon />}
              label={`${MSG_FACILITY_ISSUES.ASSIGN}: ${row.equipmentName ?? ''}`}
              // `tooltip` là prop sẵn có của Button/IconButton (Astryx tự gắn
              // trigger vào chính nút) — hiện khi rê chuột hoặc focus.
              tooltip={MSG_FACILITY_ISSUES.ASSIGN}
              isDisabled={resolved || assignMut.isPending}
              onClick={() => openAssign(row)}
            />
            <IconButton
              variant="ghost"
              size="sm"
              icon={<ResolveIcon />}
              label={MSG_FACILITY_ISSUES.RESOLVE}
              tooltip={MSG_FACILITY_ISSUES.RESOLVE}
              isDisabled={resolved || assignedToOther || resolveMut.isPending}
              onClick={() => resolveMut.mutate(row.id)}
            />
          </HStack>
        );
      },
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
                  setPhoto(null);
                  setPhotoError(null);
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
      ) : (
        <>
          <SegmentedControl
            value={scope}
            onChange={(value) => setScope(value === 'mine' ? 'mine' : 'all')}
            label={MSG_FACILITY_ISSUES.STATUS}
          >
            <SegmentedControlItem value="all" label={MSG_FACILITY_ISSUES.ALL_WORK} />
            <SegmentedControlItem value="mine" label={MSG_FACILITY_ISSUES.MY_WORK} />
          </SegmentedControl>
          {issuesQuery.isError ? (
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
              density="compact"
              // `wrap`: mô tả sự cố dài xuống dòng thay vì bị cắt "…". Bề rộng cột
              // đặt bằng pixel nên bảng vẫn vừa khung 1128 ở khổ 1440.
              textOverflow="wrap"
              emptyState={
                <EmptyState
                  description={MSG_FACILITY_ISSUES.EMPTY}
                  action={
                    canReport
                      ? { label: MSG_FACILITY_ISSUES.ADD, onClick: () => setReportOpen(true) }
                      : undefined
                  }
                  compact
                />
              }
            />
          )}
        </>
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
              <FileInput
                label={MSG_FACILITY_ISSUES.PHOTO_PICK}
                description={MSG_FACILITY_ISSUES.PHOTO_HINT}
                accept={PHOTO_ACCEPT}
                maxSize={PHOTO_MAX_BYTES}
                maxFiles={1}
                value={photo}
                onChange={handlePhotoChange}
                isDisabled={reportMut.isPending}
                status={photoError ? { type: 'error', message: photoError } : undefined}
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

      <Dialog
        isOpen={assignTarget !== null}
        onOpenChange={(open) => {
          if (!open) closeAssign();
        }}
        purpose="form"
        width={560}
      >
        <DialogHeader
          title={MSG_FACILITY_ISSUES.ASSIGN_TITLE}
          onOpenChange={(open) => {
            if (!open) closeAssign();
          }}
        />
        {assignTarget ? (
          <VStack gap={4} style={{ marginTop: 'var(--spacing-4)' }}>
            {assignError ? (
              <Banner status="error" title={assignError} collapsible={false} role="alert" />
            ) : null}
            <Text type="supporting">{MSG_FACILITY_ISSUES.ASSIGN_HINT}</Text>
            {assigneesQuery.isError ? (
              <Banner
                status="error"
                title={MSG_FACILITY_ISSUES.ASSIGN_LOAD_ERROR}
                description={facilityErrorMessage(assigneesQuery.error)}
                collapsible={false}
                role="alert"
                endContent={
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    label={MSG_FACILITY_ISSUES.RETRY}
                    onClick={() => assigneesQuery.refetch()}
                  />
                }
              />
            ) : assigneesQuery.isLoading ? (
              <PageLoading />
            ) : assigneeOptions.length === 0 ? (
              <Banner
                status="warning"
                title={MSG_FACILITY_ISSUES.ASSIGN_NO_PEOPLE}
                collapsible={false}
                role="status"
              />
            ) : (
              <Selector
                label={MSG_FACILITY_ISSUES.ASSIGNED_TO}
                options={assigneeOptions}
                value={assigneeId || undefined}
                onChange={(value) => setAssigneeId(value ?? '')}
                isDisabled={assignMut.isPending}
              />
            )}
            <HStack justify="end" gap={2}>
              <Button
                type="button"
                variant="secondary"
                size="lg"
                label={MSG_FACILITY_ISSUES.CANCEL}
                onClick={closeAssign}
              />
              <Button
                type="button"
                variant="primary"
                size="lg"
                label={MSG_FACILITY_ISSUES.ASSIGN}
                isDisabled={!assigneeId || assignMut.isPending}
                isLoading={assignMut.isPending}
                onClick={() => {
                  if (assignTarget && assigneeId) {
                    assignMut.mutate({ issueId: assignTarget.id, personId: assigneeId });
                  }
                }}
              />
            </HStack>
          </VStack>
        ) : null}
      </Dialog>
    </Stack>
  );
}

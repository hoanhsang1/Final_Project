import {
  Badge,
  Banner,
  Button,
  FileInput,
  HStack,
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
import { AppLink } from '../../components/AppLink/AppLink';
import DetailSection from '../../components/DetailSection/DetailSection';
import EmptyState from '../../components/EmptyState/EmptyState';
import ForbiddenNotice from '../../components/ForbiddenNotice/ForbiddenNotice';
import PageHeader from '../../components/PageHeader/PageHeader';
import PageLoading from '../../components/PageLoading/PageLoading';
import { canViewStudentSelf } from '../../features/auth/permissions';
import {
  facilityErrorMessage,
  fetchMyEquipment,
  fetchMyIssues,
  fetchMyRooms,
  reportMyIssue,
  uploadMyIssuePhoto,
} from '../../features/facility/facilityApi';
import {
  ISSUE_STATUS_LABEL,
  MSG_MY_FACILITY,
} from '../../features/facility/facilityMessages';
import type { FacilityIssue, IssueReportPayload } from '../../features/facility/types';
import { formatDateTime } from '../../features/platform/format';
import { useFormState } from '../../hooks/useFormState';
import { useNotify } from '../../hooks/useNotify';
import { useAuthStore } from '../../stores/authStore';

type IssueRow = FacilityIssue & Record<string, unknown>;

type ReportFormValues = {
  roomId: string;
  equipmentId: string;
  description: string;
};

const EMPTY_REPORT_FORM: ReportFormValues = {
  roomId: '',
  equipmentId: '',
  description: '',
};

const PHOTO_ACCEPT = 'image/jpeg,image/png,image/webp';
const PHOTO_MAX_BYTES = 5 * 1024 * 1024;

/**
 * Học sinh báo sự cố thiết bị (`/dao-tao/bao-su-co`).
 *
 * Chỉ thấy phòng/thiết bị trong phòng học của lớp mình (`/api/my/facility-issues`).
 * 5 state: forbidden / loading / error / empty / success.
 */
export default function MyFacilityIssuesPage() {
  const notify = useNotify();
  const queryClient = useQueryClient();
  const backendRoles = useAuthStore((s) => s.backendRoles);
  const permissions = useAuthStore((s) => s.permissions);
  const canView = canViewStudentSelf({ backendRoles, permissions });

  const [photo, setPhoto] = useState<File | null>(null);
  const [photoError, setPhotoError] = useState<string | null>(null);

  const reportForm = useFormState<ReportFormValues>(EMPTY_REPORT_FORM, {
    roomId: (value) => (value.trim() ? undefined : MSG_MY_FACILITY.REQUIRED_ROOM),
    equipmentId: (value) => (value.trim() ? undefined : MSG_MY_FACILITY.REQUIRED_EQUIPMENT),
    description: (value) => (value.trim() ? undefined : MSG_MY_FACILITY.REQUIRED_DESCRIPTION),
  });

  const roomsQuery = useQuery({
    queryKey: ['my-facility-rooms'],
    queryFn: fetchMyRooms,
    enabled: canView,
  });

  const roomId = reportForm.values.roomId;
  const equipmentQuery = useQuery({
    queryKey: ['my-facility-equipment', roomId],
    queryFn: () => fetchMyEquipment(roomId),
    enabled: canView && Boolean(roomId),
  });

  const issuesQuery = useQuery({
    queryKey: ['my-facility-issues'],
    queryFn: fetchMyIssues,
    enabled: canView,
  });

  const roomOptions = (roomsQuery.data ?? []).map((room) => ({
    value: room.id,
    label: [room.code, room.name].filter(Boolean).join(' — '),
  }));

  const equipmentOptions = (equipmentQuery.data ?? []).map((item) => ({
    value: item.id,
    label: [item.assetCode, item.name].filter(Boolean).join(' — '),
  }));

  const reportMut = useMutation({
    mutationFn: async ({ payload, file }: { payload: IssueReportPayload; file: File | null }) => {
      const created = await reportMyIssue(payload);
      if (!file) return created;
      try {
        return await uploadMyIssuePhoto(created.id, file);
      } catch {
        return created;
      }
    },
    onSuccess: (created, variables) => {
      notify.success(MSG_MY_FACILITY.SENT);
      if (variables.file && !created.photoUrl) {
        notify.error(MSG_MY_FACILITY.PHOTO_UPLOAD_FAILED);
      }
      setPhoto(null);
      setPhotoError(null);
      reportForm.reset(EMPTY_REPORT_FORM);
      queryClient.invalidateQueries({ queryKey: ['my-facility-issues'] });
      queryClient.invalidateQueries({ queryKey: ['my-facility-equipment'] });
    },
    onError: (error) => notify.error(facilityErrorMessage(error)),
  });

  const handlePhotoChange = (file: File | File[] | null) => {
    if (Array.isArray(file)) {
      setPhoto(file[0] ?? null);
      return;
    }
    if (file && file.size > PHOTO_MAX_BYTES) {
      setPhoto(null);
      setPhotoError(MSG_MY_FACILITY.PHOTO_TOO_LARGE);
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
        equipmentId: reportForm.values.equipmentId,
        description: reportForm.values.description.trim(),
        photoUrl: null,
      },
      file: photo,
    });
  };

  const columns: TableColumn<IssueRow>[] = [
    {
      key: 'equipmentName',
      header: MSG_MY_FACILITY.EQUIPMENT,
      // Tổng bề rộng cột ~655 px để bảng vừa khung cả ở khổ 768 (736 px)
      // và 1024 (712 px), không phải cuộn ngang.
      width: pixel(96),
      renderCell: (row) => row.equipmentName || '—',
    },
    {
      key: 'description',
      header: MSG_MY_FACILITY.DESCRIPTION,
      // `proportional` (sàn 150 px): cột này nhận hết bề rộng dư khi khung rộng,
      // các cột khác giữ nguyên bề rộng đã đặt.
      width: proportional(1, { minWidth: 150 }),
      renderCell: (row) => row.description,
    },
    {
      key: 'status',
      header: MSG_MY_FACILITY.STATUS,
      width: pixel(110),
      renderCell: (row) => (
        <Badge variant="neutral" label={ISSUE_STATUS_LABEL[row.status] ?? row.status ?? '—'} />
      ),
    },
    {
      // Gộp 2 cột ngày vào 1 cột để bảng vừa khung, giống bảng Sự cố thiết bị.
      key: 'time',
      header: MSG_MY_FACILITY.TIME,
      width: pixel(140),
      renderCell: (row) => (
        <VStack gap={0}>
          <Text type="supporting">
            {`${MSG_MY_FACILITY.TIME_REPORTED}: ${formatDateTime(row.createdAt)}`}
          </Text>
          <Text type="supporting">
            {`${MSG_MY_FACILITY.TIME_RESOLVED}: ${formatDateTime(row.resolvedAt)}`}
          </Text>
        </VStack>
      ),
    },
    {
      key: 'resolvedBy',
      header: MSG_MY_FACILITY.RESOLVED_BY,
      width: pixel(105),
      renderCell: (row) => row.resolvedByName || MSG_MY_FACILITY.NOT_RESOLVED_YET,
    },
    {
      key: 'photo',
      header: MSG_MY_FACILITY.PHOTO_COL,
      width: pixel(54),
      renderCell: (row) =>
        row.photoUrl ? (
          <a href={row.photoUrl} target="_blank" rel="noopener noreferrer">
            {MSG_MY_FACILITY.PHOTO_VIEW}
          </a>
        ) : (
          '—'
        ),
    },
  ];

  if (!canView) return <ForbiddenNotice />;

  return (
    <Stack direction="vertical" gap={4}>
      <PageHeader title={MSG_MY_FACILITY.TITLE} subtitle={MSG_MY_FACILITY.SUBTITLE}>
        <AppLink to="/trang-chu">{MSG_MY_FACILITY.BACK_TO_HOME}</AppLink>
      </PageHeader>

      {roomsQuery.isError ? (
        <Banner
          status="error"
          title={MSG_MY_FACILITY.LOAD_ROOM_ERROR}
          description={facilityErrorMessage(roomsQuery.error)}
          collapsible={false}
          role="alert"
          endContent={
            <Button
              variant="secondary"
              size="sm"
              label={MSG_MY_FACILITY.RETRY}
              onClick={() => roomsQuery.refetch()}
            />
          }
        />
      ) : roomsQuery.isLoading ? (
        <PageLoading />
      ) : (roomsQuery.data?.length ?? 0) === 0 ? (
        <Banner
          status="warning"
          title={MSG_MY_FACILITY.NO_ROOM}
          collapsible={false}
          role="status"
        />
      ) : (
        <DetailSection title={MSG_MY_FACILITY.TITLE}>
          <form noValidate onSubmit={handleSubmit}>
            <VStack gap={4}>
              <HStack gap={3} wrap="wrap" align="end">
                <Selector
                  label={MSG_MY_FACILITY.ROOM}
                  placeholder={MSG_MY_FACILITY.ROOM_PLACEHOLDER}
                  options={roomOptions}
                  value={reportForm.values.roomId || undefined}
                  onChange={(value) => {
                    reportForm.setValue('roomId', value ?? '');
                    reportForm.setValue('equipmentId', '');
                  }}
                  isDisabled={reportMut.isPending}
                  status={
                    reportForm.errorOf('roomId')
                      ? { type: 'error', message: reportForm.errorOf('roomId') }
                      : undefined
                  }
                />
                <Selector
                  label={MSG_MY_FACILITY.EQUIPMENT}
                  placeholder={MSG_MY_FACILITY.EQUIPMENT_PLACEHOLDER}
                  options={equipmentOptions}
                  value={reportForm.values.equipmentId || undefined}
                  onChange={(value) => reportForm.setValue('equipmentId', value ?? '')}
                  isDisabled={reportMut.isPending || !roomId || equipmentQuery.isLoading}
                  status={
                    reportForm.errorOf('equipmentId')
                      ? { type: 'error', message: reportForm.errorOf('equipmentId') }
                      : undefined
                  }
                />
              </HStack>
              {equipmentQuery.isError ? (
                <Banner
                  status="error"
                  title={MSG_MY_FACILITY.LOAD_EQUIPMENT_ERROR}
                  description={facilityErrorMessage(equipmentQuery.error)}
                  collapsible={false}
                  role="alert"
                  endContent={
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      label={MSG_MY_FACILITY.RETRY}
                      onClick={() => equipmentQuery.refetch()}
                    />
                  }
                />
              ) : roomId && equipmentQuery.isSuccess && equipmentOptions.length === 0 ? (
                <Banner
                  status="info"
                  title={MSG_MY_FACILITY.NO_EQUIPMENT}
                  collapsible={false}
                  role="status"
                />
              ) : null}
              <TextInput
                label={MSG_MY_FACILITY.DESCRIPTION}
                description={MSG_MY_FACILITY.DESCRIPTION_HINT}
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
                label={MSG_MY_FACILITY.PHOTO}
                description={MSG_MY_FACILITY.PHOTO_HINT}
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
                  type="submit"
                  variant="primary"
                  size="lg"
                  label={MSG_MY_FACILITY.SUBMIT}
                  isLoading={reportMut.isPending}
                />
              </HStack>
            </VStack>
          </form>
        </DetailSection>
      )}

      <DetailSection title={MSG_MY_FACILITY.MY_ISSUES}>
        {issuesQuery.isError ? (
          <Banner
            status="error"
            title={MSG_MY_FACILITY.LOAD_ISSUE_ERROR}
            description={facilityErrorMessage(issuesQuery.error)}
            collapsible={false}
            role="alert"
            endContent={
              <Button
                variant="secondary"
                size="sm"
                label={MSG_MY_FACILITY.RETRY}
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
            // `wrap`: mô tả dài xuống dòng thay vì bị cắt "…".
            textOverflow="wrap"
            emptyState={
              <EmptyState description={MSG_MY_FACILITY.EMPTY_ISSUES} compact />
            }
          />
        )}
      </DetailSection>

      <Text type="supporting">
        <AppLink to="/trang-chu">{MSG_MY_FACILITY.BACK_TO_HOME}</AppLink>
      </Text>
    </Stack>
  );
}

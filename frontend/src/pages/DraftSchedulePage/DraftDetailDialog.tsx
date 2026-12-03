import {
  Badge,
  Banner,
  Button,
  Dialog,
  DialogHeader,
  HStack,
  Selector,
  Table,
  Text,
  VStack,
  pixel,
  proportional,
} from '@astryxdesign/core';
import type { TableColumn } from '@astryxdesign/core';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import EmptyState from '../../components/EmptyState/EmptyState';
import PageLoading from '../../components/PageLoading/PageLoading';
import { fetchSubjects } from '../../features/academic/academicCatalogApi';
import { formatDate } from '../../features/platform/format';
import { classOptionLabel } from '../../features/schedule/autoScheduleHelpers';
import {
  DRAFT_STATUS_LABEL,
  MSG_DRAFT,
  DraftConfirmConflictError,
  confirmDraft,
  draftErrorMessage,
  fetchDraft,
  patchDraftItem,
} from '../../features/schedule/draftScheduleApi';
import type { DraftItem, DraftUnscheduled } from '../../features/schedule/draftScheduleApi';
import { fetchRoomSuggestions } from '../../features/schedule/scheduleApi';
import { fetchAssignableTeachers, fetchClasses, fetchTeachers } from '../../features/sprint4/sprint4Api';
import { useNotify } from '../../hooks/useNotify';

/** Chữ + màu cho trạng thái nháp (BR-08: không dùng màu làm kênh duy nhất). */
const STATUS_BADGE: Record<string, 'info' | 'success' | 'neutral' | 'warning'> = {
  DRAFT: 'info',
  CONFIRMED: 'success',
  DISCARDED: 'neutral',
  FAILED: 'warning',
};

interface DraftDetailDialogProps {
  departmentId: string;
  draftId: string | null;
  canWrite: boolean;
  onClose: () => void;
  onChanged: () => void;
}

type ItemRow = DraftItem & Record<string, unknown>;

/**
 * Dialog chi tiết một lần nháp: lưới tuần (`?week=`), danh sách buổi chưa xếp,
 * sửa tay một buổi (PATCH) và xác nhận (POST confirm).
 *
 * Xác nhận 409 **không** phải lỗi mạng: BE rollback toàn bộ và trả danh sách buổi
 * trùng, nên dialog liệt kê đúng các buổi đó thay vì báo "đã xác nhận".
 */
export default function DraftDetailDialog({
  departmentId,
  draftId,
  canWrite,
  onClose,
  onChanged,
}: DraftDetailDialogProps) {
  const notify = useNotify();
  const queryClient = useQueryClient();
  const [week, setWeek] = useState(1);
  const [editing, setEditing] = useState<DraftItem | null>(null);
  const [roomId, setRoomId] = useState('');
  const [teacherId, setTeacherId] = useState('');
  const [dialogError, setDialogError] = useState<string | null>(null);
  const [editError, setEditError] = useState<string | null>(null);
  const [failed, setFailed] = useState<DraftConfirmConflictError['failed']>([]);

  const detailQuery = useQuery({
    queryKey: ['schedule-draft', departmentId, draftId, week],
    queryFn: () => fetchDraft(departmentId, draftId ?? '', week),
    enabled: Boolean(draftId),
  });

  useEffect(() => {
    setWeek(1);
    setEditing(null);
    setDialogError(null);
    setEditError(null);
    setFailed([]);
  }, [draftId]);

  const totalWeeks = detailQuery.data?.totalWeeks ?? 1;
  const detail = detailQuery.data;

  // Tên lớp/môn cho bảng "Buổi chưa xếp": DTO chỉ trả mã, nên tra tên ở danh mục.
  // Không có quyền xem danh mục thì tra không ra — khi đó hiện nhãn trung tính,
  // tuyệt đối không in mã UUID ra UI.
  const classesQuery = useQuery({
    queryKey: ['classes', { scope: 'draft-detail' }],
    queryFn: () => fetchClasses({ page: 1, size: 200 }),
    enabled: draftId !== null,
  });
  const subjectsQuery = useQuery({
    queryKey: ['subjects', { scope: 'draft-detail' }],
    queryFn: () => fetchSubjects({}),
    enabled: draftId !== null,
  });
  const classNameById = new Map(
    (classesQuery.data?.items ?? []).map((item) => [item.id, classOptionLabel(item)]),
  );
  const subjectNameById = new Map(
    (subjectsQuery.data ?? []).map((item) => [item.id, item.name]),
  );
  const classLabel = (classId: string) => classNameById.get(classId) ?? 'Lớp trong nháp';
  const subjectLabel = (subjectId: string) => subjectNameById.get(subjectId) ?? 'Môn trong nháp';

  // Chọn giáo viên theo TÊN, không bắt gõ mã nhân sự. Giáo vụ không có
  // `employee.view` nên `/api/teachers` trả 403 → dùng danh sách gán được
  // (`class.assign_teacher`), giống màn Lịch.
  const teachersQuery = useQuery({
    queryKey: ['teachers', { scope: 'draft-edit' }],
    queryFn: () => fetchTeachers({ page: 1, size: 200 }),
    enabled: editing !== null,
  });
  const assignableQuery = useQuery({
    queryKey: ['teachers', 'assignable', { scope: 'draft-edit' }],
    queryFn: () => fetchAssignableTeachers({ page: 1, size: 200 }),
    enabled: editing !== null && teachersQuery.isError,
  });
  const teacherOptions = (() => {
    const options = teachersQuery.isSuccess
      ? (teachersQuery.data?.items ?? []).map((item) => ({
          value: item.userId,
          label: item.fullName || item.staffCode || 'Chưa có tên',
        }))
      : (assignableQuery.data?.items ?? []).map((item) => ({
          value: item.userId,
          label: item.fullName || item.staffCode || 'Chưa có tên',
        }));
    // Giáo viên hiện tại vẫn phải chọn lại được dù không nằm trong danh sách.
    if (editing?.teacherId && !options.some((option) => option.value === editing.teacherId)) {
      options.unshift({
        value: editing.teacherId,
        label: editing.teacherName || 'Giáo viên hiện tại',
      });
    }
    return options;
  })();

  // Phòng lấy theo đúng khung giờ của buổi để gợi ý phòng trống (schedule.create).
  // Sửa buổi chắc chắn có quyền này; phòng hiện tại vẫn được giữ trong danh sách.
  const roomSuggestionsQuery = useQuery({
    queryKey: ['draft-room-suggestions', departmentId, editing?.startTime, editing?.endTime],
    queryFn: () =>
      fetchRoomSuggestions({
        departmentId,
        startTime: editing?.startTime,
        endTime: editing?.endTime,
      }),
    enabled: editing !== null && Boolean(editing?.startTime && editing?.endTime),
  });
  const roomOptions = (() => {
    const options = (roomSuggestionsQuery.data ?? []).map((room) => ({
      value: room.id,
      label: `${room.code} — ${room.name} · ${room.capacity} chỗ`,
    }));
    if (editing?.roomId && !options.some((option) => option.value === editing.roomId)) {
      options.unshift({
        value: editing.roomId,
        label: editing.roomCode || 'Phòng hiện tại',
      });
    }
    return options;
  })();

  const patchMutation = useMutation({
    mutationFn: (args: { itemId: string; roomId?: string; teacherId?: string }) =>
      patchDraftItem(departmentId, draftId ?? '', args.itemId, {
        roomId: args.roomId,
        teacherId: args.teacherId,
      }),
    onSuccess: () => {
      notify.success(MSG_DRAFT.EDIT_SAVED);
      setEditError(null);
      setEditing(null);
      void queryClient.invalidateQueries({ queryKey: ['schedule-draft', departmentId, draftId] });
      onChanged();
    },
    onError: (error) => {
      const message = draftErrorMessage(error, MSG_DRAFT.EDIT_ERROR);
      // Banner của dialog cha bị dialog sửa đè lên → phải hiện lỗi ngay trong
      // dialog đang mở, nếu không người dùng chỉ thấy "bấm Lưu mà không có gì xảy ra".
      setEditError(message);
      setDialogError(message);
    },
  });

  const confirmMutation = useMutation({
    mutationFn: () => confirmDraft(departmentId, draftId ?? ''),
    onSuccess: (result) => {
      setFailed([]);
      notify.success(MSG_DRAFT.CONFIRM_DONE(result.created));
      void queryClient.invalidateQueries({ queryKey: ['schedule-draft', departmentId, draftId] });
      onChanged();
      onClose();
    },
    onError: (error) => {
      if (error instanceof DraftConfirmConflictError) {
        setFailed(error.failed);
        setDialogError(MSG_DRAFT.CONFIRM_FAILED_TITLE);
        return;
      }
      setDialogError(draftErrorMessage(error, MSG_DRAFT.CONFIRM_FAILED_TITLE));
    },
  });

  const openEdit = (item: DraftItem) => {
    setDialogError(null);
    setEditError(null);
    setEditing(item);
    setRoomId(item.roomId ?? '');
    setTeacherId(item.teacherId ?? '');
  };

  const submitEdit = () => {
    if (!editing) return;
    const room = roomId.trim();
    const teacher = teacherId.trim();
    if (!room && !teacher) {
      setDialogError(MSG_DRAFT.EDIT_HELP);
      return;
    }
    patchMutation.mutate({
      itemId: editing.id,
      roomId: room || undefined,
      teacherId: teacher || undefined,
    });
  };

  const itemColumns: TableColumn<ItemRow>[] = [
    {
      key: 'date',
      header: MSG_DRAFT.COL_DATE,
      width: pixel(110),
      renderCell: (row) => formatDate(row.date),
    },
    {
      key: 'periods',
      header: MSG_DRAFT.COL_PERIODS,
      width: pixel(90),
      renderCell: (row) => (row.periods?.length ? row.periods.join(', ') : '—'),
    },
    {
      key: 'subjectName',
      header: MSG_DRAFT.COL_SUBJECT,
      width: proportional(2, { minWidth: 160 }),
      renderCell: (row) => row.subjectName ?? subjectLabel(row.subjectId),
    },
    {
      key: 'teacherName',
      header: MSG_DRAFT.COL_TEACHER,
      width: proportional(1, { minWidth: 140 }),
      renderCell: (row) => row.teacherName ?? MSG_DRAFT.NO_TEACHER,
    },
    {
      key: 'roomCode',
      header: MSG_DRAFT.COL_ROOM,
      width: pixel(110),
      renderCell: (row) => row.roomCode ?? MSG_DRAFT.NO_ROOM,
    },
    {
      key: 'flags',
      header: MSG_DRAFT.COL_EXCEPTION,
      width: pixel(150),
      renderCell: (row) =>
        row.exception ? (
          <Badge
            variant="warning"
            label={row.exceptionReason || row.exceptionType || MSG_DRAFT.COL_EXCEPTION}
          />
        ) : row.manualEdit ? (
          <Badge variant="neutral" label={MSG_DRAFT.MANUAL_TAG} />
        ) : (
          '—'
        ),
    },
    {
      key: 'actions',
      header: MSG_DRAFT.COL_ACTIONS,
      width: pixel(110),
      renderCell: (row) =>
        canWrite && detail?.status === 'DRAFT' ? (
          <Button
            variant="ghost"
            size="sm"
            label={MSG_DRAFT.EDIT_ITEM}
            aria-label={`${MSG_DRAFT.EDIT_ITEM} ${row.subjectName ?? ''}`}
            onClick={() => openEdit(row)}
          />
        ) : (
          '—'
        ),
    },
  ];

  const unscheduledColumns: TableColumn<DraftUnscheduled & Record<string, unknown>>[] = [
    {
      key: 'classId',
      header: MSG_DRAFT.COL_CLASS,
      width: pixel(160),
      renderCell: (r) => classLabel(r.classId),
    },
    {
      key: 'subjectId',
      header: MSG_DRAFT.COL_SUBJECT,
      width: proportional(1, { minWidth: 140 }),
      renderCell: (r) => subjectLabel(r.subjectId),
    },
    {
      key: 'reason',
      header: MSG_DRAFT.COL_EXCEPTION,
      width: proportional(2, { minWidth: 220 }),
      renderCell: (r) => r.reason,
    },
  ];

  return (
    <Dialog
      isOpen={draftId !== null}
      onOpenChange={(next) => {
        if (!next) onClose();
      }}
      purpose="form"
      width={980}
    >
      <DialogHeader
        title={MSG_DRAFT.DETAIL_TITLE}
        onOpenChange={(next) => {
          if (!next) onClose();
        }}
      />

      <VStack gap={4} style={{ marginTop: 'var(--spacing-4)' }}>
        {dialogError ? (
          <Banner status="error" title={dialogError} collapsible={false} role="alert" />
        ) : null}

        {failed.length > 0 ? (
          <VStack gap={2}>
            <Text type="label">{MSG_DRAFT.CONFIRM_FAILED_TITLE}</Text>
            {failed.map((item) => (
              <Text key={item.itemId} type="supporting">
                {`${classLabel(item.classId)} · ${item.subjectName}: ${item.reason}`}
              </Text>
            ))}
          </VStack>
        ) : null}

        {detailQuery.isError ? (
          <Banner
            status="error"
            title={MSG_DRAFT.DETAIL_ERROR}
            description={draftErrorMessage(detailQuery.error, MSG_DRAFT.DETAIL_ERROR)}
            collapsible={false}
            role="alert"
            endContent={
              <Button
                variant="secondary"
                size="sm"
                label={MSG_DRAFT.RETRY}
                onClick={() => void detailQuery.refetch()}
              />
            }
          />
        ) : detailQuery.isPending ? (
          <PageLoading label={MSG_DRAFT.LOADING_DETAIL} />
        ) : detail ? (
          <>
            <HStack gap={3} wrap="wrap" align="center">
              <Badge
                variant={STATUS_BADGE[detail.status] ?? 'neutral'}
                label={DRAFT_STATUS_LABEL[detail.status] ?? 'Không xác định'}
              />
              <Text type="supporting">
                {MSG_DRAFT.WEEK_OF(detail.week, detail.totalWeeks)} · {detail.classIds.length}{' '}
                {MSG_DRAFT.COL_CLASSES.toLowerCase()} · {detail.totalItems}{' '}
                {MSG_DRAFT.COL_ITEMS.toLowerCase()}
              </Text>
              <HStack gap={2}>
                <Button
                  variant="secondary"
                  size="sm"
                  label={MSG_DRAFT.WEEK_PREV}
                  isDisabled={week <= 1 || detailQuery.isFetching}
                  onClick={() => setWeek((current) => Math.max(1, current - 1))}
                />
                <Button
                  variant="secondary"
                  size="sm"
                  label={MSG_DRAFT.WEEK_NEXT}
                  isDisabled={week >= totalWeeks || detailQuery.isFetching}
                  onClick={() => setWeek((current) => Math.min(totalWeeks, current + 1))}
                />
              </HStack>
            </HStack>

            <Table<ItemRow>
              data={detail.items as ItemRow[]}
              columns={itemColumns}
              idKey="id"
              hasHover
              textOverflow="truncate"
              emptyState={<EmptyState description={MSG_DRAFT.ITEMS_EMPTY} compact />}
            />

            <VStack gap={2}>
              <Text type="label">{MSG_DRAFT.UNSCHEDULED_TITLE}</Text>
              <Table<DraftUnscheduled & Record<string, unknown>>
                data={detail.unscheduled as (DraftUnscheduled & Record<string, unknown>)[]}
                columns={unscheduledColumns}
                idKey="id"
                textOverflow="truncate"
                emptyState={<EmptyState description={MSG_DRAFT.UNSCHEDULED_EMPTY} compact />}
              />
            </VStack>

            <HStack justify="end" gap={2}>
              <Button variant="secondary" size="lg" label={MSG_DRAFT.CLOSE} onClick={onClose} />
              {canWrite && detail.status === 'DRAFT' ? (
                <Button
                  variant="primary"
                  size="lg"
                  label={MSG_DRAFT.CONFIRM}
                  isLoading={confirmMutation.isPending}
                  isDisabled={detail.items.length === 0}
                  onClick={() => {
                    setDialogError(null);
                    confirmMutation.mutate();
                  }}
                />
              ) : null}
            </HStack>
          </>
        ) : null}
      </VStack>

      <Dialog
        isOpen={editing !== null}
        onOpenChange={(next) => {
          if (!next) setEditing(null);
        }}
        purpose="form"
        width={520}
      >
        <DialogHeader
          title={MSG_DRAFT.EDIT_TITLE}
          onOpenChange={(next) => {
            if (!next) setEditing(null);
          }}
        />
        <VStack gap={4} style={{ marginTop: 'var(--spacing-4)' }}>
          {editError ? (
            <Banner status="error" title={editError} collapsible={false} role="alert" />
          ) : null}
          <Text type="supporting">{MSG_DRAFT.EDIT_HELP}</Text>
          <Selector
            label={MSG_DRAFT.EDIT_ROOM}
            placeholder={MSG_DRAFT.EDIT_ROOM_PLACEHOLDER}
            options={roomOptions}
            isLoading={roomSuggestionsQuery.isLoading}
            value={roomId || undefined}
            isDisabled={patchMutation.isPending}
            onChange={(value) => setRoomId(value ?? '')}
          />
          <Selector
            label={MSG_DRAFT.EDIT_TEACHER}
            placeholder={MSG_DRAFT.EDIT_TEACHER_PLACEHOLDER}
            options={teacherOptions}
            isLoading={teachersQuery.isLoading || assignableQuery.isLoading}
            value={teacherId || undefined}
            isDisabled={patchMutation.isPending}
            onChange={(value) => setTeacherId(value ?? '')}
          />
          {teachersQuery.isError && assignableQuery.isSuccess ? (
            <Text type="supporting">{MSG_DRAFT.TEACHER_FROM_ASSIGNABLE}</Text>
          ) : null}
          <HStack justify="end" gap={2}>
            <Button
              variant="secondary"
              size="lg"
              label={MSG_DRAFT.CLOSE}
              onClick={() => setEditing(null)}
            />
            <Button
              variant="primary"
              size="lg"
              label={MSG_DRAFT.SAVE_EDIT}
              isLoading={patchMutation.isPending}
              onClick={submitEdit}
            />
          </HStack>
        </VStack>
      </Dialog>
    </Dialog>
  );
}

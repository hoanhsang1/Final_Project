import {
  AlertDialog,
  Banner,
  Button,
  DateInput,
  Dialog,
  DialogHeader,
  HStack,
  Selector,
  Stack,
  Text,
  VStack,
} from '@astryxdesign/core';
import type { ISODateString } from '@astryxdesign/core';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import dayjs from 'dayjs';
import type { FormEvent } from 'react';
import { useState } from 'react';
import { AppLink, linkWithDepartmentId } from '../../components/AppLink/AppLink';
import CompactScheduleGrid from '../../components/CompactScheduleGrid/CompactScheduleGrid';
import ForbiddenNotice from '../../components/ForbiddenNotice/ForbiddenNotice';
import PageHeader from '../../components/PageHeader/PageHeader';
import PageLoading from '../../components/PageLoading/PageLoading';
import WeeklyScheduleGrid from '../../components/WeeklyScheduleGrid/WeeklyScheduleGrid';
import { hasAnyPermissionWithAliases, isOwnerRole } from '../../features/auth/permissions';
import {
  cancelSession,
  createSchedule,
  deleteSession,
  fetchRoomSuggestions,
  fetchSchedules,
  scheduleErrorMessage,
  updateSchedule,
} from '../../features/schedule/scheduleApi';
import { MSG_AUTO, classOptionLabel } from '../../features/schedule/autoScheduleMessages';
import { fetchClassSubjects } from '../../features/academic/classSubjectsApi';
import {
  fetchAssignableTeachers,
  fetchClasses,
  fetchTeachers,
} from '../../features/sprint4/sprint4Api';
import { MSG_SCHEDULE } from '../../features/schedule/scheduleMessages';
import type { ScheduleMode } from '../../features/schedule/scheduleViewMode';
import { canToggleScheduleMode, initialScheduleMode } from '../../features/schedule/scheduleViewMode';
import { dayEndIso, dayStartIso, isIsoLike } from '../../features/schedule/scheduleTime';
import type { ScheduleItem, SchedulePayload } from '../../features/schedule/types';
import { useDepartmentScope } from '../../hooks/useDepartmentScope';
import { useFormState } from '../../hooks/useFormState';
import { useNotify } from '../../hooks/useNotify';
import { useAuthStore } from '../../stores/authStore';

/**
 * Form nhập buổi học theo cách người dùng nghĩ: chọn lớp, chọn NGÀY trên lịch,
 * chọn GIỜ trong danh sách, chọn giáo viên/phòng/môn theo TÊN. Không ai phải gõ
 * chuỗi ISO `2026-12-01T07:30:00` hay dán UUID.
 * Chuỗi ISO chỉ được ghép ở `buildPayload` — người dùng không nhìn thấy nó.
 */
type ScheduleFormValues = {
  classId: string;
  date: string;
  startClock: string;
  endClock: string;
  teacherId: string;
  /** BE lưu tên giáo viên ngay lúc tạo — gửi kèm để lịch hiện tên thay vì "—". */
  teacherName: string;
  subjectName: string;
  roomId: string;
};

const EMPTY_FORM: ScheduleFormValues = {
  classId: '',
  date: '',
  startClock: '',
  endClock: '',
  teacherId: '',
  teacherName: '',
  subjectName: '',
  roomId: '',
};

/** Giờ theo bước 30 phút, 06:00–21:30 — đủ cho mọi tiết học phổ thông. */
const TIME_SLOTS: { value: string; label: string }[] = (() => {
  const slots: { value: string; label: string }[] = [];
  for (let minutes = 6 * 60; minutes <= 21 * 60 + 30; minutes += 30) {
    const clock = `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(
      minutes % 60,
    ).padStart(2, '0')}`;
    slots.push({ value: clock, label: clock });
  }
  return slots;
})();

/**
 * `Instant` do BE trả (UTC, hậu tố `Z`) → ngày/giờ theo đồng hồ người dùng.
 *
 * KHÔNG cắt chuỗi ISO: cắt sẽ ra giờ UTC (07:30 thành 00:30) và làm mất giờ thật
 * khi bấm Lưu. Dùng cùng cách với lưới lịch (`dayjs`) để form Sửa khớp hiển thị.
 */
const datePart = (iso: string | null | undefined) => {
  if (!iso) return '';
  const value = dayjs(iso);
  return value.isValid() ? value.format('YYYY-MM-DD') : '';
};
const clockPart = (iso: string | null | undefined) => {
  if (!iso) return '';
  const value = dayjs(iso);
  return value.isValid() ? value.format('HH:mm') : '';
};

function toFormValues(item: ScheduleItem | null): ScheduleFormValues {
  return {
    classId: item?.classId ?? '',
    date: datePart(item?.startTime),
    startClock: clockPart(item?.startTime),
    endClock: clockPart(item?.endTime),
    teacherId: item?.teacherId ?? '',
    teacherName: item?.teacherName ?? '',
    subjectName: item?.subjectName ?? '',
    roomId: item?.roomId ?? '',
  };
}

function buildPayload(values: ScheduleFormValues): SchedulePayload {
  // BE nhận `Instant`: phải gửi kèm múi giờ. Người dùng chọn giờ theo đồng hồ của
  // mình (UTC+7 ở Việt Nam), nên ghép giờ địa phương rồi đổi sang instant.
  const time = (clock: string) => {
    if (!values.date || !clock) return '';
    const local = new Date(`${values.date}T${clock}:00`);
    return Number.isNaN(local.getTime()) ? '' : local.toISOString();
  };
  return {
    classId: values.classId.trim(),
    teacherId: values.teacherId.trim() || null,
    teacherName: values.teacherName.trim() || null,
    subjectName: values.subjectName.trim() || null,
    roomId: values.roomId.trim() || null,
    startTime: time(values.startClock.trim()),
    endTime: time(values.endClock.trim()),
  };
}

function sessionLabel(row: ScheduleItem): string {
  // Không rơi về `classId`: UUID trên hộp xác nhận là thứ người dùng không đọc được.
  return row.className || row.subjectName || 'buổi học đã chọn';
}

/**
 * Màn lịch theo phòng ban (`/dao-tao/lich`).
 *
 * - Lọc tuần (from/to) + lớp (classId) qua query string của API.
 * - Room picker gọi `fetchRoomSuggestions` với startTime/endTime.
 * - 5 state: loading / empty / error(+retry) / success / forbidden.
 * - Người có `schedule.create` thấy liên kết sang màn tự động xếp lịch; màn này
 *   không gọi `/auto-generate` (đó là việc của `AutoSchedulePage`).
 */
export default function SchedulePage() {
  const notify = useNotify();
  const queryClient = useQueryClient();
  // Phòng ban lấy từ phiên đăng nhập (hoặc `?departmentId=` khi mở từ liên kết) —
  // người dùng không phải nhập mã phòng ban.
  const { departmentId } = useDepartmentScope();

  const permissions = useAuthStore((s) => s.permissions);
  const backendRoles = useAuthStore((s) => s.backendRoles);
  const isOwner = isOwnerRole(backendRoles);
  const canView = isOwner || hasAnyPermissionWithAliases(permissions, ['schedule.view']);
  const canCreate = isOwner || hasAnyPermissionWithAliases(permissions, ['schedule.create']);
  // `schedule.edit` là alias legacy của `schedule.update`; vẫn chấp nhận để không
  // khoá người dùng có token cũ (Task 1 giữ alias này trong bảng quyền).
  const canUpdate =
    isOwner || hasAnyPermissionWithAliases(permissions, ['schedule.update', 'schedule.edit']);
  const canCancel =
    isOwner || hasAnyPermissionWithAliases(permissions, ['schedule.cancel_session']);
  const canDelete = isOwner || hasAnyPermissionWithAliases(permissions, ['schedule.delete']);

  // Chế độ xem quyết định theo `backendRoles` hiện tại (Task 1), không theo permission
  // quản lý: TEACHER luôn lưới giờ, STUDENT luôn lịch gọn, vai trò khác được chuyển đổi.
  // `syncSessionFromToken()` có thể đổi role giữa phiên, nên override của người dùng
  // chỉ có hiệu lực khi role hiện tại còn cho phép công tắc.
  const showModeToggle = canToggleScheduleMode(backendRoles);
  const [userMode, setUserMode] = useState<ScheduleMode | null>(null);
  const mode = showModeToggle ? (userMode ?? 'compact') : initialScheduleMode(backendRoles);

  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [classFilter, setClassFilter] = useState('');
  const [applied, setApplied] = useState({ from: '', to: '', classId: '' });

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<ScheduleItem | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [pendingDelete, setPendingDelete] = useState<ScheduleItem | null>(null);

  const form = useFormState<ScheduleFormValues>(EMPTY_FORM, {
    classId: (value) => (value.trim() ? undefined : MSG_SCHEDULE.REQUIRED_CLASS),
    date: (value) => (value.trim() ? undefined : MSG_SCHEDULE.REQUIRED_DATE),
    startClock: (value) => (value.trim() ? undefined : MSG_SCHEDULE.REQUIRED_START),
    endClock: (value, values) => {
      if (!value.trim()) return MSG_SCHEDULE.REQUIRED_END;
      // `HH:mm` so sánh chuỗi được vì cùng độ dài và cùng hệ 24 giờ.
      if (values.startClock.trim() && value <= values.startClock) {
        return MSG_SCHEDULE.INVALID_RANGE;
      }
      return undefined;
    },
  });

  // Chọn lớp theo TÊN thay cho ô nhập mã lớp: người dùng không phải nhớ UUID.
  const classesQuery = useQuery({
    queryKey: ['classes', { scope: 'schedule-filter' }],
    queryFn: () => fetchClasses({ page: 1, size: 200 }),
    enabled: canView,
  });
  const classOptions = (classesQuery.data?.items ?? []).map((item) => ({
    value: item.id,
    label: classOptionLabel(item),
  }));

  // Giáo viên chọn theo TÊN, không phải gõ mã nhân sự.
  const teachersQuery = useQuery({
    queryKey: ['teachers', { scope: 'schedule-form' }],
    queryFn: () => fetchTeachers({ page: 1, size: 200 }),
    enabled: canCreate || canUpdate,
  });
  // Giáo vụ KHÔNG có `employee.view` nên `/api/teachers` trả 403. Khi đó dùng
  // `GET /api/teachers/assignable` — endpoint này chỉ đòi `class.assign_teacher`,
  // đúng quyền giáo vụ đang có, và trả các giáo viên đang dạy (gán được).
  const assignableQuery = useQuery({
    queryKey: ['teachers', 'assignable', { scope: 'schedule-form' }],
    queryFn: () => fetchAssignableTeachers({ page: 1, size: 200 }),
    enabled: teachersQuery.isError,
  });

  const teacherOptions = teachersQuery.isSuccess
    ? (teachersQuery.data?.items ?? []).map((item) => ({
        value: item.userId,
        label: item.fullName || item.staffCode || 'Chưa có tên',
      }))
    : (assignableQuery.data?.items ?? []).map((item) => ({
        value: item.userId,
        label: item.fullName || item.staffCode || 'Chưa có tên',
      }));

  // Không chọn được giáo viên chỉ khi cả hai đường đều bị chặn.
  const teacherListUnavailable = teachersQuery.isError && assignableQuery.isError;

  // Môn lấy từ chính môn của lớp đã chọn — người dùng không gõ lại tên môn.
  const subjectsQuery = useQuery({
    queryKey: ['class-subjects', form.values.classId],
    queryFn: () => fetchClassSubjects(form.values.classId),
    enabled: Boolean(form.values.classId),
  });
  const subjectOptions = (subjectsQuery.data?.subjects ?? [])
    .map((subject) => subject.subjectName)
    .filter((name): name is string => Boolean(name))
    .map((name) => ({ value: name, label: name }));

  const listQuery = useQuery({
    queryKey: ['schedules', departmentId, applied.from, applied.to, applied.classId],
    queryFn: () =>
      fetchSchedules({
        departmentId,
        from: dayStartIso(applied.from),
        to: dayEndIso(applied.to),
        classId: applied.classId || undefined,
      }),
    enabled: canView && Boolean(departmentId),
  });

  const suggestionStart = buildPayload(form.values).startTime;
  const suggestionEnd = buildPayload(form.values).endTime;
  const suggestionsQuery = useQuery({
    queryKey: ['room-suggestions', departmentId, suggestionStart, suggestionEnd],
    queryFn: () =>
      fetchRoomSuggestions({
        departmentId,
        startTime: suggestionStart,
        endTime: suggestionEnd,
      }),
    // room-suggestions cần schedule.create; chỉ schedule.update không đủ (BE 403).
    enabled: formOpen && canCreate && isIsoLike(suggestionStart) && isIsoLike(suggestionEnd),
  });

  // Phòng chọn theo TÊN; khi sửa buổi cũ, phòng hiện tại vẫn phải chọn lại được
  // dù nó không còn trong danh sách trống.
  const roomOptions = (() => {
    const options = (suggestionsQuery.data ?? []).map((room) => ({
      value: room.id,
      label: `${room.code} — ${room.name} · ${room.capacity} chỗ`,
    }));
    if (
      editing?.roomId &&
      !options.some((option) => option.value === editing.roomId)
    ) {
      options.unshift({
        value: editing.roomId,
        label: `${editing.roomCode ?? 'Phòng hiện tại'} · phòng hiện tại`,
      });
    }
    return options;
  })();

  const closeForm = () => {
    setFormOpen(false);
    setEditing(null);
    setFormError(null);
    form.reset(EMPTY_FORM);
  };

  const openCreate = () => {
    setEditing(null);
    setFormError(null);
    form.reset(EMPTY_FORM);
    setFormOpen(true);
  };

  const openEdit = (item: ScheduleItem) => {
    setEditing(item);
    setFormError(null);
    form.reset(toFormValues(item));
    setFormOpen(true);
  };

  const invalidateSchedules = () => queryClient.invalidateQueries({ queryKey: ['schedules'] });

  const createMut = useMutation({
    mutationFn: (payload: SchedulePayload) => createSchedule(departmentId, payload),
    onSuccess: () => {
      notify.success(MSG_SCHEDULE.CREATED);
      closeForm();
      invalidateSchedules();
    },
    onError: (error) => setFormError(scheduleErrorMessage(error)),
  });

  const updateMut = useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: SchedulePayload }) =>
      updateSchedule(departmentId, id, payload),
    onSuccess: () => {
      notify.success(MSG_SCHEDULE.UPDATED);
      closeForm();
      invalidateSchedules();
    },
    onError: (error) => setFormError(scheduleErrorMessage(error)),
  });

  const cancelMut = useMutation({
    mutationFn: (id: string) => cancelSession(departmentId, id),
    onSuccess: () => {
      notify.success(MSG_SCHEDULE.CANCELLED);
      invalidateSchedules();
    },
    onError: (error) => notify.error(scheduleErrorMessage(error)),
  });

  const deleteMut = useMutation({
    mutationFn: (id: string) => deleteSession(departmentId, id),
    onSuccess: () => {
      notify.success(MSG_SCHEDULE.DELETED);
      setPendingDelete(null);
      invalidateSchedules();
    },
    onError: (error) => {
      notify.error(scheduleErrorMessage(error));
      setPendingDelete(null);
    },
  });

  const applyFilters = () =>
    setApplied({ from: fromDate, to: toDate, classId: classFilter.trim() });

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!form.validate()) return;
    const payload = buildPayload(form.values);
    if (editing) {
      updateMut.mutate({ id: editing.id, payload });
    } else {
      createMut.mutate(payload);
    }
  };

  const savePending = createMut.isPending || updateMut.isPending;
  const showActions = canUpdate || canCancel || canDelete;
  const readOnly = editing !== null && !canUpdate;

  return (
    <Stack direction="vertical" gap={4}>
      <PageHeader
        title={MSG_SCHEDULE.TITLE}
        extra={
          canCreate ? (
            <Button
              variant="primary"
              size="lg"
              label={MSG_SCHEDULE.CREATE}
              isDisabled={!departmentId}
              onClick={openCreate}
            />
          ) : undefined
        }
      >
        {canView ? (
          <HStack gap={3} wrap="wrap" align="end">
            <DateInput
              label={MSG_SCHEDULE.FROM}
              value={(fromDate || undefined) as ISODateString | undefined}
              onChange={(value) => setFromDate(value ?? '')}
              width={180}
            />
            <DateInput
              label={MSG_SCHEDULE.TO}
              value={(toDate || undefined) as ISODateString | undefined}
              onChange={(value) => setToDate(value ?? '')}
              width={180}
            />
            <Selector
              label="Lớp"
              hasClear
              placeholder="Tất cả các lớp"
              options={classOptions}
              isLoading={classesQuery.isLoading}
              value={classFilter || null}
              onChange={(value) => setClassFilter(value ?? '')}
            />
            <Button variant="secondary" size="lg" label={MSG_SCHEDULE.SEARCH} onClick={applyFilters} />
            {canCreate ? (
              <AppLink to={linkWithDepartmentId('/dao-tao/tu-dong-xep-lich', departmentId)}>
                {MSG_AUTO.AUTO_SCHEDULE_LINK}
              </AppLink>
            ) : null}
            <AppLink to={linkWithDepartmentId('/dao-tao/lich-nhap', departmentId)}>
              Nhập lịch
            </AppLink>
            <AppLink to={linkWithDepartmentId('/dao-tao/lich/buoi-bi-anh-huong', departmentId)}>
              {MSG_SCHEDULE.IMPACTS_LINK}
            </AppLink>
          </HStack>
        ) : null}
      </PageHeader>

      {canView && showModeToggle ? (
        <HStack role="group" aria-label={MSG_SCHEDULE.VIEW_MODE_GROUP} gap={2} wrap="wrap">
          <Button
            type="button"
            size="sm"
            variant={mode === 'hourly' ? 'primary' : 'secondary'}
            label={MSG_SCHEDULE.VIEW_HOURLY}
            aria-pressed={mode === 'hourly'}
            onClick={() => setUserMode('hourly')}
          />
          <Button
            type="button"
            size="sm"
            variant={mode === 'compact' ? 'primary' : 'secondary'}
            label={MSG_SCHEDULE.VIEW_COMPACT}
            aria-pressed={mode === 'compact'}
            onClick={() => setUserMode('compact')}
          />
        </HStack>
      ) : null}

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
          title={MSG_SCHEDULE.LOAD_ERROR}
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
      ) : mode === 'compact' ? (
        <CompactScheduleGrid
          items={listQuery.data ?? []}
          emptyText={MSG_SCHEDULE.EMPTY}
          onSelect={showActions ? openEdit : undefined}
        />
      ) : (
        <WeeklyScheduleGrid
          items={listQuery.data ?? []}
          emptyText={MSG_SCHEDULE.EMPTY}
          onSelect={showActions ? openEdit : undefined}
        />
      )}

      <Dialog
        isOpen={formOpen}
        onOpenChange={(open) => {
          if (!open) closeForm();
        }}
        purpose="form"
        width={720}
      >
        <DialogHeader
          title={readOnly ? 'Chi tiết buổi học' : editing ? MSG_SCHEDULE.EDIT : MSG_SCHEDULE.CREATE}
          onOpenChange={(open) => {
            if (!open) closeForm();
          }}
        />
        {formOpen ? (
          <form noValidate onSubmit={handleSubmit} style={{ marginTop: 'var(--spacing-4)' }}>
            <VStack gap={4}>
              {formError ? (
                <Banner status="error" title={formError} collapsible={false} role="alert" />
              ) : null}

              <HStack gap={3} wrap="wrap">
                <Selector
                  label="Lớp"
                  placeholder="Chọn lớp"
                  options={classOptions}
                  isLoading={classesQuery.isLoading}
                  value={form.values.classId || undefined}
                  isDisabled={savePending || readOnly}
                  onChange={(value) => {
                    // Đổi lớp thì môn đã chọn không còn thuộc lớp mới.
                    form.setValue('classId', value);
                    form.setValue('subjectName', '');
                  }}
                  status={
                    form.errorOf('classId')
                      ? { type: 'error', message: form.errorOf('classId') }
                      : undefined
                  }
                />
                <DateInput
                  presentation="native"
                  label={MSG_SCHEDULE.DATE}
                  value={(form.values.date || undefined) as ISODateString | undefined}
                  onChange={(value) => form.setValue('date', value ?? '')}
                  isDisabled={savePending || readOnly}
                  containerStyle={{ flex: '1 1 170px', minWidth: 0 }}
                  status={
                    form.errorOf('date')
                      ? { type: 'error', message: form.errorOf('date') }
                      : undefined
                  }
                />
                <Selector
                  label={MSG_SCHEDULE.START_CLOCK}
                  placeholder="--:--"
                  options={TIME_SLOTS}
                  value={form.values.startClock || undefined}
                  isDisabled={savePending || readOnly}
                  onChange={(value) => form.setValue('startClock', value)}
                  status={
                    form.errorOf('startClock')
                      ? { type: 'error', message: form.errorOf('startClock') }
                      : undefined
                  }
                />
                <Selector
                  label={MSG_SCHEDULE.END_CLOCK}
                  placeholder="--:--"
                  options={TIME_SLOTS}
                  value={form.values.endClock || undefined}
                  isDisabled={savePending || readOnly}
                  onChange={(value) => form.setValue('endClock', value)}
                  status={
                    form.errorOf('endClock')
                      ? { type: 'error', message: form.errorOf('endClock') }
                      : undefined
                  }
                />
              </HStack>

              <HStack gap={3} wrap="wrap">
                {/* Không có quyền xem danh sách giáo viên (BE trả 403) thì không bày
                    một ô chọn rỗng: báo rõ và giữ nguyên giáo viên cũ khi sửa buổi. */}
                {teacherListUnavailable ? (
                  <Text type="supporting">
                    {form.values.teacherId
                      ? `Giáo viên: ${editing?.teacherName ?? 'đã phân công'}. `
                      : ''}
                    {MSG_SCHEDULE.TEACHER_NO_PERMISSION}
                  </Text>
                ) : (
                  <VStack gap={1}>
                    <Selector
                      label={MSG_SCHEDULE.TEACHER}
                      placeholder={MSG_SCHEDULE.TEACHER_PLACEHOLDER}
                      hasClear
                      options={teacherOptions}
                      isLoading={teachersQuery.isLoading || assignableQuery.isLoading}
                      value={form.values.teacherId || null}
                      isDisabled={savePending || readOnly}
                      onChange={(value) => {
                        form.setValue('teacherId', value ?? '');
                        form.setValue(
                          'teacherName',
                          value ? (teacherOptions.find((o) => o.value === value)?.label ?? '') : '',
                        );
                      }}
                    />
                    {teachersQuery.isError && assignableQuery.isSuccess ? (
                      <Text type="supporting">{MSG_SCHEDULE.TEACHER_FROM_ASSIGNABLE}</Text>
                    ) : null}
                  </VStack>
                )}
                <Selector
                  label={MSG_SCHEDULE.SUBJECT}
                  placeholder={MSG_SCHEDULE.SUBJECT_PLACEHOLDER}
                  hasClear
                  options={subjectOptions}
                  isLoading={subjectsQuery.isLoading}
                  value={form.values.subjectName || null}
                  isDisabled={savePending || readOnly}
                  onChange={(value) => form.setValue('subjectName', value ?? '')}
                />
                {form.values.classId &&
                subjectsQuery.isSuccess &&
                subjectOptions.length === 0 ? (
                  <Text type="supporting">{MSG_SCHEDULE.SUBJECT_EMPTY}</Text>
                ) : null}
              </HStack>

              <VStack gap={2}>
                <Text type="supporting">{MSG_SCHEDULE.ROOM_SUGGESTIONS_HINT}</Text>
                {suggestionsQuery.isError ? (
                  <Banner
                    status="error"
                    title={MSG_SCHEDULE.ROOM_SUGGESTIONS_ERROR}
                    description={scheduleErrorMessage(suggestionsQuery.error)}
                    collapsible={false}
                    role="alert"
                    endContent={
                      <Button
                        type="button"
                        variant="secondary"
                        size="sm"
                        label={MSG_SCHEDULE.RETRY}
                        onClick={() => suggestionsQuery.refetch()}
                      />
                    }
                  />
                ) : null}
                <Selector
                  label={MSG_SCHEDULE.ROOM}
                  placeholder={MSG_SCHEDULE.ROOM_PLACEHOLDER}
                  hasClear
                  options={roomOptions}
                  isLoading={suggestionsQuery.isLoading}
                  value={form.values.roomId || null}
                  isDisabled={savePending || readOnly}
                  onChange={(value) => form.setValue('roomId', value ?? '')}
                />
                {suggestionsQuery.isSuccess && roomOptions.length === 0 ? (
                  <Text type="supporting">{MSG_SCHEDULE.ROOM_SUGGESTIONS_EMPTY}</Text>
                ) : null}
              </VStack>

              <HStack justify="end" gap={2}>
                {editing !== null && canCancel ? (
                  <Button
                    type="button"
                    variant="ghost"
                    size="lg"
                    label={MSG_SCHEDULE.CANCEL_SESSION}
                    aria-label={MSG_SCHEDULE.CANCEL_SESSION}
                    isDisabled={cancelMut.isPending}
                    onClick={() => cancelMut.mutate(editing.id)}
                  />
                ) : null}
                {editing !== null && canDelete ? (
                  <Button
                    type="button"
                    variant="ghost"
                    size="lg"
                    label={MSG_SCHEDULE.DELETE_SESSION}
                    aria-label={MSG_SCHEDULE.DELETE_SESSION}
                    onClick={() => setPendingDelete(editing)}
                  />
                ) : null}
                <Button type="button" variant="secondary" size="lg" label="Huỷ" onClick={closeForm} />
                {readOnly ? null : (
                  <Button
                    type="submit"
                    variant="primary"
                    size="lg"
                    label={editing ? MSG_SCHEDULE.SAVE : MSG_SCHEDULE.SAVE_NEW}
                    isLoading={savePending}
                  />
                )}
              </HStack>
            </VStack>
          </form>
        ) : null}
      </Dialog>

      <AlertDialog
        isOpen={pendingDelete !== null}
        onOpenChange={(open) => {
          if (!open) setPendingDelete(null);
        }}
        title={MSG_SCHEDULE.DELETE_SESSION}
        description={
          pendingDelete
            ? `${sessionLabel(pendingDelete)}. ${MSG_SCHEDULE.DELETE_SESSION_CONFIRM}`
            : ''
        }
        cancelLabel="Huỷ"
        actionLabel={MSG_SCHEDULE.CONFIRM_DELETE_SESSION}
        actionVariant="destructive"
        isActionLoading={deleteMut.isPending}
        onAction={() => {
          if (pendingDelete) deleteMut.mutate(pendingDelete.id);
        }}
      />
    </Stack>
  );
}

import {
  Banner,
  Button,
  Card,
  HStack,
  NumberInput,
  Stack,
  Switch,
  Text,
  TextInput,
  VStack,
} from '@astryxdesign/core';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import EmptyState from '../../components/EmptyState/EmptyState';
import ForbiddenNotice from '../../components/ForbiddenNotice/ForbiddenNotice';
import PageHeader from '../../components/PageHeader/PageHeader';
import PageLoading from '../../components/PageLoading/PageLoading';
import { hasAnyPermissionWithAliases, isOwnerRole } from '../../features/auth/permissions';
import {
  fetchTimeSlots,
  isValidSlotTime,
  replaceTimeSlots,
  scheduleConfigErrorMessage,
} from '../../features/schedule/scheduleConfigApi';
import type { TimeSlotConfig } from '../../features/schedule/scheduleConfigApi';
import { MSG_SCHEDULE_CONFIG } from '../../features/schedule/scheduleConfigMessages';
import { useNotify } from '../../hooks/useNotify';
import { useAuthStore } from '../../stores/authStore';

type DraftSlot = {
  periodNo: number | null;
  name: string;
  startTime: string;
  endTime: string;
  joinsNext: boolean;
  isActive: boolean;
};

function toDraft(slot: TimeSlotConfig): DraftSlot {
  return {
    periodNo: slot.periodNo,
    name: slot.name ?? '',
    startTime: slot.startTime,
    endTime: slot.endTime,
    joinsNext: slot.joinsNext,
    isActive: slot.isActive,
  };
}

function nextSlot(slots: DraftSlot[]): DraftSlot {
  const last = slots[slots.length - 1];
  const nextPeriod = (last?.periodNo ?? slots.length) + 1;
  const start = last?.endTime ?? '07:30';
  const [hours, minutes] = start.split(':').map(Number);
  const total = (Number.isFinite(hours) ? hours : 7) * 60 + (Number.isFinite(minutes) ? minutes : 30) + 45;
  const end = `${String(Math.floor(total / 60) % 24).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
  return {
    periodNo: nextPeriod,
    name: `Tiết ${nextPeriod}`,
    startTime: start,
    endTime: end,
    joinsNext: false,
    isActive: true,
  };
}

/**
 * Màn Cấu hình tiết học (`/dao-tao/cau-hinh-lich`).
 *
 * BE: `GET/PUT /api/schedule-config/time-slots` — PUT **thay toàn bộ** lưới tiết
 * của tổ chức (xoá rồi chèn lại), nên trang giữ toàn bộ danh sách trong state và
 * gửi một lần. Quyền `schedule.config`.
 */
export default function ScheduleConfigPage() {
  const notify = useNotify();
  const queryClient = useQueryClient();
  const permissions = useAuthStore((s) => s.permissions);
  const backendRoles = useAuthStore((s) => s.backendRoles);
  const isOwner = isOwnerRole(backendRoles);
  // BE đòi `schedule.config` cho CẢ GET (ScheduleConfigController.authorizeRead),
  // nên người chỉ có `schedule.view` phải thấy trạng thái "không có quyền" — không phải
  // lỗi tải kèm nút "Thử lại" (bấm lại chỉ nhận 403 như cũ).
  const canEdit = isOwner || hasAnyPermissionWithAliases(permissions, ['schedule.config']);

  const [slots, setSlots] = useState<DraftSlot[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [dirty, setDirty] = useState(false);

  const query = useQuery({
    queryKey: ['schedule-config', 'time-slots'],
    queryFn: fetchTimeSlots,
    enabled: canEdit,
  });

  useEffect(() => {
    if (query.data) {
      setSlots(query.data.slots.map(toDraft));
      setDirty(false);
    }
  }, [query.data]);

  const saveMutation = useMutation({
    mutationFn: replaceTimeSlots,
    onSuccess: (data) => {
      setSlots(data.slots.map(toDraft));
      setDirty(false);
      notify.success(MSG_SCHEDULE_CONFIG.SAVED);
      void queryClient.invalidateQueries({ queryKey: ['schedule-config'] });
    },
    onError: (cause) => setError(scheduleConfigErrorMessage(cause)),
  });

  const updateSlot = (index: number, patch: Partial<DraftSlot>) => {
    setSlots((current) => current.map((slot, i) => (i === index ? { ...slot, ...patch } : slot)));
    setDirty(true);
    setError(null);
  };

  const validate = (): string | null => {
    if (slots.length === 0) return MSG_SCHEDULE_CONFIG.EMPTY_SLOTS;
    const seen = new Set<number>();
    for (const slot of slots) {
      if (!slot.periodNo || slot.periodNo <= 0) return MSG_SCHEDULE_CONFIG.INVALID_PERIOD;
      if (seen.has(slot.periodNo)) return MSG_SCHEDULE_CONFIG.DUPLICATE_PERIOD;
      seen.add(slot.periodNo);
      if (!isValidSlotTime(slot.startTime, slot.endTime)) {
        const pattern = /^([01]\d|2[0-3]):[0-5]\d$/;
        const timesOk = pattern.test(slot.startTime.trim()) && pattern.test(slot.endTime.trim());
        return timesOk
          ? MSG_SCHEDULE_CONFIG.END_BEFORE_START
          : MSG_SCHEDULE_CONFIG.INVALID_TIME;
      }
    }
    return null;
  };

  const handleSave = () => {
    const message = validate();
    if (message) {
      setError(message);
      notify.error(message);
      return;
    }
    setError(null);
    saveMutation.mutate({
      slots: slots.map((slot) => ({
        periodNo: slot.periodNo ?? 1,
        name: slot.name.trim() || null,
        startTime: slot.startTime.trim(),
        endTime: slot.endTime.trim(),
        joinsNext: slot.joinsNext,
        isActive: slot.isActive,
      })),
    });
  };

  if (!canEdit) {
    return (
      <Stack direction="vertical" gap={4}>
        <PageHeader title={MSG_SCHEDULE_CONFIG.TITLE} />
        <ForbiddenNotice title={MSG_SCHEDULE_CONFIG.NO_PERMISSION} />
      </Stack>
    );
  }

  const loadError = query.isError ? scheduleConfigErrorMessage(query.error) : null;

  return (
    <Stack direction="vertical" gap={4}>
      <PageHeader
        title={MSG_SCHEDULE_CONFIG.TITLE}
        subtitle={MSG_SCHEDULE_CONFIG.DESCRIPTION}
        breadcrumb={[
          { title: MSG_SCHEDULE_CONFIG.BREADCRUMB_SCHEDULE, href: '/dao-tao/lich' },
          { title: MSG_SCHEDULE_CONFIG.TITLE },
        ]}
        extra={
          canEdit ? (
            <HStack gap={2}>
              <Button
                variant="secondary"
                label={MSG_SCHEDULE_CONFIG.ADD_SLOT}
                onClick={() => {
                  setSlots((current) => [...current, nextSlot(current)]);
                  setDirty(true);
                  setError(null);
                }}
              />
              <Button
                variant="primary"
                label={MSG_SCHEDULE_CONFIG.SAVE}
                isLoading={saveMutation.isPending}
                onClick={handleSave}
              />
            </HStack>
          ) : undefined
        }
      />

      <Banner
        status="info"
        title={MSG_SCHEDULE_CONFIG.DESCRIPTION}
        description="Mỗi tiết tính là 45 phút; buổi học là chuỗi tiết liền nhau và không ghép qua giờ nghỉ."
        collapsible={false}
      />

      {error ? (
        <Banner status="error" title={error} collapsible={false} role="alert" />
      ) : query.isError ? (
        <Banner
          status="error"
          title={MSG_SCHEDULE_CONFIG.LOAD_ERROR}
          description={loadError ?? undefined}
          collapsible={false}
          role="alert"
          endContent={
            <Button
              variant="secondary"
              size="sm"
              label={MSG_SCHEDULE_CONFIG.RETRY}
              onClick={() => void query.refetch()}
            />
          }
        />
      ) : query.isPending ? (
        <PageLoading label={MSG_SCHEDULE_CONFIG.LOADING} />
      ) : slots.length === 0 ? (
        <EmptyState description={MSG_SCHEDULE_CONFIG.EMPTY} />
      ) : (
        <VStack gap={3}>
          {slots.map((slot, index) => (
            <Card key={index}>
              <HStack gap={3} wrap="wrap" align="end">
                <NumberInput
                  label={MSG_SCHEDULE_CONFIG.COL_PERIOD}
                  value={slot.periodNo}
                  onChange={(value) => updateSlot(index, { periodNo: value })}
                  min={1}
                  isIntegerOnly
                  isDisabled={!canEdit || saveMutation.isPending}
                />
                <TextInput
                  label={MSG_SCHEDULE_CONFIG.COL_NAME}
                  value={slot.name}
                  placeholder={MSG_SCHEDULE_CONFIG.NAME_PLACEHOLDER}
                  onChange={(value) => updateSlot(index, { name: value })}
                  isDisabled={!canEdit || saveMutation.isPending}
                />
                <TextInput
                  label={MSG_SCHEDULE_CONFIG.COL_START}
                  value={slot.startTime}
                  onChange={(value) => updateSlot(index, { startTime: value })}
                  isDisabled={!canEdit || saveMutation.isPending}
                />
                <TextInput
                  label={MSG_SCHEDULE_CONFIG.COL_END}
                  value={slot.endTime}
                  onChange={(value) => updateSlot(index, { endTime: value })}
                  isDisabled={!canEdit || saveMutation.isPending}
                />
                <Switch
                  label={MSG_SCHEDULE_CONFIG.COL_JOINS}
                  value={slot.joinsNext}
                  onChange={(value) => updateSlot(index, { joinsNext: value })}
                  isDisabled={!canEdit || saveMutation.isPending}
                />
                <Switch
                  label={MSG_SCHEDULE_CONFIG.COL_ACTIVE}
                  value={slot.isActive}
                  onChange={(value) => updateSlot(index, { isActive: value })}
                  isDisabled={!canEdit || saveMutation.isPending}
                />
                {canEdit ? (
                  <Button
                    variant="ghost"
                    size="sm"
                    label={MSG_SCHEDULE_CONFIG.REMOVE_SLOT}
                    aria-label={`${MSG_SCHEDULE_CONFIG.REMOVE_SLOT} ${slot.periodNo ?? ''}`}
                    onClick={() => {
                      setSlots((current) => current.filter((_, i) => i !== index));
                      setDirty(true);
                      setError(null);
                    }}
                  />
                ) : null}
              </HStack>
            </Card>
          ))}
        </VStack>
      )}

      {dirty && canEdit ? <Text type="supporting">Có thay đổi chưa lưu.</Text> : null}
    </Stack>
  );
}

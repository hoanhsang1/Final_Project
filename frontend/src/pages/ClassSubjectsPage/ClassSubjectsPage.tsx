import {
  Badge,
  Banner,
  Button,
  Dialog,
  DialogHeader,
  HStack,
  Selector,
  Stack,
  Table,
  Text,
  VStack,
  pixel,
  proportional,
} from '@astryxdesign/core';
import type { TableColumn } from '@astryxdesign/core';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { useParams } from 'react-router-dom';
import EmptyState from '../../components/EmptyState/EmptyState';
import ForbiddenNotice from '../../components/ForbiddenNotice/ForbiddenNotice';
import PageHeader from '../../components/PageHeader/PageHeader';
import PageLoading from '../../components/PageLoading/PageLoading';
import { fetchCurricula, fetchSubjects } from '../../features/academic/academicCatalogApi';
import { MSG_CLASS_SUBJECT } from '../../features/academic/classSubjectMessages';
import {
  addClassSubject,
  applyClassCurriculum,
  classSubjectErrorMessage,
  classSubjectSourceLabel,
  fetchClassSubjects,
  removeClassSubject,
  updateClassSubject,
} from '../../features/academic/classSubjectsApi';
import type {
  ApplyClassCurriculumPayload,
  ClassSubject,
  ClassSubjectPayload,
} from '../../features/academic/types';
import { hasAnyPermissionWithAliases, isOwnerRole } from '../../features/auth/permissions';
import { fetchClassDetail } from '../../features/sprint4/sprint4Api';
import { useNotify } from '../../hooks/useNotify';
import { useAuthStore } from '../../stores/authStore';
import ClassSubjectFormModal from './ClassSubjectFormModal';
import type { ClassSubjectFormValues } from './ClassSubjectFormModal';

type Row = ClassSubject & Record<string, unknown>;

/**
 * Màn "Môn học của lớp" (`/dao-tao/lop-hoc/:id/mon-hoc`).
 *
 * Vì sao cần: D8/D9 chốt `sessions_per_week` và `stage_no` nằm trên `class_subject`,
 * và xếp lịch tự động đọc đúng bảng này. Trước đây dữ liệu chỉ có từ seed nên
 * lớp tạo mới luôn rơi vào `unscheduled`.
 *
 * `version` gửi kèm PUT là version của **lớp** (BE so với `class.version`), nên
 * trang luôn đọc `fetchClassDetail` trước khi sửa.
 */
export default function ClassSubjectsPage() {
  const { id = '' } = useParams<{ id: string }>();
  const notify = useNotify();
  const queryClient = useQueryClient();
  const permissions = useAuthStore((s) => s.permissions);
  const backendRoles = useAuthStore((s) => s.backendRoles);
  const isOwner = isOwnerRole(backendRoles);

  const canView =
    isOwner ||
    hasAnyPermissionWithAliases(permissions, [
      'class.view',
      'class.edit',
      'subject.view',
      'subject.manage',
    ]);
  const canManage =
    isOwner || hasAnyPermissionWithAliases(permissions, ['class.edit', 'subject.manage']);

  const [addOpen, setAddOpen] = useState(false);
  const [editing, setEditing] = useState<ClassSubject | null>(null);
  const [removing, setRemoving] = useState<ClassSubject | null>(null);
  const [applyOpen, setApplyOpen] = useState(false);
  const [applyCurriculumId, setApplyCurriculumId] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [dialogError, setDialogError] = useState<string | null>(null);

  const classQuery = useQuery({
    queryKey: ['class-detail', id],
    queryFn: () => fetchClassDetail(id),
    enabled: Boolean(id) && canView,
  });

  const listQuery = useQuery({
    queryKey: ['class-subjects', id],
    queryFn: () => fetchClassSubjects(id),
    enabled: Boolean(id) && canView,
  });

  const subjectsQuery = useQuery({
    queryKey: ['subjects', { keyword: '' }],
    queryFn: () => fetchSubjects({}),
    enabled: canManage,
  });

  const curriculaQuery = useQuery({
    queryKey: ['curricula', { scope: 'apply' }],
    queryFn: () => fetchCurricula({ isActive: true, page: 1, size: 100 }),
    enabled: canManage && applyOpen,
  });

  const invalidate = () => {
    void queryClient.invalidateQueries({ queryKey: ['class-subjects', id] });
    void queryClient.invalidateQueries({ queryKey: ['class-detail', id] });
  };

  const addMutation = useMutation({
    mutationFn: (payload: ClassSubjectPayload) => addClassSubject(id, payload),
    onSuccess: invalidate,
  });
  const updateMutation = useMutation({
    mutationFn: (args: { subjectId: string; payload: Parameters<typeof updateClassSubject>[2] }) =>
      updateClassSubject(id, args.subjectId, args.payload),
    onSuccess: invalidate,
  });
  const removeMutation = useMutation({
    mutationFn: (subjectId: string) => removeClassSubject(id, subjectId),
    onSuccess: invalidate,
  });
  const applyMutation = useMutation({
    mutationFn: (payload: ApplyClassCurriculumPayload) => applyClassCurriculum(id, payload),
    onSuccess: invalidate,
  });

  const busy =
    addMutation.isPending ||
    updateMutation.isPending ||
    removeMutation.isPending ||
    applyMutation.isPending;

  const closeForm = () => {
    setAddOpen(false);
    setEditing(null);
    setFormError(null);
  };

  const handleSubmit = async (values: ClassSubjectFormValues) => {
    setFormError(null);
    const classVersion = classQuery.data?.version;
    if (classVersion === undefined) {
      setFormError(classSubjectErrorMessage({ response: { status: 409 } }));
      return;
    }
    try {
      if (editing) {
        await updateMutation.mutateAsync({
          subjectId: editing.subjectId,
          payload: {
            plannedSessions: values.plannedSessions ?? undefined,
            sessionMinutes: values.sessionMinutes ?? undefined,
            sessionsPerWeek: values.sessionsPerWeek ?? undefined,
            stageNo: values.stageNo ?? undefined,
            version: classVersion,
          },
        });
      } else {
        if (!values.subjectId) return;
        await addMutation.mutateAsync({
          subjectId: values.subjectId,
          plannedSessions: values.plannedSessions ?? 1,
          sessionMinutes: values.sessionMinutes ?? 45,
          sessionsPerWeek: values.sessionsPerWeek ?? undefined,
          stageNo: values.stageNo ?? undefined,
        });
      }
      notify.success(MSG_CLASS_SUBJECT.SAVED);
      closeForm();
    } catch (error) {
      setFormError(classSubjectErrorMessage(error));
    }
  };

  const handleRemove = async () => {
    if (!removing) return;
    setDialogError(null);
    try {
      await removeMutation.mutateAsync(removing.subjectId);
      notify.success(MSG_CLASS_SUBJECT.REMOVED);
      setRemoving(null);
    } catch (error) {
      setDialogError(classSubjectErrorMessage(error));
    }
  };

  const handleApply = async () => {
    setDialogError(null);
    const classVersion = classQuery.data?.version;
    if (!applyCurriculumId) {
      setDialogError(MSG_CLASS_SUBJECT.CURRICULUM_NOT_SELECTED);
      return;
    }
    if (classVersion === undefined) {
      setDialogError(classSubjectErrorMessage({ response: { status: 409 } }));
      return;
    }
    try {
      await applyMutation.mutateAsync({
        curriculumId: applyCurriculumId,
        version: classVersion,
        confirmReplace: true,
        keepManualSubjects: true,
      });
      notify.success(MSG_CLASS_SUBJECT.APPLIED);
      setApplyOpen(false);
      setApplyCurriculumId(null);
    } catch (error) {
      setDialogError(classSubjectErrorMessage(error));
    }
  };

  const classLabel = classQuery.data
    ? [classQuery.data.classCode, classQuery.data.name].filter(Boolean).join(' — ')
    : '';

  const columns: TableColumn<Row>[] = [
    {
      key: 'subjectName',
      header: MSG_CLASS_SUBJECT.COL_SUBJECT,
      width: proportional(2, { minWidth: 200 }),
      renderCell: (row) =>
        row.subjectCode ? `${row.subjectCode} — ${row.subjectName ?? ''}`.trim() : row.subjectId,
    },
    {
      key: 'source',
      header: MSG_CLASS_SUBJECT.COL_SOURCE,
      width: pixel(150),
      renderCell: (row) => (
        <Badge variant={row.source === 'MANUAL' ? 'neutral' : 'info'} label={classSubjectSourceLabel(row.source)} />
      ),
    },
    {
      key: 'sessionsPerWeek',
      header: MSG_CLASS_SUBJECT.COL_SESSIONS_WEEK,
      width: pixel(120),
      renderCell: (row) => (row.sessionsPerWeek ?? MSG_CLASS_SUBJECT.NOT_SET).toString(),
    },
    {
      key: 'sessionMinutes',
      header: MSG_CLASS_SUBJECT.COL_MINUTES,
      width: pixel(120),
      renderCell: (row) => (row.sessionMinutes ?? MSG_CLASS_SUBJECT.NOT_SET).toString(),
    },
    {
      key: 'stageNo',
      header: MSG_CLASS_SUBJECT.COL_STAGE,
      width: pixel(110),
      renderCell: (row) => (row.stageNo ?? MSG_CLASS_SUBJECT.NOT_SET).toString(),
    },
    {
      key: 'roomRequirement',
      header: MSG_CLASS_SUBJECT.COL_ROOM,
      width: pixel(130),
      renderCell: (row) =>
        row.roomRequirement === 'COMPUTER'
          ? MSG_CLASS_SUBJECT.ROOM_COMPUTER
          : MSG_CLASS_SUBJECT.ROOM_ANY,
    },
    {
      key: 'actions',
      header: MSG_CLASS_SUBJECT.COL_ACTIONS,
      width: pixel(170),
      renderCell: (row) =>
        canManage ? (
          <HStack gap={2}>
            <Button
              variant="ghost"
              size="sm"
              label={MSG_CLASS_SUBJECT.EDIT}
              aria-label={`${MSG_CLASS_SUBJECT.EDIT_SUBJECT} ${row.subjectName ?? ''}`}
              onClick={() => {
                setFormError(null);
                setEditing(row);
              }}
            />
            <Button
              variant="ghost"
              size="sm"
              label={MSG_CLASS_SUBJECT.REMOVE}
              aria-label={`${MSG_CLASS_SUBJECT.REMOVE} ${row.subjectName ?? ''}`}
              onClick={() => {
                setDialogError(null);
                setRemoving(row);
              }}
            />
          </HStack>
        ) : (
          MSG_CLASS_SUBJECT.NOT_SET
        ),
    },
  ];

  if (!canView) {
    return (
      <Stack direction="vertical" gap={4}>
        <PageHeader title={MSG_CLASS_SUBJECT.TITLE} />
        <ForbiddenNotice title={MSG_CLASS_SUBJECT.NO_PERMISSION} />
      </Stack>
    );
  }

  const listError = listQuery.isError ? classSubjectErrorMessage(listQuery.error) : null;

  return (
    <Stack direction="vertical" gap={4}>
      <PageHeader
        title={MSG_CLASS_SUBJECT.TITLE}
        subtitle={classLabel || MSG_CLASS_SUBJECT.DESCRIPTION}
        breadcrumb={[
          { title: MSG_CLASS_SUBJECT.BREADCRUMB_CLASS, href: `/dao-tao/lop-hoc/${id}` },
          { title: MSG_CLASS_SUBJECT.TITLE },
        ]}
        extra={
          canManage ? (
            <HStack gap={2} wrap="wrap">
              <Button
                variant="secondary"
                label={MSG_CLASS_SUBJECT.APPLY_CURRICULUM}
                onClick={() => {
                  setDialogError(null);
                  setApplyOpen(true);
                }}
              />
              <Button
                variant="primary"
                label={MSG_CLASS_SUBJECT.ADD}
                onClick={() => {
                  setFormError(null);
                  setAddOpen(true);
                }}
              />
            </HStack>
          ) : undefined
        }
      />

      <Text type="supporting">{MSG_CLASS_SUBJECT.DESCRIPTION}</Text>

      {listQuery.isError ? (
        <Banner
          status="error"
          title={MSG_CLASS_SUBJECT.LOAD_ERROR}
          description={listError ?? undefined}
          collapsible={false}
          role="alert"
          endContent={
            <Button
              variant="secondary"
              size="sm"
              label={MSG_CLASS_SUBJECT.RETRY}
              onClick={() => void listQuery.refetch()}
            />
          }
        />
      ) : listQuery.isPending ? (
        <PageLoading label={MSG_CLASS_SUBJECT.LOADING} />
      ) : (
        <Table<Row>
          data={(listQuery.data?.subjects ?? []) as Row[]}
          columns={columns}
          idKey="subjectId"
          hasHover
          textOverflow="truncate"
          emptyState={<EmptyState description={MSG_CLASS_SUBJECT.EMPTY} compact />}
        />
      )}

      <ClassSubjectFormModal
        open={addOpen || editing !== null}
        row={editing}
        subjects={subjectsQuery.data ?? []}
        submitting={busy}
        error={formError}
        onCancel={closeForm}
        onSubmit={(values) => void handleSubmit(values)}
      />

      <Dialog
        isOpen={removing !== null}
        onOpenChange={(next) => {
          if (!next) setRemoving(null);
        }}
        purpose="form"
        width={520}
      >
        <DialogHeader
          title={MSG_CLASS_SUBJECT.REMOVE_TITLE}
          onOpenChange={(next) => {
            if (!next) setRemoving(null);
          }}
        />
        <VStack gap={4} style={{ marginTop: 'var(--spacing-4)' }}>
          {dialogError ? (
            <Banner status="error" title={dialogError} collapsible={false} role="alert" />
          ) : null}
          <Text>{MSG_CLASS_SUBJECT.REMOVE_BODY}</Text>
          <HStack justify="end" gap={2}>
            <Button
              variant="secondary"
              size="lg"
              label={MSG_CLASS_SUBJECT.CANCEL}
              onClick={() => setRemoving(null)}
            />
            <Button
              variant="primary"
              size="lg"
              label={MSG_CLASS_SUBJECT.REMOVE_CONFIRM}
              isLoading={removeMutation.isPending}
              onClick={() => void handleRemove()}
            />
          </HStack>
        </VStack>
      </Dialog>

      <Dialog
        isOpen={applyOpen}
        onOpenChange={(next) => {
          if (!next) setApplyOpen(false);
        }}
        purpose="form"
        width={560}
      >
        <DialogHeader
          title={MSG_CLASS_SUBJECT.APPLY_TITLE}
          onOpenChange={(next) => {
            if (!next) setApplyOpen(false);
          }}
        />
        <form
          noValidate
          onSubmit={(event) => {
            event.preventDefault();
            void handleApply();
          }}
        >
          <VStack gap={4} style={{ marginTop: 'var(--spacing-4)' }}>
            {dialogError ? (
              <Banner status="error" title={dialogError} collapsible={false} role="alert" />
            ) : null}
            <Text>{MSG_CLASS_SUBJECT.APPLY_BODY}</Text>
            <Selector
              label={MSG_CLASS_SUBJECT.APPLY_CURRICULUM_LABEL}
              options={(curriculaQuery.data?.items ?? []).map((curriculum) => ({
                value: curriculum.id,
                label: `${curriculum.code} — ${curriculum.name}`,
              }))}
              value={applyCurriculumId ?? undefined}
              onChange={(value) => setApplyCurriculumId(value)}
            />
            <HStack justify="end" gap={2}>
              <Button
                variant="secondary"
                size="lg"
                label={MSG_CLASS_SUBJECT.CANCEL}
                onClick={() => setApplyOpen(false)}
              />
              <Button
                type="submit"
                variant="primary"
                size="lg"
                label={MSG_CLASS_SUBJECT.APPLY_CONFIRM}
                isLoading={applyMutation.isPending}
              />
            </HStack>
          </VStack>
        </form>
      </Dialog>
    </Stack>
  );
}

import {
  AlertDialog,
  Badge,
  Banner,
  Button,
  HStack,
  pixel,
  proportional,
  Stack,
  Table,
  Text,
  TextInput,
} from '@astryxdesign/core';
import type { TableColumn } from '@astryxdesign/core';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import EmptyState from '../../components/EmptyState/EmptyState';
import ForbiddenNotice from '../../components/ForbiddenNotice/ForbiddenNotice';
import PageHeader from '../../components/PageHeader/PageHeader';
import PageLoading from '../../components/PageLoading/PageLoading';
import {
  academicCatalogErrorMessage,
  addCurriculumSubject,
  createCurriculum,
  fetchCurricula,
  fetchCurriculumSubjects,
  fetchSubjects,
  removeCurriculumSubject,
  setCurriculumActive,
  updateCurriculum,
} from '../../features/academic/academicCatalogApi';
import { MSG_ACADEMIC } from '../../features/academic/academicCatalogMessages';
import type {
  Curriculum,
  CurriculumPayload,
  CurriculumSubject,
  CurriculumSubjectPayload,
  CurriculumUpdatePayload,
} from '../../features/academic/types';
import { hasAnyPermissionWithAliases, isOwnerRole } from '../../features/auth/permissions';
import { MSG_S4 } from '../../features/sprint4/sprint4Messages';
import { useNotify } from '../../hooks/useNotify';
import { useAuthStore } from '../../stores/authStore';
import CurriculumFormModal from './CurriculumFormModal';
import CurriculumSubjectFormModal from './CurriculumSubjectFormModal';

type CurriculumRow = Curriculum & Record<string, unknown>;
type CurriculumSubjectRow = CurriculumSubject & Record<string, unknown>;

/** Màn danh mục chương trình đào tạo (`/dao-tao/chuong-trinh-dao-tao`). */
export default function CurriculaPage() {
  const notify = useNotify();
  const queryClient = useQueryClient();
  const permissions = useAuthStore((s) => s.permissions);
  const backendRoles = useAuthStore((s) => s.backendRoles);
  const isOwner = isOwnerRole(backendRoles);
  const canView =
    isOwner || hasAnyPermissionWithAliases(permissions, ['curriculum.view', 'curriculum.manage']);
  const canManage =
    isOwner || hasAnyPermissionWithAliases(permissions, ['curriculum.manage']);

  const [keywordInput, setKeywordInput] = useState('');
  const [keyword, setKeyword] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Curriculum | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [addOpen, setAddOpen] = useState(false);
  const [addError, setAddError] = useState<string | null>(null);
  const [pendingRemove, setPendingRemove] = useState<CurriculumSubject | null>(null);
  const [pendingStatus, setPendingStatus] = useState<Curriculum | null>(null);

  const listQuery = useQuery({
    queryKey: ['curricula', { keyword }],
    queryFn: () =>
      fetchCurricula({ q: keyword || undefined, isActive: undefined, page: 1, size: 20 }),
    enabled: canView,
  });

  const subjectsQuery = useQuery({
    queryKey: ['subjects', 'options'],
    queryFn: () => fetchSubjects({}),
    enabled: canView && addOpen,
  });

  const subjectsDetailQuery = useQuery({
    queryKey: ['curriculum-subjects', expandedId],
    queryFn: () => fetchCurriculumSubjects(expandedId ?? ''),
    enabled: canView && expandedId !== null,
  });

  const invalidateList = () => {
    void queryClient.invalidateQueries({ queryKey: ['curricula'] });
  };
  const invalidateDetail = () => {
    void queryClient.invalidateQueries({ queryKey: ['curriculum-subjects', expandedId] });
    invalidateList();
  };

  const createMutation = useMutation({
    mutationFn: (payload: CurriculumPayload) => createCurriculum(payload),
    onSuccess: invalidateList,
  });
  const updateMutation = useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: CurriculumUpdatePayload }) =>
      updateCurriculum(id, payload),
    onSuccess: invalidateList,
  });
  const statusMutation = useMutation({
    mutationFn: ({ id, active }: { id: string; active: boolean }) => setCurriculumActive(id, active),
    onSuccess: invalidateList,
  });
  const addMutation = useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: CurriculumSubjectPayload }) =>
      addCurriculumSubject(id, payload),
    onSuccess: invalidateDetail,
  });
  const removeMutation = useMutation({
    mutationFn: ({ id, subjectId }: { id: string; subjectId: string }) =>
      removeCurriculumSubject(id, subjectId),
    onSuccess: invalidateDetail,
  });

  const openCreate = () => {
    setEditing(null);
    setFormError(null);
    setFormOpen(true);
  };

  const openEdit = (curriculum: Curriculum) => {
    setEditing(curriculum);
    setFormError(null);
    setFormOpen(true);
  };

  const closeForm = () => {
    setFormOpen(false);
    setEditing(null);
    setFormError(null);
  };

  const handleSubmit = async (payload: CurriculumPayload | CurriculumUpdatePayload) => {
    setFormError(null);
    try {
      if (editing && 'version' in payload) {
        await updateMutation.mutateAsync({ id: editing.id, payload });
      } else {
        await createMutation.mutateAsync(payload as CurriculumPayload);
      }
      notify.success(MSG_ACADEMIC.CURRICULUM_SAVED);
      closeForm();
    } catch (error) {
      setFormError(academicCatalogErrorMessage(error));
    }
  };

  const handleStatus = async (curriculum: Curriculum) => {
    setActionError(null);
    try {
      await statusMutation.mutateAsync({ id: curriculum.id, active: !curriculum.isActive });
      notify.success(MSG_ACADEMIC.CURRICULUM_STATUS_SAVED);
    } catch (error) {
      const message = academicCatalogErrorMessage(error);
      setActionError(message);
      notify.error(message);
    }
  };

  const handleAddSubject = async (payload: CurriculumSubjectPayload) => {
    if (!expandedId) return;
    setAddError(null);
    try {
      await addMutation.mutateAsync({ id: expandedId, payload });
      notify.success(MSG_ACADEMIC.CURRICULUM_SUBJECT_SAVED);
      setAddOpen(false);
    } catch (error) {
      setAddError(academicCatalogErrorMessage(error));
    }
  };

  const handleRemoveSubject = async (subjectId: string) => {
    if (!expandedId) return;
    setActionError(null);
    try {
      await removeMutation.mutateAsync({ id: expandedId, subjectId });
      notify.success(MSG_ACADEMIC.CURRICULUM_SUBJECT_SAVED);
    } catch (error) {
      const message = academicCatalogErrorMessage(error);
      setActionError(message);
      notify.error(message);
    }
  };

  const columns: TableColumn<CurriculumRow>[] = [
    {
      key: 'code',
      header: MSG_ACADEMIC.CURRICULUM_CODE,
      width: pixel(150),
      renderCell: (row) => row.code,
    },
    {
      key: 'name',
      header: MSG_ACADEMIC.CURRICULUM_NAME,
      width: proportional(1, { minWidth: 200 }),
      renderCell: (row) => row.name,
    },
    {
      key: 'gradeLevel',
      header: MSG_ACADEMIC.CURRICULUM_GRADE,
      width: pixel(120),
      renderCell: (row) => row.gradeLevel || '—',
    },
    {
      key: 'version',
      header: MSG_ACADEMIC.CURRICULUM_VERSION,
      width: pixel(100),
      renderCell: (row) => row.version,
    },
    {
      key: 'active',
      header: 'Trạng thái',
      width: pixel(130),
      renderCell: (row) => (
        <Badge
          variant={row.isActive ? 'success' : 'neutral'}
          label={row.isActive ? MSG_ACADEMIC.CURRICULUM_ACTIVE : MSG_ACADEMIC.CURRICULUM_INACTIVE}
        />
      ),
    },
    {
      key: 'actions',
      header: 'Thao tác',
      width: pixel(260),
      renderCell: (row) => (
        <HStack gap={2}>
          {canManage ? (
            <Button
              variant="ghost"
              size="sm"
              label="Sửa"
              aria-label={`Sửa chương trình ${row.name}`}
              onClick={() => openEdit(row)}
            />
          ) : null}
          <Button
            variant="ghost"
            size="sm"
            label="Môn học"
            aria-label={`Quản lý môn học của ${row.name}`}
            onClick={() => setExpandedId((current) => (current === row.id ? null : row.id))}
          />
          {canManage ? (
            <Button
              variant="ghost"
              size="sm"
              label="Đổi trạng thái"
              aria-label={`${row.isActive ? MSG_ACADEMIC.CURRICULUM_INACTIVE : MSG_ACADEMIC.CURRICULUM_ACTIVE} chương trình ${row.name}`}
              isLoading={statusMutation.isPending}
              onClick={() => setPendingStatus(row)}
            />
          ) : null}
        </HStack>
      ),
    },
  ];

  const subjectColumns: TableColumn<CurriculumSubjectRow>[] = [
    {
      key: 'sequenceNo',
      header: MSG_ACADEMIC.CURRICULUM_SEQUENCE,
      width: pixel(100),
      renderCell: (row) => row.sequenceNo,
    },
    {
      key: 'subjectCode',
      header: MSG_ACADEMIC.SUBJECT_CODE,
      width: pixel(140),
      renderCell: (row) => row.subjectCode,
    },
    {
      key: 'subjectName',
      header: MSG_ACADEMIC.SUBJECT_NAME,
      width: proportional(1, { minWidth: 180 }),
      renderCell: (row) => row.subjectName,
    },
    {
      key: 'requiredSessions',
      header: MSG_ACADEMIC.CURRICULUM_REQUIRED_SESSIONS,
      width: pixel(160),
      renderCell: (row) => row.requiredSessions,
    },
    {
      key: 'sessionMinutes',
      header: MSG_ACADEMIC.CURRICULUM_SESSION_MINUTES,
      width: pixel(180),
      renderCell: (row) => row.sessionMinutes,
    },
    {
      key: 'isRequired',
      header: MSG_ACADEMIC.CURRICULUM_IS_REQUIRED,
      width: pixel(140),
      renderCell: (row) =>
        row.isRequired ? (
          <Badge variant="success" label="Bắt buộc" />
        ) : (
          <Badge variant="neutral" label="Tự chọn" />
        ),
    },
    {
      key: 'actions',
      header: 'Thao tác',
      width: pixel(140),
      renderCell: (row) => (
        <Button
          variant="ghost"
          size="sm"
          label="Bỏ môn"
          aria-label={`Bỏ môn ${row.subjectName}`}
          isDisabled={!canManage}
          isLoading={removeMutation.isPending}
          onClick={() => setPendingRemove(row)}
        />
      ),
    },
  ];

  const listError = listQuery.isError ? academicCatalogErrorMessage(listQuery.error) : null;
  const detailError = subjectsDetailQuery.isError
    ? academicCatalogErrorMessage(subjectsDetailQuery.error)
    : null;

  const applySearch = () => setKeyword(keywordInput);

  return (
    <Stack direction="vertical" gap={4}>
      <PageHeader
        title={MSG_ACADEMIC.CURRICULUM_TITLE}
        subtitle={MSG_ACADEMIC.CURRICULUM_DESCRIPTION}
        extra={
          <HStack gap={2} wrap="wrap">
            <TextInput
              type="search"
              label={MSG_ACADEMIC.SEARCH_LABEL}
              isLabelHidden
              hasClear
              placeholder={MSG_ACADEMIC.CURRICULUM_SEARCH}
              value={keywordInput}
              onChange={(value) => {
                setKeywordInput(value);
                if (value === '') setKeyword('');
              }}
              onEnter={applySearch}
            />
            <Button variant="secondary" label={MSG_S4.SEARCH} onClick={applySearch} />
            {canManage ? (
              <Button variant="primary" label={MSG_ACADEMIC.CURRICULUM_CREATE} onClick={openCreate} />
            ) : null}
          </HStack>
        }
      />

      {!canView ? (
        <ForbiddenNotice />
      ) : actionError ? (
        <Banner status="error" title={actionError} collapsible={false} role="alert" />
      ) : listQuery.isError ? (
        <Banner
          status="error"
          title={MSG_ACADEMIC.LOAD_ERROR}
          description={listError !== MSG_ACADEMIC.LOAD_ERROR ? listError ?? undefined : undefined}
          collapsible={false}
          role="alert"
          endContent={
            <Button variant="secondary" size="sm" label={MSG_S4.RETRY} onClick={() => void listQuery.refetch()} />
          }
        />
      ) : listQuery.isPending ? (
        <PageLoading />
      ) : (
        <Stack direction="vertical" gap={3}>
          <Table<CurriculumRow>
            data={(listQuery.data?.items ?? []) as CurriculumRow[]}
            columns={columns}
            idKey="id"
            hasHover
            textOverflow="truncate"
            emptyState={
              <EmptyState
                description={
                  keyword ? MSG_ACADEMIC.CURRICULUM_EMPTY_FILTERED : MSG_ACADEMIC.CURRICULUM_EMPTY
                }
                action={
                  keyword
                    ? {
                        label: MSG_ACADEMIC.CLEAR_FILTER,
                        onClick: () => {
                          setKeyword('');
                          setKeywordInput('');
                        },
                      }
                    : canManage
                      ? { label: MSG_ACADEMIC.CURRICULUM_CREATE, onClick: openCreate }
                      : undefined
                }
                compact
              />
            }
          />

          {expandedId ? (
            <Stack direction="vertical" gap={3}>
              <HStack justify="between" align="center">
                <Text weight="semibold">{MSG_ACADEMIC.CURRICULUM_SUBJECTS}</Text>
                {canManage ? (
                  <Button
                    variant="secondary"
                    size="sm"
                    label={MSG_ACADEMIC.CURRICULUM_ADD_SUBJECT}
                    onClick={() => {
                      setAddError(null);
                      setAddOpen(true);
                    }}
                  />
                ) : null}
              </HStack>
              {detailError ? (
                <Banner status="error" title={detailError} collapsible={false} role="alert" />
              ) : subjectsDetailQuery.isPending ? (
                <PageLoading />
              ) : (
                <Table<CurriculumSubjectRow>
                  data={(subjectsDetailQuery.data ?? []) as CurriculumSubjectRow[]}
                  columns={subjectColumns}
                  idKey="subjectId"
                  hasHover
                  textOverflow="truncate"
                  emptyState={
                    <EmptyState description={MSG_ACADEMIC.CURRICULUM_SUBJECT_EMPTY} compact />
                  }
                />
              )}
            </Stack>
          ) : null}
        </Stack>
      )}

      <CurriculumFormModal
        open={formOpen}
        curriculum={editing}
        submitting={createMutation.isPending || updateMutation.isPending}
        error={formError}
        onCancel={closeForm}
        onSubmit={(payload) => void handleSubmit(payload)}
      />

      <CurriculumSubjectFormModal
        open={addOpen}
        curriculumId={expandedId}
        subjects={subjectsQuery.data ?? []}
        submitting={addMutation.isPending}
        error={addError}
        onCancel={() => {
          setAddOpen(false);
          setAddError(null);
        }}
        onSubmit={(payload) => void handleAddSubject(payload)}
      />

      <AlertDialog
        isOpen={pendingStatus !== null}
        onOpenChange={(open) => {
          if (!open) setPendingStatus(null);
        }}
        title={
          pendingStatus?.isActive
            ? MSG_ACADEMIC.CURRICULUM_DEACTIVATE_TITLE
            : MSG_ACADEMIC.CURRICULUM_ACTIVATE_TITLE
        }
        description={
          pendingStatus
            ? `${pendingStatus.name}: ${
                pendingStatus.isActive
                  ? MSG_ACADEMIC.CURRICULUM_DEACTIVATE_CONFIRM
                  : MSG_ACADEMIC.CURRICULUM_ACTIVATE_CONFIRM
              }`
            : ''
        }
        cancelLabel={MSG_ACADEMIC.CANCEL}
        actionLabel={
          pendingStatus?.isActive
            ? MSG_ACADEMIC.CURRICULUM_INACTIVE
            : MSG_ACADEMIC.CURRICULUM_ACTIVATE
        }
        actionVariant="primary"
        isActionLoading={statusMutation.isPending}
        onAction={() => {
          if (!pendingStatus) return;
          void handleStatus(pendingStatus).finally(() => setPendingStatus(null));
        }}
      />

      <AlertDialog
        isOpen={pendingRemove !== null}
        onOpenChange={(open) => {
          if (!open) setPendingRemove(null);
        }}
        title={MSG_ACADEMIC.CURRICULUM_REMOVE_CONFIRM}
        description={
          pendingRemove
            ? `Môn "${pendingRemove.subjectName}" sẽ bị bỏ khỏi chương trình đang mở.`
            : ''
        }
        cancelLabel={MSG_ACADEMIC.CANCEL}
        actionLabel="Bỏ môn"
        actionVariant="destructive"
        isActionLoading={removeMutation.isPending}
        onAction={() => {
          if (!pendingRemove) return;
          void handleRemoveSubject(pendingRemove.subjectId).finally(() => setPendingRemove(null));
        }}
      />
    </Stack>
  );
}

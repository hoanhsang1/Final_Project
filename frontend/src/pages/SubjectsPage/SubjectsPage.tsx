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
  checkSubjectCode,
  createSubject,
  fetchSubjects,
  setSubjectActive,
  updateSubject,
} from '../../features/academic/academicCatalogApi';
import { MSG_ACADEMIC } from '../../features/academic/academicCatalogMessages';
import type { Subject, SubjectPayload } from '../../features/academic/types';
import { hasAnyPermissionWithAliases, isOwnerRole } from '../../features/auth/permissions';
import { MSG_S4 } from '../../features/sprint4/sprint4Messages';
import { useNotify } from '../../hooks/useNotify';
import { useAuthStore } from '../../stores/authStore';
import SubjectFormModal from './SubjectFormModal';

type SubjectRow = Subject & Record<string, unknown>;

/** Màn danh mục môn học (`/dao-tao/mon-hoc`) — 5 trạng thái như các trang Sprint 4. */
export default function SubjectsPage() {
  const notify = useNotify();
  const queryClient = useQueryClient();
  const permissions = useAuthStore((s) => s.permissions);
  const backendRoles = useAuthStore((s) => s.backendRoles);
  const isOwner = isOwnerRole(backendRoles);
  const canView =
    isOwner || hasAnyPermissionWithAliases(permissions, ['subject.view', 'subject.manage']);
  const canManage =
    isOwner || hasAnyPermissionWithAliases(permissions, ['subject.manage']);

  const [keywordInput, setKeywordInput] = useState('');
  const [keyword, setKeyword] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Subject | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  // Đổi trạng thái đổi quyền dùng môn ở mọi màn hình khác → xác nhận trước.
  const [pendingStatus, setPendingStatus] = useState<Subject | null>(null);

  const listQuery = useQuery({
    queryKey: ['subjects', { keyword }],
    queryFn: () => fetchSubjects({ q: keyword || undefined, includeInactive: true }),
    enabled: canView,
  });

  const invalidate = () => {
    void queryClient.invalidateQueries({ queryKey: ['subjects'] });
  };

  // Bọc lại để React Query không truyền thêm `context` vào hàm API (test contract
  // và các caller khác đều mong hàm chỉ nhận đúng payload).
  const createMutation = useMutation({
    mutationFn: (payload: SubjectPayload) => createSubject(payload),
    onSuccess: invalidate,
  });
  const updateMutation = useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: SubjectPayload }) =>
      updateSubject(id, payload),
    onSuccess: invalidate,
  });
  const statusMutation = useMutation({
    mutationFn: ({ id, active }: { id: string; active: boolean }) => setSubjectActive(id, active),
    onSuccess: invalidate,
  });

  const openCreate = () => {
    setEditing(null);
    setFormError(null);
    setFormOpen(true);
  };

  const openEdit = (subject: Subject) => {
    setEditing(subject);
    setFormError(null);
    setFormOpen(true);
  };

  const closeForm = () => {
    setFormOpen(false);
    setEditing(null);
    setFormError(null);
  };

  const handleSubmit = async (payload: SubjectPayload) => {
    setFormError(null);
    try {
      if (editing) {
        await updateMutation.mutateAsync({ id: editing.id, payload });
        notify.success(MSG_ACADEMIC.SUBJECT_SAVED);
      } else {
        // Mã môn là khoá nghiệp vụ — kiểm tra trước khi gọi create để báo ngay
        // tại form thay vì để BE trả 409 chung chung.
        const check = await checkSubjectCode(payload.code, undefined);
        if (!check.available) {
          setFormError(MSG_ACADEMIC.SUBJECT_CODE_BUSY);
          return;
        }
        await createMutation.mutateAsync(payload);
        notify.success(MSG_ACADEMIC.SUBJECT_SAVED);
      }
      closeForm();
    } catch (error) {
      setFormError(academicCatalogErrorMessage(error));
    }
  };

  const handleStatus = async (subject: Subject) => {
    setActionError(null);
    try {
      await statusMutation.mutateAsync({ id: subject.id, active: !subject.active });
      notify.success(MSG_ACADEMIC.SUBJECT_STATUS_SAVED);
    } catch (error) {
      const message = academicCatalogErrorMessage(error);
      setActionError(message);
      notify.error(message);
    }
  };

  const listError = listQuery.isError ? academicCatalogErrorMessage(listQuery.error) : null;

  const columns: TableColumn<SubjectRow>[] = [
    {
      key: 'code',
      header: MSG_ACADEMIC.SUBJECT_CODE,
      width: pixel(140),
      renderCell: (row) => row.code,
    },
    {
      key: 'name',
      header: MSG_ACADEMIC.SUBJECT_NAME,
      width: proportional(1, { minWidth: 180 }),
      renderCell: (row) => row.name,
    },
    {
      key: 'categoryName',
      header: 'Phân loại',
      width: pixel(160),
      renderCell: (row) => row.categoryName || '—',
    },
    {
      key: 'roomRequirement',
      header: MSG_ACADEMIC.SUBJECT_ROOM_REQUIREMENT,
      width: pixel(180),
      renderCell: (row) =>
        row.roomRequirement === 'COMPUTER'
          ? MSG_ACADEMIC.SUBJECT_ROOM_COMPUTER
          : MSG_ACADEMIC.SUBJECT_ROOM_ANY,
    },
    {
      key: 'active',
      header: 'Trạng thái',
      width: pixel(130),
      renderCell: (row) => (
        <Badge variant={row.active ? 'success' : 'neutral'} label={row.active ? MSG_ACADEMIC.SUBJECT_ACTIVE : MSG_ACADEMIC.SUBJECT_INACTIVE} />
      ),
    },
    {
      key: 'actions',
      header: 'Thao tác',
      width: pixel(180),
      renderCell: (row) => (
        <HStack gap={2}>
          {canManage ? (
            <Button
              variant="ghost"
              size="sm"
              label="Sửa"
              aria-label={`Sửa môn học ${row.name}`}
              onClick={() => openEdit(row)}
            />
          ) : null}
          {canManage ? (
            <Button
              variant="ghost"
              size="sm"
              label="Đổi trạng thái"
              aria-label={`${row.active ? MSG_ACADEMIC.SUBJECT_DEACTIVATE : MSG_ACADEMIC.SUBJECT_ACTIVATE} môn học ${row.name}`}
              isLoading={statusMutation.isPending}
              onClick={() => setPendingStatus(row)}
            />
          ) : null}
        </HStack>
      ),
    },
  ];

  const applySearch = () => {
    setKeyword(keywordInput);
  };

  return (
    <Stack direction="vertical" gap={4}>
      <PageHeader
        title={MSG_ACADEMIC.SUBJECT_TITLE}
        subtitle={MSG_ACADEMIC.SUBJECT_DESCRIPTION}
        extra={
          <HStack gap={2} wrap="wrap">
            <TextInput
              type="search"
              label={MSG_ACADEMIC.SEARCH_LABEL}
              isLabelHidden
              hasClear
              placeholder={MSG_ACADEMIC.SUBJECT_SEARCH}
              value={keywordInput}
              onChange={(value) => {
                setKeywordInput(value);
                if (value === '') setKeyword('');
              }}
              onEnter={applySearch}
            />
            <Button variant="secondary" label={MSG_S4.SEARCH} onClick={applySearch} />
            {canManage ? (
              <Button variant="primary" label={MSG_ACADEMIC.SUBJECT_CREATE} onClick={openCreate} />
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
        <Table<SubjectRow>
          data={(listQuery.data ?? []) as SubjectRow[]}
          columns={columns}
          idKey="id"
          hasHover
          textOverflow="truncate"
          emptyState={
            <EmptyState
              description={
                keyword ? MSG_ACADEMIC.SUBJECT_EMPTY_FILTERED : MSG_ACADEMIC.SUBJECT_EMPTY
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
                    ? { label: MSG_ACADEMIC.SUBJECT_CREATE_FIRST, onClick: openCreate }
                    : undefined
              }
              compact
            />
          }
        />
      )}

      <SubjectFormModal
        open={formOpen}
        subject={editing}
        submitting={createMutation.isPending || updateMutation.isPending}
        error={formError}
        onCancel={closeForm}
        onSubmit={(payload) => void handleSubmit(payload)}
      />

      <AlertDialog
        isOpen={pendingStatus !== null}
        onOpenChange={(open) => {
          if (!open) setPendingStatus(null);
        }}
        title={pendingStatus?.active ? 'Vô hiệu hoá môn học?' : 'Kích hoạt lại môn học?'}
        description={
          pendingStatus
            ? pendingStatus.active
              ? `Môn "${pendingStatus.name}" sẽ bị vô hiệu hoá và không còn dùng được ở các màn hình khác.`
              : `Môn "${pendingStatus.name}" sẽ được kích hoạt lại.`
            : ''
        }
        cancelLabel={MSG_ACADEMIC.CANCEL}
        actionLabel={pendingStatus?.active ? MSG_ACADEMIC.SUBJECT_DEACTIVATE : MSG_ACADEMIC.SUBJECT_ACTIVATE}
        actionVariant={pendingStatus?.active ? 'destructive' : 'primary'}
        isActionLoading={statusMutation.isPending}
        onAction={() => {
          if (!pendingStatus) return;
          void handleStatus(pendingStatus).finally(() => setPendingStatus(null));
        }}
      />
    </Stack>
  );
}

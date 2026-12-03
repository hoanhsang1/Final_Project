import {
  Banner,
  Button,
  Dialog,
  DialogHeader,
  HStack,
  NumberInput,
  Selector,
  VStack,
} from '@astryxdesign/core';
import type { FormEvent } from 'react';
import { useEffect } from 'react';
import { MSG_CLASS_SUBJECT } from '../../features/academic/classSubjectMessages';
import type { ClassSubject, Subject } from '../../features/academic/types';
import { useFormState } from '../../hooks/useFormState';

export type ClassSubjectFormValues = {
  subjectId: string | null;
  plannedSessions: number | null;
  sessionMinutes: number | null;
  sessionsPerWeek: number | null;
  stageNo: number | null;
};

interface ClassSubjectFormModalProps {
  open: boolean;
  /** `null` = thêm mới; có giá trị = sửa dòng đó. */
  row: ClassSubject | null;
  subjects: Subject[];
  submitting: boolean;
  error?: string | null;
  onCancel: () => void;
  onSubmit: (values: ClassSubjectFormValues) => void;
}

const DEFAULTS: ClassSubjectFormValues = {
  subjectId: null,
  plannedSessions: 30,
  sessionMinutes: 45,
  sessionsPerWeek: 2,
  stageNo: 1,
};

/** Dialog thêm/sửa một môn của lớp. Không tự gọi API — page quyết định create/update. */
export default function ClassSubjectFormModal({
  open,
  row,
  subjects,
  submitting,
  error,
  onCancel,
  onSubmit,
}: ClassSubjectFormModalProps) {
  const form = useFormState<ClassSubjectFormValues>(DEFAULTS, {
    subjectId: (value) => (value ? undefined : MSG_CLASS_SUBJECT.REQUIRED_SUBJECT),
    plannedSessions: (value) =>
      value !== null && value > 0 ? undefined : MSG_CLASS_SUBJECT.REQUIRED_PLANNED,
    sessionMinutes: (value) =>
      value !== null && value > 0 ? undefined : MSG_CLASS_SUBJECT.REQUIRED_MINUTES,
    sessionsPerWeek: (value) =>
      value === null || value > 0 ? undefined : MSG_CLASS_SUBJECT.INVALID_SESSIONS_WEEK,
    stageNo: (value) => (value === null || value > 0 ? undefined : MSG_CLASS_SUBJECT.INVALID_STAGE),
  });
  const resetForm = form.reset;

  useEffect(() => {
    if (!open) return;
    resetForm(
      row
        ? {
            subjectId: row.subjectId,
            plannedSessions: row.plannedSessions ?? DEFAULTS.plannedSessions,
            sessionMinutes: row.sessionMinutes ?? DEFAULTS.sessionMinutes,
            sessionsPerWeek: row.sessionsPerWeek ?? DEFAULTS.sessionsPerWeek,
            stageNo: row.stageNo ?? DEFAULTS.stageNo,
          }
        : undefined,
    );
  }, [open, row, resetForm]);

  const subjectOptions = subjects
    .filter((subject) => subject.active || subject.id === row?.subjectId)
    .map((subject) => ({ value: subject.id, label: `${subject.code} — ${subject.name}` }));

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!form.validate()) return;
    onSubmit(form.values);
  };

  return (
    <Dialog
      isOpen={open}
      onOpenChange={(next) => {
        if (!next) onCancel();
      }}
      purpose="form"
      width={560}
    >
      <DialogHeader
        title={row ? MSG_CLASS_SUBJECT.EDIT_SUBJECT : MSG_CLASS_SUBJECT.ADD}
        onOpenChange={(next) => {
          if (!next) onCancel();
        }}
      />

      <form noValidate onSubmit={handleSubmit} style={{ marginTop: 'var(--spacing-4)' }}>
        <VStack gap={4}>
          {error ? <Banner status="error" title={error} collapsible={false} role="alert" /> : null}

          <Selector
            label={MSG_CLASS_SUBJECT.SUBJECT_LABEL}
            options={subjectOptions}
            value={form.values.subjectId ?? undefined}
            isDisabled={submitting || row !== null}
            onChange={(value) => form.setValue('subjectId', value)}
          />
          {form.errorOf('subjectId') ? (
            <Banner
              status="error"
              title={form.errorOf('subjectId')}
              collapsible={false}
              role="alert"
            />
          ) : null}

          <HStack gap={3} wrap="wrap">
            <NumberInput
              label={MSG_CLASS_SUBJECT.PLANNED_SESSIONS}
              value={form.values.plannedSessions}
              onChange={(value) => form.setValue('plannedSessions', value)}
              min={1}
              isIntegerOnly
              isDisabled={submitting}
            />
            <NumberInput
              label={MSG_CLASS_SUBJECT.MINUTES}
              value={form.values.sessionMinutes}
              onChange={(value) => form.setValue('sessionMinutes', value)}
              min={1}
              isIntegerOnly
              isDisabled={submitting}
            />
            <NumberInput
              label={MSG_CLASS_SUBJECT.SESSIONS_WEEK}
              value={form.values.sessionsPerWeek}
              onChange={(value) => form.setValue('sessionsPerWeek', value)}
              min={1}
              isIntegerOnly
              isDisabled={submitting}
            />
            <NumberInput
              label={MSG_CLASS_SUBJECT.STAGE}
              value={form.values.stageNo}
              onChange={(value) => form.setValue('stageNo', value)}
              min={1}
              isIntegerOnly
              isDisabled={submitting}
            />
          </HStack>

          <HStack justify="end" gap={2}>
            <Button
              variant="secondary"
              size="lg"
              label={MSG_CLASS_SUBJECT.CANCEL}
              onClick={onCancel}
            />
            <Button
              type="submit"
              variant="primary"
              size="lg"
              label={MSG_CLASS_SUBJECT.SAVE}
              isLoading={submitting}
            />
          </HStack>
        </VStack>
      </form>
    </Dialog>
  );
}

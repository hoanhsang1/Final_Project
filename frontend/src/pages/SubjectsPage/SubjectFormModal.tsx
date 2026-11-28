import {
  Banner,
  Button,
  Dialog,
  DialogHeader,
  HStack,
  Selector,
  TextArea,
  TextInput,
  VStack,
} from '@astryxdesign/core';
import type { FormEvent } from 'react';
import { useEffect } from 'react';
import { MSG_ACADEMIC } from '../../features/academic/academicCatalogMessages';
import type { RoomRequirement, Subject, SubjectPayload } from '../../features/academic/types';
import { useFormState } from '../../hooks/useFormState';

type SubjectFormValues = {
  code: string;
  name: string;
  description: string;
  roomRequirement: RoomRequirement;
};

const ROOM_OPTIONS: { value: RoomRequirement; label: string }[] = [
  { value: 'ANY', label: MSG_ACADEMIC.SUBJECT_ROOM_ANY },
  { value: 'COMPUTER', label: MSG_ACADEMIC.SUBJECT_ROOM_COMPUTER },
];

interface SubjectFormModalProps {
  open: boolean;
  subject: Subject | null;
  submitting: boolean;
  error?: string | null;
  onCancel: () => void;
  onSubmit: (payload: SubjectPayload) => void;
}

/** Modal tạo/sửa môn học — `POST /subjects`, `PUT /subjects/{id}`. */
export default function SubjectFormModal({
  open,
  subject,
  submitting,
  error,
  onCancel,
  onSubmit,
}: SubjectFormModalProps) {
  const form = useFormState<SubjectFormValues>(
    { code: '', name: '', description: '', roomRequirement: 'ANY' },
    {
      code: (value) => (value.trim() ? undefined : 'Vui lòng nhập mã môn học'),
      name: (value) => (value.trim() ? undefined : 'Vui lòng nhập tên môn học'),
    },
  );
  const resetForm = form.reset;

  useEffect(() => {
    if (!open) return;
    resetForm(
      subject
        ? {
            code: subject.code,
            name: subject.name,
            description: subject.description ?? '',
            roomRequirement: subject.roomRequirement,
          }
        : undefined,
    );
  }, [open, subject, resetForm]);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!form.validate()) return;
    onSubmit({
      code: form.values.code.trim(),
      name: form.values.name.trim(),
      description: form.values.description.trim() || null,
      categoryId: subject?.categoryId ?? null,
      roomRequirement: form.values.roomRequirement,
      confirm: false,
    });
  };

  return (
    <Dialog
      isOpen={open}
      onOpenChange={(next) => {
        if (!next) onCancel();
      }}
      purpose="form"
      width={520}
    >
      <DialogHeader
        title={subject ? MSG_ACADEMIC.SUBJECT_EDIT : MSG_ACADEMIC.SUBJECT_CREATE}
        onOpenChange={(next) => {
          if (!next) onCancel();
        }}
      />

      <form noValidate onSubmit={handleSubmit} style={{ marginTop: 'var(--spacing-4)' }}>
        <VStack gap={4}>
          {error ? (
            <Banner status="error" title={error} collapsible={false} role="alert" />
          ) : null}

          <TextInput
            label={MSG_ACADEMIC.SUBJECT_CODE}
            value={form.values.code}
            onChange={(value) => form.setValue('code', value)}
            autoComplete="off"
            isDisabled={submitting}
            status={form.errorOf('code') ? { type: 'error', message: form.errorOf('code') } : undefined}
          />
          <TextInput
            label={MSG_ACADEMIC.SUBJECT_NAME}
            value={form.values.name}
            onChange={(value) => form.setValue('name', value)}
            autoComplete="off"
            isDisabled={submitting}
            status={form.errorOf('name') ? { type: 'error', message: form.errorOf('name') } : undefined}
          />
          <TextArea
            label={MSG_ACADEMIC.SUBJECT_DESCRIPTION_FIELD}
            value={form.values.description}
            onChange={(value) => form.setValue('description', value)}
            rows={3}
            isDisabled={submitting}
          />
          <Selector
            label={MSG_ACADEMIC.SUBJECT_ROOM_REQUIREMENT}
            options={ROOM_OPTIONS}
            value={form.values.roomRequirement}
            isDisabled={submitting}
            onChange={(value) =>
              form.setValue('roomRequirement', value as RoomRequirement)
            }
          />

          <HStack justify="end" gap={2}>
            <Button variant="secondary" size="lg" label={MSG_ACADEMIC.CANCEL} onClick={onCancel} />
            <Button
              type="submit"
              variant="primary"
              size="lg"
              label={MSG_ACADEMIC.SAVE}
              isLoading={submitting}
            />
          </HStack>
        </VStack>
      </form>
    </Dialog>
  );
}

import {
  Banner,
  Button,
  Dialog,
  DialogHeader,
  HStack,
  Selector,
  TextInput,
  VStack,
} from '@astryxdesign/core';
import type { FormEvent } from 'react';
import { useEffect } from 'react';
import { MSG_ACADEMIC } from '../../features/academic/academicCatalogMessages';
import type { CurriculumSubjectPayload, Subject } from '../../features/academic/types';
import { useFormState } from '../../hooks/useFormState';

type SubjectFormValues = {
  subjectId: string;
  sequenceNo: string;
  requiredSessions: string;
  sessionMinutes: string;
};

interface CurriculumSubjectFormModalProps {
  open: boolean;
  curriculumId: string | null;
  subjects: Subject[];
  submitting: boolean;
  error?: string | null;
  onCancel: () => void;
  onSubmit: (payload: CurriculumSubjectPayload) => void;
}

/** Thêm một môn vào CTĐT: thứ tự, số tiết bắt buộc, thời lượng tiết. */
export default function CurriculumSubjectFormModal({
  open,
  curriculumId,
  subjects,
  submitting,
  error,
  onCancel,
  onSubmit,
}: CurriculumSubjectFormModalProps) {
  const form = useFormState<SubjectFormValues>(
    { subjectId: '', sequenceNo: '1', requiredSessions: '20', sessionMinutes: '45' },
    {
      subjectId: (value) => (value ? undefined : 'Vui lòng chọn môn học'),
      sequenceNo: (value) => (Number(value) > 0 ? undefined : 'Thứ tự phải lớn hơn 0'),
      requiredSessions: (value) =>
        Number(value) > 0 ? undefined : 'Số tiết phải lớn hơn 0',
      sessionMinutes: (value) =>
        Number(value) > 0 ? undefined : 'Thời lượng tiết phải lớn hơn 0',
    },
  );
  const resetForm = form.reset;

  useEffect(() => {
    if (open) resetForm();
  }, [open, curriculumId, resetForm]);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!form.validate()) return;
    onSubmit({
      subjectId: form.values.subjectId,
      sequenceNo: Number(form.values.sequenceNo),
      requiredSessions: Number(form.values.requiredSessions),
      sessionMinutes: Number(form.values.sessionMinutes),
      isRequired: true,
      prerequisiteSubjectIds: [],
    });
  };

  const options = subjects.map((subject) => ({
    value: subject.id,
    label: `${subject.code} — ${subject.name}`,
  }));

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
        title={MSG_ACADEMIC.CURRICULUM_ADD_SUBJECT}
        onOpenChange={(next) => {
          if (!next) onCancel();
        }}
      />

      <form noValidate onSubmit={handleSubmit} style={{ marginTop: 'var(--spacing-4)' }}>
        <VStack gap={4}>
          {error ? (
            <Banner status="error" title={error} collapsible={false} role="alert" />
          ) : null}

          <Selector
            label="Môn học"
            options={options}
            value={form.values.subjectId || null}
            hasClear
            isDisabled={submitting}
            onChange={(value) => form.setValue('subjectId', value ?? '')}
            status={
              form.errorOf('subjectId')
                ? { type: 'error', message: form.errorOf('subjectId') }
                : undefined
            }
          />
          <HStack gap={4}>
            <TextInput
              label={MSG_ACADEMIC.CURRICULUM_SEQUENCE}
              inputMode="numeric"
              value={form.values.sequenceNo}
              onChange={(value) => form.setValue('sequenceNo', value)}
              isDisabled={submitting}
              status={
                form.errorOf('sequenceNo')
                  ? { type: 'error', message: form.errorOf('sequenceNo') }
                  : undefined
              }
            />
            <TextInput
              label={MSG_ACADEMIC.CURRICULUM_REQUIRED_SESSIONS}
              inputMode="numeric"
              value={form.values.requiredSessions}
              onChange={(value) => form.setValue('requiredSessions', value)}
              isDisabled={submitting}
              status={
                form.errorOf('requiredSessions')
                  ? { type: 'error', message: form.errorOf('requiredSessions') }
                  : undefined
              }
            />
            <TextInput
              label={MSG_ACADEMIC.CURRICULUM_SESSION_MINUTES}
              inputMode="numeric"
              value={form.values.sessionMinutes}
              onChange={(value) => form.setValue('sessionMinutes', value)}
              isDisabled={submitting}
              status={
                form.errorOf('sessionMinutes')
                  ? { type: 'error', message: form.errorOf('sessionMinutes') }
                  : undefined
              }
            />
          </HStack>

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

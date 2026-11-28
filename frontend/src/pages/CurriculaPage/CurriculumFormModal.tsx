import {
  Banner,
  Button,
  Dialog,
  DialogHeader,
  HStack,
  TextArea,
  TextInput,
  VStack,
} from '@astryxdesign/core';
import type { FormEvent } from 'react';
import { useEffect } from 'react';
import { MSG_ACADEMIC } from '../../features/academic/academicCatalogMessages';
import type {
  Curriculum,
  CurriculumPayload,
  CurriculumUpdatePayload,
} from '../../features/academic/types';
import { useFormState } from '../../hooks/useFormState';

type CurriculumFormValues = {
  code: string;
  name: string;
  description: string;
  gradeLevel: string;
  majorCode: string;
};

interface CurriculumFormModalProps {
  open: boolean;
  curriculum: Curriculum | null;
  submitting: boolean;
  error?: string | null;
  onCancel: () => void;
  onSubmit: (payload: CurriculumPayload | CurriculumUpdatePayload) => void;
}

/** Modal tạo/sửa chương trình đào tạo — bản sửa luôn gửi `version` hiện tại. */
export default function CurriculumFormModal({
  open,
  curriculum,
  submitting,
  error,
  onCancel,
  onSubmit,
}: CurriculumFormModalProps) {
  const form = useFormState<CurriculumFormValues>(
    { code: '', name: '', description: '', gradeLevel: '', majorCode: '' },
    {
      code: (value) => (value.trim() ? undefined : 'Vui lòng nhập mã chương trình'),
      name: (value) => (value.trim() ? undefined : 'Vui lòng nhập tên chương trình'),
    },
  );
  const resetForm = form.reset;

  useEffect(() => {
    if (!open) return;
    resetForm(
      curriculum
        ? {
            code: curriculum.code,
            name: curriculum.name,
            description: curriculum.description ?? '',
            gradeLevel: curriculum.gradeLevel ?? '',
            majorCode: curriculum.majorCode ?? '',
          }
        : undefined,
    );
  }, [open, curriculum, resetForm]);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!form.validate()) return;
    const base = {
      code: form.values.code.trim(),
      name: form.values.name.trim(),
      description: form.values.description.trim() || null,
      gradeLevel: form.values.gradeLevel.trim() || null,
      majorCode: form.values.majorCode.trim() || null,
    };
    onSubmit(curriculum ? { ...base, version: curriculum.version } : base);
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
        title={curriculum ? MSG_ACADEMIC.CURRICULUM_EDIT : MSG_ACADEMIC.CURRICULUM_CREATE}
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
            label={MSG_ACADEMIC.CURRICULUM_CODE}
            value={form.values.code}
            onChange={(value) => form.setValue('code', value)}
            isDisabled={submitting}
            status={form.errorOf('code') ? { type: 'error', message: form.errorOf('code') } : undefined}
          />
          <TextInput
            label={MSG_ACADEMIC.CURRICULUM_NAME}
            value={form.values.name}
            onChange={(value) => form.setValue('name', value)}
            isDisabled={submitting}
            status={form.errorOf('name') ? { type: 'error', message: form.errorOf('name') } : undefined}
          />
          <TextArea
            label={MSG_ACADEMIC.CURRICULUM_DESCRIPTION_FIELD}
            value={form.values.description}
            onChange={(value) => form.setValue('description', value)}
            rows={3}
            isDisabled={submitting}
          />
          <HStack gap={4}>
            <TextInput
              label={MSG_ACADEMIC.CURRICULUM_GRADE}
              value={form.values.gradeLevel}
              onChange={(value) => form.setValue('gradeLevel', value)}
              isDisabled={submitting}
            />
            <TextInput
              label={MSG_ACADEMIC.CURRICULUM_MAJOR}
              value={form.values.majorCode}
              onChange={(value) => form.setValue('majorCode', value)}
              isDisabled={submitting}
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

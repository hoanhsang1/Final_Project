import {
  Badge,
  Banner,
  Button,
  Dialog,
  DialogHeader,
  HStack,
  Selector,
  Text,
  TextInput,
  VStack,
} from '@astryxdesign/core';
import { useMutation } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import {
  MSG_APPROVAL,
  approvalErrorMessage,
  approvalStatusLabel,
  approvalStepLabel,
  approveClassCancel,
  approveClassClose,
  approveResignation,
  approveTransferStep,
  classKindLabel,
  rejectClassCancel,
  rejectClassClose,
  rejectResignation,
  rejectTransferStep,
} from '../../features/approval/approvalApi';
import type {
  ClassLifecycleItem,
  ResignationRequestItem,
  TransferRequestItem,
} from '../../features/approval/approvalApi';
import { formatDateTime } from '../../features/sprint4/labels';
import { useNotify } from '../../hooks/useNotify';

export type DecisionTarget =
  | { kind: 'transfer'; item: TransferRequestItem }
  | { kind: 'resignation'; item: ResignationRequestItem }
  | { kind: 'class'; item: ClassLifecycleItem };

interface ApprovalDecisionDialogProps {
  target: DecisionTarget | null;
  onClose: () => void;
  onDecided: () => void;
}

const STEP_BADGE: Record<string, 'info' | 'success' | 'warning' | 'neutral'> = {
  PENDING: 'warning',
  APPROVED: 'success',
  REJECTED: 'warning',
};

function fieldLine(label: string, value: string | null | undefined) {
  return (
    <HStack gap={3} align="start">
      <Text type="supporting">{label}</Text>
      <Text type="body">{value && value.trim() ? value : MSG_APPROVAL.NO_VALUE}</Text>
    </HStack>
  );
}

/**
 * Dialog xem chi tiết + quyết định một yêu cầu trong hộp duyệt.
 *
 * Quyết định đi theo đúng loại: điều chuyển là **từng bước** (`actionableSteps`),
 * nghỉ việc theo phòng ban, vòng đời lớp là đóng/huỷ. Từ chối **bắt buộc** ghi lý do
 * ở client để không phải chờ một vòng request mới biết thiếu.
 */
export default function ApprovalDecisionDialog({
  target,
  onClose,
  onDecided,
}: ApprovalDecisionDialogProps) {
  const notify = useNotify();
  const [note, setNote] = useState('');
  const [step, setStep] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const transferSteps = target?.kind === 'transfer' ? target.item.actionableSteps : [];

  useEffect(() => {
    setNote('');
    setError(null);
    setStep(transferSteps.length > 0 ? transferSteps[0] : null);
    // Chỉ đặt lại khi đổi yêu cầu đang mở.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [target]);

  const mutation = useMutation({
    mutationFn: async (decision: 'approve' | 'reject') => {
      if (!target) return;
      const trimmed = note.trim();
      if (target.kind === 'transfer') {
        const currentStep = step ?? transferSteps[0];
        if (!currentStep) throw new Error(MSG_APPROVAL.NO_VALUE);
        return decision === 'approve'
          ? approveTransferStep(target.item.id, currentStep, trimmed)
          : rejectTransferStep(target.item.id, currentStep, trimmed);
      }
      if (target.kind === 'resignation') {
        return decision === 'approve'
          ? approveResignation(target.item.departmentId, target.item.id, trimmed)
          : rejectResignation(target.item.departmentId, target.item.id, trimmed);
      }
      if (target.item.kind === 'CANCEL') {
        return decision === 'approve'
          ? approveClassCancel(target.item.classId)
          : rejectClassCancel(target.item.classId, trimmed);
      }
      return decision === 'approve'
        ? approveClassClose(target.item.classId)
        : rejectClassClose(target.item.classId, trimmed);
    },
    onSuccess: () => {
      notify.success(MSG_APPROVAL.DECIDED);
      onClose();
      onDecided();
    },
    onError: (cause) => setError(approvalErrorMessage(cause)),
  });

  const decide = (decision: 'approve' | 'reject') => {
    setError(null);
    if (decision === 'reject' && !note.trim()) {
      setError(MSG_APPROVAL.REJECT_REQUIRED);
      return;
    }
    mutation.mutate(decision);
  };

  const canDecide =
    target !== null &&
    (target.kind !== 'transfer' || transferSteps.length > 0) &&
    (target.kind !== 'resignation' || target.item.status === 'PENDING') &&
    (target.kind !== 'class' || target.item.classStatus !== 'CLOSED');

  return (
    <Dialog
      isOpen={target !== null}
      onOpenChange={(next) => {
        if (!next) onClose();
      }}
      purpose="form"
      width={680}
    >
      <DialogHeader
        title={MSG_APPROVAL.DETAIL_TITLE}
        onOpenChange={(next) => {
          if (!next) onClose();
        }}
      />

      <VStack gap={4} style={{ marginTop: 'var(--spacing-4)' }}>
        {error ? (
          <Banner status="error" title={error} collapsible={false} role="alert" />
        ) : null}

        {target?.kind === 'transfer' ? (
          <>
            {fieldLine(MSG_APPROVAL.COL_PERSON, target.item.fullName ?? target.item.username)}
            {fieldLine(
              MSG_APPROVAL.COL_ROUTE,
              `${target.item.fromDepartmentName ?? MSG_APPROVAL.NO_VALUE} → ${
                target.item.toDepartmentName ?? MSG_APPROVAL.NO_VALUE
              }`,
            )}
            {fieldLine(MSG_APPROVAL.COL_REASON, target.item.reason)}
            {fieldLine(
              MSG_APPROVAL.COL_STATUS,
              approvalStatusLabel(target.item.status),
            )}
            {fieldLine(MSG_APPROVAL.COL_REQUESTED_AT, formatDateTime(target.item.requestedAt))}
            <VStack gap={2}>
              <Text type="label">{MSG_APPROVAL.DETAIL_STEPS}</Text>
              {target.item.steps.length === 0 ? (
                <Text type="supporting">{MSG_APPROVAL.NO_VALUE}</Text>
              ) : (
                target.item.steps.map((s) => (
                  <HStack key={s.step} gap={2} align="center">
                    <Badge variant={STEP_BADGE[s.decision] ?? 'neutral'} label={approvalStepLabel(s.step)} />
                    <Text type="supporting">
                      {`${s.decision === 'PENDING' ? MSG_APPROVAL.STEP_PENDING : s.decision === 'APPROVED' ? MSG_APPROVAL.STEP_APPROVED : MSG_APPROVAL.STEP_REJECTED}${
                        s.decidedByName ? ` · ${s.decidedByName}` : ''
                      }${s.note ? ` · ${s.note}` : ''}`}
                    </Text>
                  </HStack>
                ))
              )}
            </VStack>
            {transferSteps.length > 1 ? (
              <Selector
                label={MSG_APPROVAL.COL_STEPS}
                options={transferSteps.map((s) => ({ value: s, label: approvalStepLabel(s) }))}
                value={step ?? undefined}
                onChange={setStep}
              />
            ) : null}
          </>
        ) : null}

        {target?.kind === 'resignation' ? (
          <>
            {fieldLine(MSG_APPROVAL.COL_PERSON, target.item.fullName ?? target.item.username)}
            {fieldLine(
              'Phòng ban',
              target.item.departmentName ?? target.item.departmentId,
            )}
            {fieldLine(MSG_APPROVAL.COL_REASON, target.item.reason)}
            {fieldLine(MSG_APPROVAL.COL_STATUS, approvalStatusLabel(target.item.status))}
            {fieldLine(MSG_APPROVAL.COL_REQUESTED_AT, formatDateTime(target.item.requestedAt))}
            {target.item.decidedByName
              ? fieldLine('Người quyết định', target.item.decidedByName)
              : null}
            {target.item.decisionNote
              ? fieldLine(MSG_APPROVAL.DETAIL_DECISION, target.item.decisionNote)
              : null}
          </>
        ) : null}

        {target?.kind === 'class' ? (
          <>
            {fieldLine(
              MSG_APPROVAL.COL_CLASS,
              [target.item.classCode, target.item.className].filter(Boolean).join(' — '),
            )}
            {fieldLine(MSG_APPROVAL.COL_KIND, classKindLabel(target.item.kind))}
            {fieldLine(MSG_APPROVAL.COL_SIZE, String(target.item.studentCount))}
            {fieldLine(MSG_APPROVAL.COL_REASON, target.item.reason)}
            {fieldLine(MSG_APPROVAL.COL_REQUESTED_AT, formatDateTime(target.item.requestedAt))}
            {fieldLine('Người gửi', target.item.requesterName)}
          </>
        ) : null}

        {canDecide ? (
          <TextInput
            label={MSG_APPROVAL.DETAIL_DECISION}
            description={MSG_APPROVAL.DETAIL_DECISION_HELP}
            value={note}
            onChange={setNote}
            isDisabled={mutation.isPending}
          />
        ) : null}

        <HStack justify="end" gap={2}>
          <Button variant="secondary" size="lg" label={MSG_APPROVAL.CLOSE} onClick={onClose} />
          {canDecide ? (
            <>
              <Button
                variant="secondary"
                size="lg"
                label={MSG_APPROVAL.REJECT}
                isLoading={mutation.isPending && mutation.variables === 'reject'}
                onClick={() => decide('reject')}
              />
              <Button
                variant="primary"
                size="lg"
                label={MSG_APPROVAL.APPROVE}
                isLoading={mutation.isPending && mutation.variables === 'approve'}
                onClick={() => decide('approve')}
              />
            </>
          ) : null}
        </HStack>
      </VStack>
    </Dialog>
  );
}

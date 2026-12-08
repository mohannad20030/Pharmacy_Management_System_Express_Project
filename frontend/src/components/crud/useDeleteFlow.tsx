import type { UseMutationResult } from '@tanstack/react-query';
import { useState, type ReactNode } from 'react';
import type { MessageResponse } from '../../types/api';
import { conflictMessage } from '../../utils/errors';
import { ConfirmDialog } from '../ui/ConfirmDialog';
import { useToast } from '../ui/Toast';

interface DeleteFlowOptions<T> {
  mutation: UseMutationResult<MessageResponse, Error, number>;
  getId: (record: T) => number;
  getName: (record: T) => string;
  /** "medicine", "supplier"... */
  noun: string;
  /** What deleting does to related records, from the API's documented behaviour. */
  consequence?: (record: T) => ReactNode;
  /** Explanation shown when the API answers 409 (the record is still referenced). */
  conflict?: string;
}

/** Confirmation, request, toast and 409 handling for deleting one record. */
export function useDeleteFlow<T>({ mutation, getId, getName, noun, consequence, conflict }: DeleteFlowOptions<T>) {
  const [target, setTarget] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const toast = useToast();

  const close = () => {
    if (mutation.isPending) return;
    setTarget(null);
    setError(null);
  };

  const confirm = () => {
    if (!target) return;
    setError(null);
    mutation.mutate(getId(target), {
      onSuccess: () => {
        toast.success(`${noun[0]!.toUpperCase()}${noun.slice(1)} deleted`, `${getName(target)} was removed.`);
        setTarget(null);
      },
      onError: (failure) => setError(conflictMessage(failure, conflict ?? `This ${noun} is used by other records and cannot be deleted.`)),
    });
  };

  const dialog = (
    <ConfirmDialog
      open={target !== null}
      title={`Delete this ${noun}?`}
      description={
        target ? (
          <>
            <strong style={{ color: 'var(--color-text)' }}>{getName(target)}</strong> will be permanently removed.{' '}
            {consequence?.(target)} This cannot be undone.
          </>
        ) : null
      }
      confirmLabel={`Delete ${noun}`}
      loading={mutation.isPending}
      error={error}
      onConfirm={confirm}
      onClose={close}
    />
  );

  return { request: (record: T) => setTarget(record), dialog };
}

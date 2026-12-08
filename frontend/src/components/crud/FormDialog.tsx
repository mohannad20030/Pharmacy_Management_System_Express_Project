import type { ReactNode } from 'react';
import { Alert } from '../ui/Alert';
import { Button } from '../ui/Button';
import { Dialog } from '../ui/Dialog';
import styles from './crud.module.css';

interface FormDialogProps {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: ReactNode;
  /** id of the <form> in children, so the footer button can submit it. */
  formId: string;
  submitLabel: string;
  submitting: boolean;
  error?: string | null;
  width?: number;
  children: ReactNode;
}

/** The same frame for every create/edit form: title, fields, error banner, Cancel + Save. */
export function FormDialog({
  open,
  onClose,
  title,
  description,
  formId,
  submitLabel,
  submitting,
  error,
  width = 520,
  children,
}: FormDialogProps) {
  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={title}
      description={description}
      width={width}
      dismissible={!submitting}
      footer={
        <>
          <Button onClick={onClose} disabled={submitting}>
            Cancel
          </Button>
          <Button type="submit" form={formId} variant="primary" loading={submitting}>
            {submitLabel}
          </Button>
        </>
      }
    >
      {error && (
        <Alert tone="danger" className={styles.formError}>
          {error}
        </Alert>
      )}
      {children}
    </Dialog>
  );
}

export { styles as crudStyles };

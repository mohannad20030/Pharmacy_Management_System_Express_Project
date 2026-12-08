import { zodResolver } from '@hookform/resolvers/zod';
import { Phone } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { suppliersApi } from '../../api/suppliers';
import { FormDialog, crudStyles } from '../../components/crud/FormDialog';
import { describedBy, Field, Input } from '../../components/ui/Field';
import { useToast } from '../../components/ui/Toast';
import { useResourceMutations } from '../../hooks/useResource';
import type { Supplier } from '../../types/models';
import { applyConflictError, applyServerFieldErrors, errorMessage } from '../../utils/errors';

// Mirrors dto/supplier_request.ts
const supplierFormSchema = z.object({
  supplier_name: z
    .string()
    .trim()
    .min(2, 'Name must be at least 2 characters')
    .max(100, 'Name cannot be longer than 100 characters'),
  phone: z.string().trim().min(1, 'Enter a phone number').max(20, 'Phone cannot be longer than 20 characters'),
});

type SupplierFormValues = z.infer<typeof supplierFormSchema>;

export function SupplierFormDialog({ target, onClose }: { target: Supplier | 'new' | null; onClose: () => void }) {
  const { create, update } = useResourceMutations('suppliers', suppliersApi);
  const toast = useToast();
  const [formError, setFormError] = useState<string | null>(null);
  const editing = target !== null && target !== 'new' ? target : null;

  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<SupplierFormValues>({ resolver: zodResolver(supplierFormSchema) });

  useEffect(() => {
    if (target === null) return;
    setFormError(null);
    reset({ supplier_name: editing?.supplier_name ?? '', phone: editing?.phone ?? '' });
  }, [target, editing, reset]);

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null);
    try {
      if (editing) {
        await update.mutateAsync({ id: editing.supplier_id, input: values });
        toast.success('Supplier updated', values.supplier_name);
      } else {
        await create.mutateAsync(values);
        toast.success('Supplier added', values.supplier_name);
      }
      onClose();
    } catch (error) {
      const handled =
        applyConflictError(error, setError, {
          supplier_name: 'A supplier with this name already exists.',
          phone: 'Another supplier already uses this phone number.',
        }) || applyServerFieldErrors(error, setError, ['supplier_name', 'phone']);
      if (!handled) setFormError(errorMessage(error));
    }
  });

  return (
    <FormDialog
      open={target !== null}
      onClose={onClose}
      title={editing ? 'Edit supplier' : 'Add supplier'}
      description="Supplier names and phone numbers must be unique."
      formId="supplier-form"
      submitLabel={editing ? 'Save changes' : 'Add supplier'}
      submitting={isSubmitting}
      error={formError}
      width={480}
    >
      <form id="supplier-form" className={crudStyles.form} onSubmit={onSubmit} noValidate>
        <Field label="Supplier name" htmlFor="supplier-name" error={errors.supplier_name?.message}>
          <Input
            id="supplier-name"
            maxLength={100}
            invalid={Boolean(errors.supplier_name)}
            aria-describedby={describedBy('supplier-name', errors.supplier_name?.message)}
            {...register('supplier_name')}
          />
        </Field>
        <Field label="Phone" htmlFor="supplier-phone" error={errors.phone?.message} hint="Include the country code, e.g. +961 1 700 800.">
          <Input
            id="supplier-phone"
            type="tel"
            inputMode="tel"
            autoComplete="off"
            maxLength={20}
            startAdornment={<Phone aria-hidden />}
            invalid={Boolean(errors.phone)}
            aria-describedby={describedBy('supplier-phone', errors.phone?.message, true)}
            {...register('phone')}
          />
        </Field>
      </form>
    </FormDialog>
  );
}

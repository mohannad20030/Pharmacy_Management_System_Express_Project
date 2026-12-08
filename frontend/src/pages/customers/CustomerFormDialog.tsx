import { zodResolver } from '@hookform/resolvers/zod';
import { Mail, Phone } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { customersApi } from '../../api/customers';
import { FormDialog, crudStyles } from '../../components/crud/FormDialog';
import { describedBy, Field, Input } from '../../components/ui/Field';
import { useToast } from '../../components/ui/Toast';
import { useResourceMutations } from '../../hooks/useResource';
import type { Customer, CustomerInput } from '../../types/models';
import { applyConflictError, applyServerFieldErrors, errorMessage } from '../../utils/errors';

// Mirrors dto/customer_request.ts. Empty optional fields are sent as null.
const customerFormSchema = z.object({
  full_name: z
    .string()
    .trim()
    .min(2, 'Name must be at least 2 characters')
    .max(100, 'Name cannot be longer than 100 characters'),
  phone: z.string().trim().min(1, 'Enter a phone number').max(20, 'Phone cannot be longer than 20 characters'),
  email: z
    .string()
    .trim()
    .max(100, 'Email cannot be longer than 100 characters')
    .refine((value) => value === '' || z.email().safeParse(value).success, 'Enter a valid email address'),
  city: z.string().trim().max(50, 'City cannot be longer than 50 characters'),
});

type CustomerFormValues = z.infer<typeof customerFormSchema>;

const toInput = (values: CustomerFormValues): CustomerInput => ({
  full_name: values.full_name,
  phone: values.phone,
  email: values.email || null,
  city: values.city || null,
});

interface CustomerFormDialogProps {
  target: Customer | 'new' | null;
  onClose: () => void;
  /** Called with the saved customer, e.g. to select a just-created customer in the order form. */
  onSaved?: (customer: Customer) => void;
}

export function CustomerFormDialog({ target, onClose, onSaved }: CustomerFormDialogProps) {
  const { create, update } = useResourceMutations('customers', customersApi);
  const toast = useToast();
  const [formError, setFormError] = useState<string | null>(null);
  const editing = target !== null && target !== 'new' ? target : null;

  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<CustomerFormValues>({ resolver: zodResolver(customerFormSchema) });

  useEffect(() => {
    if (target === null) return;
    setFormError(null);
    reset({
      full_name: editing?.full_name ?? '',
      phone: editing?.phone ?? '',
      email: editing?.email ?? '',
      city: editing?.city ?? '',
    });
  }, [target, editing, reset]);

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null);
    try {
      const result = editing
        ? await update.mutateAsync({ id: editing.customer_id, input: toInput(values) })
        : await create.mutateAsync(toInput(values));
      toast.success(editing ? 'Customer updated' : 'Customer added', values.full_name);
      onSaved?.(result.data);
      onClose();
    } catch (error) {
      const handled =
        applyConflictError(error, setError, {
          phone: 'Another customer already uses this phone number.',
          email: 'Another customer already uses this email address.',
        }) || applyServerFieldErrors(error, setError, ['full_name', 'phone', 'email', 'city']);
      if (!handled) setFormError(errorMessage(error));
    }
  });

  return (
    <FormDialog
      open={target !== null}
      onClose={onClose}
      title={editing ? 'Edit customer' : 'Add customer'}
      description="Name and phone are required. Phone numbers and emails must be unique."
      formId="customer-form"
      submitLabel={editing ? 'Save changes' : 'Add customer'}
      submitting={isSubmitting}
      error={formError}
    >
      <form id="customer-form" className={crudStyles.form} onSubmit={onSubmit} noValidate>
        <Field label="Full name" htmlFor="customer-name" error={errors.full_name?.message}>
          <Input
            id="customer-name"
            autoComplete="off"
            maxLength={100}
            invalid={Boolean(errors.full_name)}
            aria-describedby={describedBy('customer-name', errors.full_name?.message)}
            {...register('full_name')}
          />
        </Field>
        <div className={crudStyles.row}>
          <Field label="Phone" htmlFor="customer-phone" error={errors.phone?.message}>
            <Input
              id="customer-phone"
              type="tel"
              inputMode="tel"
              autoComplete="off"
              maxLength={20}
              placeholder="+961 70 000 000"
              startAdornment={<Phone aria-hidden />}
              invalid={Boolean(errors.phone)}
              aria-describedby={describedBy('customer-phone', errors.phone?.message)}
              {...register('phone')}
            />
          </Field>
          <Field label="City" htmlFor="customer-city" optional error={errors.city?.message}>
            <Input
              id="customer-city"
              autoComplete="off"
              maxLength={50}
              invalid={Boolean(errors.city)}
              aria-describedby={describedBy('customer-city', errors.city?.message)}
              {...register('city')}
            />
          </Field>
        </div>
        <Field label="Email" htmlFor="customer-email" optional error={errors.email?.message}>
          <Input
            id="customer-email"
            type="email"
            inputMode="email"
            autoComplete="off"
            maxLength={100}
            startAdornment={<Mail aria-hidden />}
            invalid={Boolean(errors.email)}
            aria-describedby={describedBy('customer-email', errors.email?.message)}
            {...register('email')}
          />
        </Field>
      </form>
    </FormDialog>
  );
}

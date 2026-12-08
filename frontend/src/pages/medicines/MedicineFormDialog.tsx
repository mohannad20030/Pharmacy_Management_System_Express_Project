import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect, useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { z } from 'zod';
import { medicinesApi } from '../../api/medicines';
import { FormDialog, crudStyles } from '../../components/crud/FormDialog';
import { Alert } from '../../components/ui/Alert';
import { describedBy, Field, Input, Select } from '../../components/ui/Field';
import { useToast } from '../../components/ui/Toast';
import { config } from '../../config';
import { useCategoryLookup } from '../../hooks/useLookups';
import { useResourceMutations } from '../../hooks/useResource';
import type { Medicine, MedicineInput } from '../../types/models';
import { applyConflictError, applyServerFieldErrors, errorMessage } from '../../utils/errors';
import { getExpiryStatus } from '../../utils/inventory';
import { moneyField, toMoneyInput, toMoneyNumber } from '../../utils/money';

// Mirrors dto/medicine_request.ts. Numbers stay strings in the form and are converted on submit,
// because the API accepts JSON numbers only for price, stock and category_id.
const medicineFormSchema = z.object({
  medicine_name: z
    .string()
    .trim()
    .min(2, 'Name must be at least 2 characters')
    .max(100, 'Name cannot be longer than 100 characters'),
  price: moneyField('price'),
  stock: z
    .string()
    .trim()
    .min(1, 'Enter the stock on hand')
    .regex(/^\d+$/, 'Stock must be a whole number of 0 or more')
    .refine((value) => Number(value) <= 2_147_483_647, 'Stock is too large'),
  expiry_date: z.iso.date('Enter a valid expiry date'),
  category_id: z.string(),
});

type MedicineFormValues = z.infer<typeof medicineFormSchema>;

const toInput = (values: MedicineFormValues): MedicineInput => ({
  medicine_name: values.medicine_name,
  price: toMoneyNumber(values.price),
  stock: Number.parseInt(values.stock, 10),
  expiry_date: values.expiry_date,
  category_id: values.category_id ? Number(values.category_id) : null,
});

export function MedicineFormDialog({ target, onClose }: { target: Medicine | 'new' | null; onClose: () => void }) {
  const { create, update } = useResourceMutations('medicines', medicinesApi);
  const categories = useCategoryLookup();
  const toast = useToast();
  const [formError, setFormError] = useState<string | null>(null);
  const editing = target !== null && target !== 'new' ? target : null;

  const {
    register,
    handleSubmit,
    reset,
    setError,
    control,
    formState: { errors, isSubmitting },
  } = useForm<MedicineFormValues>({ resolver: zodResolver(medicineFormSchema) });

  useEffect(() => {
    if (target === null) return;
    setFormError(null);
    reset({
      medicine_name: editing?.medicine_name ?? '',
      price: toMoneyInput(editing?.price),
      stock: editing ? String(editing.stock) : '',
      expiry_date: editing?.expiry_date ?? '',
      category_id: editing?.category_id ? String(editing.category_id) : '',
    });
  }, [target, editing, reset]);

  const expiryDate = useWatch({ control, name: 'expiry_date' });
  const expiryStatus = expiryDate && /^\d{4}-\d{2}-\d{2}$/.test(expiryDate) ? getExpiryStatus(expiryDate).status : null;

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null);
    try {
      if (editing) {
        await update.mutateAsync({ id: editing.medicine_id, input: toInput(values) });
        toast.success('Medicine updated', values.medicine_name);
      } else {
        await create.mutateAsync(toInput(values));
        toast.success('Medicine added', values.medicine_name);
      }
      onClose();
    } catch (error) {
      const handled =
        applyConflictError(error, setError, { medicine_name: 'A medicine with this name already exists.' }) ||
        applyServerFieldErrors(error, setError, ['medicine_name', 'price', 'stock', 'expiry_date', 'category_id']);
      if (!handled) setFormError(errorMessage(error));
    }
  });

  const categoryOptions = [...(categories.data?.items ?? [])].sort((a, b) => a.category_name.localeCompare(b.category_name));

  return (
    <FormDialog
      open={target !== null}
      onClose={onClose}
      title={editing ? `Edit ${editing.medicine_name}` : 'Add medicine'}
      description={editing ? 'All fields are saved together.' : 'Add a product to your inventory. Names must be unique.'}
      formId="medicine-form"
      submitLabel={editing ? 'Save changes' : 'Add medicine'}
      submitting={isSubmitting}
      error={formError}
      width={560}
    >
      <form id="medicine-form" className={crudStyles.form} onSubmit={onSubmit} noValidate>
        <Field label="Medicine name" htmlFor="medicine-name" error={errors.medicine_name?.message}>
          <Input
            id="medicine-name"
            autoComplete="off"
            maxLength={100}
            placeholder="e.g. Panadol 500mg"
            invalid={Boolean(errors.medicine_name)}
            aria-describedby={describedBy('medicine-name', errors.medicine_name?.message)}
            {...register('medicine_name')}
          />
        </Field>

        <Field
          label="Category"
          htmlFor="medicine-category"
          optional
          error={errors.category_id?.message}
          hint={categories.isError ? 'Categories could not be loaded.' : undefined}
        >
          <Select id="medicine-category" disabled={categories.isPending} {...register('category_id')}>
            <option value="">{categories.isPending ? 'Loading categories…' : 'No category'}</option>
            {categoryOptions.map((category) => (
              <option key={category.category_id} value={category.category_id}>
                {category.category_name}
              </option>
            ))}
          </Select>
        </Field>

        <div className={crudStyles.row}>
          <Field label="Unit price" htmlFor="medicine-price" error={errors.price?.message}>
            <Input
              id="medicine-price"
              inputMode="decimal"
              autoComplete="off"
              placeholder="0.00"
              startAdornment={config.currency}
              invalid={Boolean(errors.price)}
              aria-describedby={describedBy('medicine-price', errors.price?.message)}
              {...register('price')}
            />
          </Field>
          <Field
            label="Stock on hand"
            htmlFor="medicine-stock"
            error={errors.stock?.message}
            hint={`Low stock at ${config.lowStockThreshold} units or fewer.`}
          >
            <Input
              id="medicine-stock"
              inputMode="numeric"
              autoComplete="off"
              placeholder="0"
              endAdornment="units"
              invalid={Boolean(errors.stock)}
              aria-describedby={describedBy('medicine-stock', errors.stock?.message, true)}
              {...register('stock')}
            />
          </Field>
        </div>

        <Field label="Expiry date" htmlFor="medicine-expiry" error={errors.expiry_date?.message}>
          <Input
            id="medicine-expiry"
            type="date"
            invalid={Boolean(errors.expiry_date)}
            aria-describedby={describedBy('medicine-expiry', errors.expiry_date?.message)}
            {...register('expiry_date')}
          />
        </Field>

        {expiryStatus === 'expired' && (
          <Alert tone="danger">This date is in the past, so the medicine will be marked as expired.</Alert>
        )}
        {expiryStatus === 'soon' && (
          <Alert tone="warning">This medicine expires within {config.nearExpiryDays} days and will be flagged as expiring soon.</Alert>
        )}
      </form>
    </FormDialog>
  );
}

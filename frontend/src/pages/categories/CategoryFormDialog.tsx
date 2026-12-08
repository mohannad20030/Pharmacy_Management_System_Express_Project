import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { categoriesApi } from '../../api/categories';
import { ApiError } from '../../api/client';
import { FormDialog, crudStyles } from '../../components/crud/FormDialog';
import { describedBy, Field, Input } from '../../components/ui/Field';
import { useToast } from '../../components/ui/Toast';
import { useResourceMutations } from '../../hooks/useResource';
import type { Category } from '../../types/models';
import { applyServerFieldErrors, errorMessage } from '../../utils/errors';

// Mirrors dto/category_request.ts
const categoryFormSchema = z.object({
  category_name: z
    .string()
    .trim()
    .min(2, 'Name must be at least 2 characters')
    .max(50, 'Name cannot be longer than 50 characters'),
});

type CategoryFormValues = z.infer<typeof categoryFormSchema>;

interface CategoryFormDialogProps {
  /** null: closed. 'new': create. A category: edit it. */
  target: Category | 'new' | null;
  onClose: () => void;
}

export function CategoryFormDialog({ target, onClose }: CategoryFormDialogProps) {
  const { create, update } = useResourceMutations('categories', categoriesApi);
  const toast = useToast();
  const [formError, setFormError] = useState<string | null>(null);
  const editing = target !== null && target !== 'new' ? target : null;

  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<CategoryFormValues>({ resolver: zodResolver(categoryFormSchema) });

  useEffect(() => {
    if (target === null) return;
    setFormError(null);
    reset({ category_name: editing?.category_name ?? '' });
  }, [target, editing, reset]);

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null);
    try {
      if (editing) {
        await update.mutateAsync({ id: editing.category_id, input: values });
        toast.success('Category updated', values.category_name);
      } else {
        await create.mutateAsync(values);
        toast.success('Category created', values.category_name);
      }
      onClose();
    } catch (error) {
      if (error instanceof ApiError && error.status === 409) {
        setError('category_name', { type: 'server', message: 'A category with this name already exists.' });
      } else if (!applyServerFieldErrors(error, setError, ['category_name'])) {
        setFormError(errorMessage(error));
      }
    }
  });

  return (
    <FormDialog
      open={target !== null}
      onClose={onClose}
      title={editing ? 'Edit category' : 'New category'}
      description={editing ? 'Renaming a category updates every medicine in it.' : 'Categories group medicines on the shelf and in reports.'}
      formId="category-form"
      submitLabel={editing ? 'Save changes' : 'Create category'}
      submitting={isSubmitting}
      error={formError}
      width={460}
    >
      <form id="category-form" className={crudStyles.form} onSubmit={onSubmit} noValidate>
        <Field label="Category name" htmlFor="category-name" error={errors.category_name?.message} hint="For example: Antihistamines.">
          <Input
            id="category-name"
            maxLength={50}
            invalid={Boolean(errors.category_name)}
            aria-describedby={describedBy('category-name', errors.category_name?.message, true)}
            {...register('category_name')}
          />
        </Field>
      </form>
    </FormDialog>
  );
}

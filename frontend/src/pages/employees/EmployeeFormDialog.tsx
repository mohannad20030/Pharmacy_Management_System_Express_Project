import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { employeesApi } from '../../api/employees';
import { FormDialog, crudStyles } from '../../components/crud/FormDialog';
import { describedBy, Field, Input, Select } from '../../components/ui/Field';
import { useToast } from '../../components/ui/Toast';
import { config } from '../../config';
import { useResourceMutations } from '../../hooks/useResource';
import { EMPLOYEE_ROLES, type Employee } from '../../types/models';
import { applyServerFieldErrors, errorMessage } from '../../utils/errors';
import { moneyField, toMoneyInput, toMoneyNumber } from '../../utils/money';

// Mirrors dto/employee_request.ts
const employeeFormSchema = z.object({
  full_name: z
    .string()
    .trim()
    .min(2, 'Name must be at least 2 characters')
    .max(100, 'Name cannot be longer than 100 characters'),
  role: z.enum(EMPLOYEE_ROLES),
  salary: moneyField('salary'),
});

type EmployeeFormValues = z.infer<typeof employeeFormSchema>;

export function EmployeeFormDialog({ target, onClose }: { target: Employee | 'new' | null; onClose: () => void }) {
  const { create, update } = useResourceMutations('employees', employeesApi);
  const toast = useToast();
  const [formError, setFormError] = useState<string | null>(null);
  const editing = target !== null && target !== 'new' ? target : null;

  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<EmployeeFormValues>({ resolver: zodResolver(employeeFormSchema) });

  useEffect(() => {
    if (target === null) return;
    setFormError(null);
    reset({
      full_name: editing?.full_name ?? '',
      role: editing?.role ?? 'Cashier', // the API's default role
      salary: toMoneyInput(editing?.salary),
    });
  }, [target, editing, reset]);

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null);
    const input = { full_name: values.full_name, role: values.role, salary: toMoneyNumber(values.salary) };
    try {
      if (editing) {
        await update.mutateAsync({ id: editing.employee_id, input });
        toast.success('Employee updated', values.full_name);
      } else {
        await create.mutateAsync(input);
        toast.success('Employee added', values.full_name);
      }
      onClose();
    } catch (error) {
      if (!applyServerFieldErrors(error, setError, ['full_name', 'role', 'salary'])) setFormError(errorMessage(error));
    }
  });

  return (
    <FormDialog
      open={target !== null}
      onClose={onClose}
      title={editing ? 'Edit employee' : 'Add employee'}
      description="Staff records used when recording who served an order. Sign-in accounts are managed separately."
      formId="employee-form"
      submitLabel={editing ? 'Save changes' : 'Add employee'}
      submitting={isSubmitting}
      error={formError}
    >
      <form id="employee-form" className={crudStyles.form} onSubmit={onSubmit} noValidate>
        <Field label="Full name" htmlFor="employee-name" error={errors.full_name?.message}>
          <Input
            id="employee-name"
            autoComplete="off"
            maxLength={100}
            invalid={Boolean(errors.full_name)}
            aria-describedby={describedBy('employee-name', errors.full_name?.message)}
            {...register('full_name')}
          />
        </Field>
        <div className={crudStyles.row}>
          <Field label="Role" htmlFor="employee-role" error={errors.role?.message}>
            <Select id="employee-role" invalid={Boolean(errors.role)} {...register('role')}>
              {EMPLOYEE_ROLES.map((role) => (
                <option key={role} value={role}>
                  {role}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Salary" htmlFor="employee-salary" error={errors.salary?.message}>
            <Input
              id="employee-salary"
              inputMode="decimal"
              autoComplete="off"
              placeholder="0.00"
              startAdornment={config.currency}
              invalid={Boolean(errors.salary)}
              aria-describedby={describedBy('employee-salary', errors.salary?.message)}
              {...register('salary')}
            />
          </Field>
        </div>
      </form>
    </FormDialog>
  );
}

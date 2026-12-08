import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowLeft, Footprints, UserPlus, UserRound } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { useNavigate, useParams, useSearchParams } from 'react-router';
import { z } from 'zod';
import { ApiError } from '../../api/client';
import { ordersApi } from '../../api/orders';
import { useAuth } from '../../auth/AuthProvider';
import { PageHeader } from '../../components/layout/PageHeader';
import { ExpiryBadge, StockBadge } from '../../components/status/StatusBadges';
import { Alert } from '../../components/ui/Alert';
import { Button, ButtonLink } from '../../components/ui/Button';
import { Combobox } from '../../components/ui/Combobox';
import { describedBy, Field, Input, Select } from '../../components/ui/Field';
import { Panel } from '../../components/ui/Panel';
import { QuantityStepper } from '../../components/ui/QuantityStepper';
import { SegmentedControl } from '../../components/ui/SegmentedControl';
import { ErrorState, Skeleton } from '../../components/ui/States';
import { useToast } from '../../components/ui/Toast';
import { useCustomerLookup, useEmployeeLookup, useMedicineLookup } from '../../hooks/useLookups';
import { useLocalStorage } from '../../hooks/useLocalStorage';
import { useRecord, useResourceMutations } from '../../hooks/useResource';
import type { Customer, Medicine, OrderInput } from '../../types/models';
import { applyServerFieldErrors, errorMessage } from '../../utils/errors';
import { formatDate, formatMoney, formatNumber, todayIso } from '../../utils/format';
import { getExpiryStatus, getStockStatus } from '../../utils/inventory';
import { CustomerFormDialog } from '../customers/CustomerFormDialog';
import type { OrdersLocationState } from './OrdersPage';
import styles from './OrderFormPage.module.css';

const positiveWhole = (message: string) =>
  z
    .string()
    .trim()
    .regex(/^\d+$/, message)
    .refine((value) => Number(value) >= 1 && Number(value) <= 2_147_483_647, message);

// Mirrors dto/order_request.ts. customer_id is null for walk-in sales.
const orderFormSchema = z
  .object({
    customerMode: z.enum(['walk-in', 'registered']),
    customer_id: z.number().nullable(),
    medicine_id: z.number().nullable(),
    quantity: positiveWhole('Quantity must be a whole number of at least 1'),
    order_date: z.iso.date('Enter a valid date'),
    employee_id: positiveWhole('Enter a valid employee number'),
  })
  .superRefine((values, context) => {
    if (values.customerMode === 'registered' && values.customer_id === null) {
      context.addIssue({ code: 'custom', path: ['customer_id'], message: 'Choose a customer, or switch to walk-in' });
    }
    if (values.medicine_id === null) {
      context.addIssue({ code: 'custom', path: ['medicine_id'], message: 'Choose the medicine being sold' });
    }
  });

type OrderFormValues = z.infer<typeof orderFormSchema>;

const EMPLOYEE_MEMORY_KEY = 'apotheca.order-employee-id';

export default function OrderFormPage() {
  const params = useParams();
  const orderId = params.orderId ? Number(params.orderId) : null;
  const isEdit = orderId !== null;
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const toast = useToast();
  const { can } = useAuth();

  const existing = useRecord('orders', ordersApi, orderId);
  const medicines = useMedicineLookup();
  const customers = useCustomerLookup();
  const employees = useEmployeeLookup();
  const { create, update } = useResourceMutations('orders', ordersApi);

  const [rememberedEmployee, setRememberedEmployee] = useLocalStorage<string>(EMPLOYEE_MEMORY_KEY, '');
  const [formError, setFormError] = useState<string | null>(null);
  const [newCustomerOpen, setNewCustomerOpen] = useState(false);

  const preselectedMedicine = Number(searchParams.get('medicine')) || null;

  const {
    control,
    register,
    handleSubmit,
    reset,
    setError,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<OrderFormValues>({
    resolver: zodResolver(orderFormSchema),
    defaultValues: {
      customerMode: 'walk-in',
      customer_id: null,
      medicine_id: preselectedMedicine,
      quantity: '1',
      order_date: todayIso(),
      employee_id: rememberedEmployee,
    },
  });

  // Edit mode: fill the form once the order has loaded.
  useEffect(() => {
    const order = existing.data;
    if (!order) return;
    reset({
      customerMode: order.customer_id === null ? 'walk-in' : 'registered',
      customer_id: order.customer_id,
      medicine_id: order.medicine_id,
      quantity: String(order.quantity),
      order_date: order.order_date,
      employee_id: String(order.employee_id),
    });
  }, [existing.data, reset]);

  const values = useWatch({ control });
  const medicine = values.medicine_id ? medicines.map.get(values.medicine_id) : undefined;
  const customer = values.customer_id ? customers.map.get(values.customer_id) : undefined;
  const employeeName = values.employee_id ? employees.map.get(Number(values.employee_id))?.full_name : undefined;
  const quantity = Number.parseInt(values.quantity ?? '', 10);
  const estimate = medicine && Number.isFinite(quantity) && quantity > 0 ? Number(medicine.price) * quantity : null;
  const expiry = medicine ? getExpiryStatus(medicine.expiry_date) : null;

  const medicineOptions = useMemo(
    () => [...(medicines.data?.items ?? [])].sort((a, b) => a.medicine_name.localeCompare(b.medicine_name)),
    [medicines.data],
  );
  const customerOptions = useMemo(
    () => [...(customers.data?.items ?? [])].sort((a, b) => a.full_name.localeCompare(b.full_name)),
    [customers.data],
  );
  const employeeOptions = useMemo(
    () => [...(employees.data?.items ?? [])].sort((a, b) => a.full_name.localeCompare(b.full_name)),
    [employees.data],
  );

  const onSubmit = handleSubmit(async (form) => {
    setFormError(null);
    const selected = form.medicine_id ? medicines.map.get(form.medicine_id) : undefined;
    const qty = Number.parseInt(form.quantity, 10);

    // Sanity checks the API does not make. New sales only: edits may correct historical orders.
    if (!isEdit && selected) {
      if (getExpiryStatus(selected.expiry_date).status === 'expired') {
        setError('medicine_id', { type: 'manual', message: `${selected.medicine_name} has expired and should not be sold.` });
        return;
      }
      if (qty > selected.stock) {
        setError('quantity', {
          type: 'manual',
          message: selected.stock === 0 ? 'This medicine is out of stock.' : `Only ${formatNumber(selected.stock)} in stock.`,
        });
        return;
      }
    }

    const input: OrderInput = {
      customer_id: form.customerMode === 'walk-in' ? null : form.customer_id,
      medicine_id: form.medicine_id!,
      employee_id: Number(form.employee_id),
      quantity: qty,
      order_date: form.order_date,
    };

    try {
      if (isEdit) {
        await update.mutateAsync({ id: orderId, input });
        toast.success(`Order #${orderId} updated`);
        navigate('/orders');
      } else {
        const result = await create.mutateAsync(input);
        setRememberedEmployee(form.employee_id);
        toast.success(`Order #${result.data.order_id} recorded`, selected ? `${qty} × ${selected.medicine_name}` : undefined);
        navigate('/orders', { state: { createdOrderId: result.data.order_id } satisfies OrdersLocationState });
      }
    } catch (error) {
      if (error instanceof ApiError && error.status === 400 && error.message === 'A referenced record does not exist') {
        // The database rejected an id: with free-text employee numbers this is the usual cause.
        if (!employees.enabled) {
          setError('employee_id', { type: 'server', message: 'No employee has this number. Check it with a manager.' });
        } else {
          setFormError('The selected customer, medicine or employee no longer exists. Reload the lists and try again.');
        }
        return;
      }
      if (!applyServerFieldErrors(error, setError, ['customer_id', 'medicine_id', 'employee_id', 'quantity', 'order_date'])) {
        setFormError(errorMessage(error));
      }
    }
  });

  if (isEdit && existing.isError) {
    return (
      <>
        <PageHeader title={`Order #${orderId}`} />
        <Panel>
          <ErrorState error={existing.error} onRetry={() => void existing.refetch()} />
        </Panel>
      </>
    );
  }

  const listsLoading = medicines.isPending || (isEdit && existing.isPending);
  const submitting = isSubmitting || create.isPending || update.isPending;

  return (
    <>
      <PageHeader
        title={isEdit ? `Edit order #${orderId}` : 'New order'}
        description={
          isEdit
            ? 'Correct the details of a recorded sale. All fields are saved together.'
            : 'Record a sale at the counter. Walk-in customers need no record.'
        }
        actions={
          <ButtonLink to="/orders" variant="ghost" icon={<ArrowLeft />}>
            Back to orders
          </ButtonLink>
        }
      />

      <form className={styles.layout} onSubmit={onSubmit} noValidate>
        <div className={styles.sections}>
          {formError && <Alert tone="danger">{formError}</Alert>}
          {(medicines.data?.truncated || customers.data?.truncated) && (
            <Alert tone="warning">Some lists are very long and only partly loaded. Type to search what is shown.</Alert>
          )}

          {/* 1. Customer */}
          <Panel
            title={
              <span className={styles.step}>
                <span className={styles.stepNumber}>1</span>Customer
              </span>
            }
          >
            <div className={styles.fields}>
              <Controller
                control={control}
                name="customerMode"
                render={({ field }) => (
                  <SegmentedControl
                    label="Customer type"
                    block
                    value={field.value}
                    onChange={(mode) => {
                      field.onChange(mode);
                      if (mode === 'walk-in') setValue('customer_id', null, { shouldValidate: false });
                    }}
                    options={[
                      { value: 'walk-in', label: 'Walk-in', icon: <Footprints aria-hidden /> },
                      { value: 'registered', label: 'Registered customer', icon: <UserRound aria-hidden /> },
                    ]}
                  />
                )}
              />

              {values.customerMode === 'registered' && (
                <>
                  <Field label="Customer" htmlFor="order-customer" error={errors.customer_id?.message}>
                    <Controller
                      control={control}
                      name="customer_id"
                      render={({ field }) => (
                        <Combobox<Customer>
                          id="order-customer"
                          options={customerOptions}
                          value={field.value ? (customers.map.get(field.value) ?? null) : null}
                          onChange={(option) => field.onChange(option?.customer_id ?? null)}
                          onBlur={field.onBlur}
                          getKey={(option) => option.customer_id}
                          getLabel={(option) => option.full_name}
                          getSearchText={(option) => `${option.phone} ${option.email ?? ''} ${option.city ?? ''}`}
                          renderOption={(option) => (
                            <div className={styles.optionMain}>
                              <span className={styles.optionName}>{option.full_name}</span>
                              <span className={styles.optionMeta}>
                                {option.phone}
                                {option.city ? ` · ${option.city}` : ''}
                              </span>
                            </div>
                          )}
                          placeholder={customers.isPending ? 'Loading customers…' : 'Search by name or phone'}
                          disabled={customers.isPending}
                          invalid={Boolean(errors.customer_id)}
                          describedBy={describedBy('order-customer', errors.customer_id?.message)}
                          emptyMessage="No customer matches. Add them as a new customer."
                        />
                      )}
                    />
                  </Field>
                  {can('customers:create') && (
                    <div className={styles.inlineAction}>
                      <Button size="sm" variant="soft" icon={<UserPlus />} onClick={() => setNewCustomerOpen(true)}>
                        Add a new customer
                      </Button>
                    </div>
                  )}
                </>
              )}
            </div>
          </Panel>

          {/* 2. Medicine and quantity */}
          <Panel
            title={
              <span className={styles.step}>
                <span className={styles.stepNumber}>2</span>Medicine
              </span>
            }
          >
            <div className={styles.fields}>
              <Field label="Medicine" htmlFor="order-medicine" error={errors.medicine_id?.message}>
                {listsLoading ? (
                  <Skeleton height={44} radius={6} />
                ) : (
                  <Controller
                    control={control}
                    name="medicine_id"
                    render={({ field }) => (
                      <Combobox<Medicine>
                        id="order-medicine"
                        options={medicineOptions}
                        value={field.value ? (medicines.map.get(field.value) ?? null) : null}
                        onChange={(option) => field.onChange(option?.medicine_id ?? null)}
                        onBlur={field.onBlur}
                        getKey={(option) => option.medicine_id}
                        getLabel={(option) => option.medicine_name}
                        isOptionDisabled={(option) => !isEdit && option.stock === 0}
                        renderOption={(option) => (
                          <div className={styles.option}>
                            <div className={styles.optionMain}>
                              <span className={styles.optionName}>{option.medicine_name}</span>
                              <span className={styles.optionMeta}>
                                {formatNumber(option.stock)} in stock · expires {formatDate(option.expiry_date)}
                              </span>
                            </div>
                            <div className={styles.optionSide}>
                              <span className={styles.optionPrice}>{formatMoney(option.price)}</span>
                              {option.stock === 0 ? (
                                <StockBadge stock={0} />
                              ) : getExpiryStatus(option.expiry_date).status !== 'ok' ? (
                                <ExpiryBadge expiryDate={option.expiry_date} />
                              ) : getStockStatus(option.stock) === 'low' ? (
                                <StockBadge stock={option.stock} />
                              ) : null}
                            </div>
                          </div>
                        )}
                        placeholder="Search medicines"
                        invalid={Boolean(errors.medicine_id)}
                        describedBy={describedBy('order-medicine', errors.medicine_id?.message)}
                      />
                    )}
                  />
                )}
              </Field>

              {medicine && (
                <dl className={styles.selected}>
                  <div>
                    <dt>Unit price</dt>
                    <dd>{formatMoney(medicine.price)}</dd>
                  </div>
                  <div>
                    <dt>In stock</dt>
                    <dd>{formatNumber(medicine.stock)}</dd>
                  </div>
                  <div>
                    <dt>Expires</dt>
                    <dd>{formatDate(medicine.expiry_date)}</dd>
                  </div>
                </dl>
              )}
              {medicine && expiry?.status === 'expired' && (
                <Alert tone="danger" title="This medicine has expired">
                  {isEdit ? 'Check the stock before confirming this change.' : 'Expired stock should not be sold.'}
                </Alert>
              )}
              {medicine && expiry?.status === 'soon' && (
                <Alert tone="warning">This medicine expires on {formatDate(medicine.expiry_date)}. Check the pack before handing it over.</Alert>
              )}

              <div className={styles.row}>
                <Field
                  label="Quantity"
                  htmlFor="order-quantity"
                  error={errors.quantity?.message}
                  hint={medicine && !isEdit ? `Up to ${formatNumber(medicine.stock)} available.` : undefined}
                >
                  <Controller
                    control={control}
                    name="quantity"
                    render={({ field }) => (
                      <QuantityStepper
                        id="order-quantity"
                        value={field.value}
                        onChange={field.onChange}
                        onBlur={field.onBlur}
                        max={medicine && !isEdit && medicine.stock > 0 ? medicine.stock : undefined}
                        invalid={Boolean(errors.quantity)}
                        describedBy={describedBy('order-quantity', errors.quantity?.message, medicine && !isEdit)}
                      />
                    )}
                  />
                </Field>
                <Field label="Order date" htmlFor="order-date" error={errors.order_date?.message}>
                  <Input
                    id="order-date"
                    type="date"
                    invalid={Boolean(errors.order_date)}
                    aria-describedby={describedBy('order-date', errors.order_date?.message)}
                    {...register('order_date')}
                  />
                </Field>
              </div>
            </div>
          </Panel>

          {/* 3. Employee */}
          <Panel
            title={
              <span className={styles.step}>
                <span className={styles.stepNumber}>3</span>Served by
              </span>
            }
          >
            {employees.enabled ? (
              <Field label="Employee" htmlFor="order-employee" error={errors.employee_id?.message}>
                <Select
                  id="order-employee"
                  disabled={employees.isPending}
                  invalid={Boolean(errors.employee_id)}
                  aria-describedby={describedBy('order-employee', errors.employee_id?.message)}
                  {...register('employee_id')}
                >
                  <option value="">{employees.isPending ? 'Loading staff…' : 'Choose an employee'}</option>
                  {employeeOptions.map((employee) => (
                    <option key={employee.employee_id} value={String(employee.employee_id)}>
                      {employee.full_name} · {employee.role}
                    </option>
                  ))}
                </Select>
              </Field>
            ) : (
              <Field
                label="Employee number"
                htmlFor="order-employee"
                error={errors.employee_id?.message}
                hint="Your staff ID from the employee register. It is remembered on this device after your first order."
              >
                <Input
                  id="order-employee"
                  inputMode="numeric"
                  autoComplete="off"
                  placeholder="e.g. 3"
                  startAdornment="#"
                  invalid={Boolean(errors.employee_id)}
                  aria-describedby={describedBy('order-employee', errors.employee_id?.message, true)}
                  {...register('employee_id')}
                />
              </Field>
            )}
          </Panel>
        </div>

        {/* Summary */}
        <aside className={styles.summary} aria-label="Order summary">
          <Panel title="Summary">
            <dl className={styles.summaryList}>
              <div>
                <dt>Customer</dt>
                <dd>
                  {values.customerMode === 'walk-in' ? (
                    'Walk-in'
                  ) : customer ? (
                    customer.full_name
                  ) : (
                    <span className={styles.placeholder}>Not chosen</span>
                  )}
                </dd>
              </div>
              <div>
                <dt>Medicine</dt>
                <dd>{medicine ? medicine.medicine_name : <span className={styles.placeholder}>Not chosen</span>}</dd>
              </div>
              <div>
                <dt>Unit price</dt>
                <dd>{medicine ? formatMoney(medicine.price) : <span className={styles.placeholder}>—</span>}</dd>
              </div>
              <div>
                <dt>Quantity</dt>
                <dd>{Number.isFinite(quantity) && quantity > 0 ? formatNumber(quantity) : <span className={styles.placeholder}>—</span>}</dd>
              </div>
              <div>
                <dt>Date</dt>
                <dd>{values.order_date ? formatDate(values.order_date) : <span className={styles.placeholder}>—</span>}</dd>
              </div>
              <div>
                <dt>Served by</dt>
                <dd>
                  {employeeName ?? (values.employee_id ? `Employee #${values.employee_id}` : <span className={styles.placeholder}>—</span>)}
                </dd>
              </div>
            </dl>

            <div className={styles.total}>
              <p className={styles.totalLabel}>Estimated total</p>
              <p className={styles.totalValue}>{estimate === null ? '—' : formatMoney(estimate)}</p>
              <p className={styles.totalNote}>
                Quantity × current list price. The API records the quantity only, not a billed amount.
              </p>
            </div>

            <div className={styles.submit}>
              <Button type="submit" variant="primary" size="lg" block loading={submitting} disabled={listsLoading}>
                {isEdit ? 'Save changes' : 'Record order'}
              </Button>
              <ButtonLink to="/orders" variant="ghost" block>
                Cancel
              </ButtonLink>
            </div>
          </Panel>
        </aside>
      </form>

      <CustomerFormDialog
        target={newCustomerOpen ? 'new' : null}
        onClose={() => setNewCustomerOpen(false)}
        onSaved={(saved) => setValue('customer_id', saved.customer_id, { shouldValidate: true })}
      />
    </>
  );
}

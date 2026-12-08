import { Info, Pencil, Plus, ReceiptText, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { ordersApi } from '../../api/orders';
import { useCurrentUser } from '../../auth/AuthProvider';
import { abilitiesFor } from '../../auth/permissions';
import { DetailSheet } from '../../components/crud/DetailSheet';
import { crudStyles } from '../../components/crud/FormDialog';
import { RowActions } from '../../components/crud/RowActions';
import { useDeleteFlow } from '../../components/crud/useDeleteFlow';
import { PageHeader } from '../../components/layout/PageHeader';
import { DataTable, type Column } from '../../components/table/DataTable';
import { Pagination } from '../../components/table/Pagination';
import { matchesQuery, TableToolbar } from '../../components/table/TableToolbar';
import { Alert } from '../../components/ui/Alert';
import { Button, ButtonLink } from '../../components/ui/Button';
import { Panel } from '../../components/ui/Panel';
import { EmptyState } from '../../components/ui/States';
import { useCustomerLookup, useEmployeeLookup, useMedicineLookup } from '../../hooks/useLookups';
import { usePagination } from '../../hooks/usePagination';
import { usePagedList, useResourceMutations } from '../../hooks/useResource';
import type { Order } from '../../types/models';
import { formatDate, formatMoney, formatNumber } from '../../utils/format';
import { CustomerCell, customerLabel, employeeLabel, estimatedValue, medicineLabel, type OrderLookups } from './orderLabels';

export interface OrdersLocationState {
  createdOrderId?: number;
}

export default function OrdersPage() {
  const user = useCurrentUser();
  const abilities = abilitiesFor(user.role, 'orders');
  const navigate = useNavigate();
  const location = useLocation();
  const { page, limit, setPage, setLimit } = usePagination();
  const [query, setQuery] = useState('');
  const [viewing, setViewing] = useState<Order | null>(null);
  const [highlight] = useState(() => (location.state as OrdersLocationState | null)?.createdOrderId ?? null);

  // Forget the highlight after showing it once, so a refresh does not repeat it.
  useEffect(() => {
    if (location.state) navigate(location.pathname + location.search, { replace: true, state: null });
  }, [location, navigate]);

  const list = usePagedList('orders', ordersApi, { page, limit }, { newestFirst: true });
  const { remove } = useResourceMutations('orders', ordersApi);
  const medicines = useMedicineLookup();
  const customers = useCustomerLookup();
  const employees = useEmployeeLookup();

  const lookups: OrderLookups = {
    medicines: medicines.map,
    customers: customers.map,
    employees: employees.map,
    canReadCustomers: customers.enabled,
    canReadEmployees: employees.enabled,
  };

  const deleteFlow = useDeleteFlow<Order>({
    mutation: remove,
    getId: (order) => order.order_id,
    getName: (order) => `Order #${order.order_id}`,
    noun: 'order',
    consequence: () => 'Stock levels are not changed by deleting an order.',
  });

  const rows = (list.data?.data ?? []).filter((order) =>
    matchesQuery(
      query,
      order.order_id,
      medicineLabel(order, lookups),
      customerLabel(order, lookups) ?? 'walk-in',
      employeeLabel(order, lookups),
      order.order_date,
      formatDate(order.order_date),
    ),
  );

  const columns: Column<Order>[] = [
    {
      key: 'order',
      header: 'Order',
      mobile: 'title',
      width: '110px',
      cell: (order) => (
        <button type="button" className={crudStyles.primaryButton} onClick={() => setViewing(order)}>
          <span className="mono">#{order.order_id}</span>
        </button>
      ),
    },
    {
      key: 'date',
      header: 'Date',
      mobile: 'subtitle',
      cell: (order) => <span className="tabular">{formatDate(order.order_date)}</span>,
    },
    {
      key: 'medicine',
      header: 'Medicine',
      mobileLabel: 'Medicine',
      cell: (order) => <span className={crudStyles.primaryText}>{medicineLabel(order, lookups)}</span>,
    },
    {
      key: 'quantity',
      header: 'Qty',
      align: 'right',
      mobileLabel: 'Quantity',
      cell: (order) => formatNumber(order.quantity),
    },
    {
      key: 'customer',
      header: 'Customer',
      mobileLabel: 'Customer',
      cell: (order) => <CustomerCell order={order} lookups={lookups} />,
    },
    {
      key: 'employee',
      header: 'Served by',
      hideBelow: 'lg',
      mobileLabel: 'Served by',
      cell: (order) => employeeLabel(order, lookups),
    },
  ];

  const viewingValue = viewing ? estimatedValue(viewing, lookups) : null;
  const viewingMedicine = viewing ? medicines.map.get(viewing.medicine_id) : undefined;
  const viewingCustomer = viewing?.customer_id ? customers.map.get(viewing.customer_id) : undefined;

  return (
    <>
      <PageHeader
        title="Orders"
        description="Sales recorded at the counter, newest first."
        actions={
          abilities.create && (
            <ButtonLink to="/orders/new" variant="primary" icon={<Plus />}>
              New order
            </ButtonLink>
          )
        }
      />

      <Panel flush>
        <TableToolbar
          query={query}
          onQueryChange={setQuery}
          placeholder="Search order, medicine or customer"
          loadedCount={list.data?.data.length ?? 0}
          noun="order"
        />
        <DataTable
          caption="Orders, newest first"
          columns={columns}
          rows={rows}
          getRowKey={(order) => order.order_id}
          loading={list.isPending}
          fetching={list.isFetching}
          error={list.error}
          onRetry={() => void list.refetch()}
          skeletonRows={Math.min(limit, 10)}
          highlightKey={highlight}
          rowActions={
            abilities.update || abilities.remove
              ? (order) => (
                  <RowActions
                    name={`order ${order.order_id}`}
                    onEdit={abilities.update ? () => navigate(`/orders/${order.order_id}/edit`) : undefined}
                    onDelete={abilities.remove ? () => deleteFlow.request(order) : undefined}
                  />
                )
              : undefined
          }
          empty={
            query ? (
              <EmptyState compact title="No orders on this page match" description="The search covers this page only." />
            ) : (
              <EmptyState
                icon={<ReceiptText />}
                title="No orders recorded yet"
                description="Sales you record at the counter will appear here, newest first."
                actions={
                  abilities.create && (
                    <ButtonLink to="/orders/new" variant="primary" size="sm" icon={<Plus />}>
                      New order
                    </ButtonLink>
                  )
                }
              />
            )
          }
        />
        <Pagination meta={list.data?.pagination} onPageChange={setPage} onLimitChange={setLimit} noun="orders" />
        {!employees.enabled && (
          <p className={crudStyles.footnote}>
            <span>
              <Info aria-hidden />
              Your role cannot view the staff list, so employees are shown by their ID number.
            </span>
          </p>
        )}
      </Panel>

      <DetailSheet
        open={viewing !== null}
        onClose={() => setViewing(null)}
        kind="Order"
        title={viewing ? <span className="mono">#{viewing.order_id}</span> : null}
        items={
          viewing
            ? [
                { label: 'Date', value: formatDate(viewing.order_date) },
                {
                  label: 'Medicine',
                  value: (
                    <>
                      {medicineLabel(viewing, lookups)}
                      {viewingMedicine && <span className={crudStyles.muted}> · {formatMoney(viewingMedicine.price)} each</span>}
                    </>
                  ),
                },
                { label: 'Quantity', value: formatNumber(viewing.quantity) },
                {
                  label: 'Customer',
                  value:
                    viewing.customer_id === null ? (
                      'Walk-in customer'
                    ) : (
                      <>
                        {customerLabel(viewing, lookups)}
                        {viewingCustomer && <span className={crudStyles.muted}> · {viewingCustomer.phone}</span>}
                      </>
                    ),
                },
                { label: 'Served by', value: employeeLabel(viewing, lookups) },
                {
                  label: 'Estimated value',
                  value: viewingValue === null ? '—' : formatMoney(viewingValue),
                },
              ]
            : []
        }
        note={
          <Alert tone="neutral">
            The estimated value uses today’s list price. Orders store the quantity only, so the price at the time of sale
            is not recorded.
          </Alert>
        }
        footer={
          viewing &&
          (abilities.update || abilities.remove) && (
            <>
              {abilities.remove && (
                <Button
                  icon={<Trash2 />}
                  onClick={() => {
                    deleteFlow.request(viewing);
                    setViewing(null);
                  }}
                >
                  Delete
                </Button>
              )}
              {abilities.update && (
                <ButtonLink variant="primary" icon={<Pencil />} to={`/orders/${viewing.order_id}/edit`}>
                  Edit order
                </ButtonLink>
              )}
            </>
          )
        }
      />

      {deleteFlow.dialog}
    </>
  );
}

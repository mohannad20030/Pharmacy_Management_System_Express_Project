import { IdCard, Pill, ReceiptText, ShieldCheck, Tags, Truck, UsersRound } from 'lucide-react';
import { useMemo } from 'react';
import { ordersApi } from '../../../api/orders';
import { suppliersApi } from '../../../api/suppliers';
import { usersApi } from '../../../api/users';
import { useAuth, useCurrentUser } from '../../../auth/AuthProvider';
import type { Permission } from '../../../auth/permissions';
import { Alert } from '../../../components/ui/Alert';
import { config } from '../../../config';
import { useLocalStorage } from '../../../hooks/useLocalStorage';
import { useCategoryLookup, useCustomerLookup, useEmployeeLookup, useMedicineLookup } from '../../../hooks/useLookups';
import { useAllRecords, useLatestRecords, useRecordCount } from '../../../hooks/useResource';
import { ACTIVITY_RANGES, countDistinct, countUsersByRole, summarizeEmployees, type ActivityRange } from '../../../utils/analytics';
import { firstName, formatDate, formatMoneyShort, formatNumber, greeting, pluralize } from '../../../utils/format';
import { summarizeInventory } from '../../../utils/inventory';
import type { OrderLookups } from '../../orders/orderLabels';
import { contextLine } from '../contextLine';
import styles from './AdminDashboard.module.css';
import { BackendGaps } from './BackendGaps';
import { ControlBand, type LedgerEntry, type QuickAction } from './ControlBand';
import { InventorySection } from './InventorySection';
import { OrdersSection } from './OrdersSection';
import { PeopleSection } from './PeopleSection';

const QUICK_ACTIONS: ReadonlyArray<QuickAction & { permission: Permission }> = [
  { to: '/users', label: 'Manage users', icon: ShieldCheck, permission: 'users:read' },
  { to: '/medicines', label: 'View inventory', icon: Pill, permission: 'medicines:read' },
  { to: '/employees', label: 'Manage employees', icon: IdCard, permission: 'employees:read' },
  { to: '/orders', label: 'View all orders', icon: ReceiptText, permission: 'orders:read' },
  { to: '/suppliers', label: 'Manage suppliers', icon: Truck, permission: 'suppliers:read' },
  { to: '/categories', label: 'Manage categories', icon: Tags, permission: 'categories:read' },
];

const isRange = (value: unknown): value is ActivityRange => ACTIVITY_RANGES.some((option) => option.value === value);

/**
 * The ADMIN control center. Built only from existing list endpoints: each list is loaded once
 * (and shared with the rest of the app through the query cache), and every figure is counted
 * from those rows. Each request is gated by the same permission the API enforces.
 */
export default function AdminDashboard() {
  const user = useCurrentUser();
  const { can } = useAuth();
  const [storedRange, setRange] = useLocalStorage<ActivityRange>('apotheca.admin-activity-range', '12w');
  const range = isRange(storedRange) ? storedRange : '12w';

  const users = useAllRecords('users', usersApi, can('users:read'));
  const medicines = useMedicineLookup();
  const categories = useCategoryLookup();
  const customers = useCustomerLookup();
  const employees = useEmployeeLookup();
  const suppliers = useRecordCount('suppliers', suppliersApi, can('suppliers:read'));
  const orders = useLatestRecords('orders', ordersApi, can('orders:read'));

  const inventory = useMemo(() => (medicines.data ? summarizeInventory(medicines.data.items) : null), [medicines.data]);
  const roles = useMemo(() => (users.data ? countUsersByRole(users.data.items) : null), [users.data]);
  const team = useMemo(() => (employees.data ? summarizeEmployees(employees.data.items) : null), [employees.data]);

  const ledgerNotes = useMemo(() => {
    const medicineItems = medicines.data?.items;
    const latestOrder = orders.data?.items.reduce<string | null>((latest, order) => (!latest || order.order_date > latest ? order.order_date : latest), null);
    const cities = customers.data ? countDistinct(customers.data.items.map((customer) => customer.city)) : null;
    const unfiled = medicineItems?.filter((medicine) => medicine.category_id === null).length;
    const units = medicineItems?.reduce((sum, medicine) => sum + medicine.stock, 0);
    return {
      users: roles ? `${formatNumber((users.data?.total ?? 0) - roles.CUSTOMER)} staff · ${pluralize(roles.CUSTOMER, 'customer')}` : null,
      employees: team ? `${formatMoneyShort(team.totalSalary)} in salaries` : null,
      medicines: units !== undefined ? `${formatNumber(units)} units in stock` : null,
      categories: unfiled === undefined ? null : unfiled > 0 ? `${formatNumber(unfiled)} uncategorised` : 'Every medicine filed',
      customers: cities === null ? null : cities > 0 ? `In ${pluralize(cities, 'city', 'cities')}` : 'No cities recorded',
      suppliers: 'On record',
      orders: orders.data ? (latestOrder ? `Latest ${formatDate(latestOrder)}` : 'None recorded yet') : null,
    };
  }, [medicines.data, orders.data, customers.data, users.data, roles, team]);

  const ledger: LedgerEntry[] = [
    { key: 'users', label: 'User accounts', icon: ShieldCheck, to: '/users', value: users.data?.total, note: ledgerNotes.users, loading: users.isPending, failed: users.isError },
    { key: 'employees', label: 'Employees', icon: IdCard, to: '/employees', value: employees.data?.total, note: ledgerNotes.employees, loading: employees.isPending, failed: employees.isError },
    { key: 'medicines', label: 'Medicines', icon: Pill, to: '/medicines', value: medicines.data?.total, note: ledgerNotes.medicines, loading: medicines.isPending, failed: medicines.isError },
    { key: 'categories', label: 'Categories', icon: Tags, to: '/categories', value: categories.data?.total, note: ledgerNotes.categories, loading: categories.isPending, failed: categories.isError },
    { key: 'customers', label: 'Customers', icon: UsersRound, to: '/customers', value: customers.data?.total, note: ledgerNotes.customers, loading: customers.isPending, failed: customers.isError },
    { key: 'suppliers', label: 'Suppliers', icon: Truck, to: '/suppliers', value: suppliers.data, note: ledgerNotes.suppliers, loading: suppliers.isPending, failed: suppliers.isError },
    { key: 'orders', label: 'Orders', icon: ReceiptText, to: '/orders', value: orders.data?.total, note: ledgerNotes.orders, loading: orders.isPending, failed: orders.isError },
  ];

  const lookups: OrderLookups = {
    medicines: medicines.map,
    customers: customers.map,
    employees: employees.map,
    canReadCustomers: customers.enabled,
    canReadEmployees: employees.enabled,
  };

  // Lists larger than the bulk-load cap: their figures cover part of the table, and we say so.
  const partial = [
    medicines.data?.truncated && 'medicines',
    customers.data?.truncated && 'customers',
    employees.data?.truncated && 'employees',
    users.data?.truncated && 'user accounts',
    orders.data?.truncated && 'orders',
  ].filter((name): name is string => Boolean(name));

  return (
    <>
      <ControlBand
        greeting={`${greeting()}, ${firstName(user.name)}.`}
        status={contextLine(inventory)}
        actions={QUICK_ACTIONS.filter((action) => can(action.permission))}
        ledger={ledger}
      />

      {partial.length > 0 && (
        <Alert tone="warning" title="Some figures cover part of the data" className={styles.notice}>
          The dashboard loads at most {formatNumber(config.maxBulkPages * config.maxPageSize)} records per list, and there are more{' '}
          {partial.join(', ')}. Totals in the overview are exact; breakdowns use the loaded records (the newest, for orders).
        </Alert>
      )}

      <InventorySection
        medicines={medicines.data?.items}
        summary={inventory}
        categories={categories.map}
        loading={medicines.isPending}
        error={medicines.error}
        onRetry={() => void medicines.refetch()}
        truncated={Boolean(medicines.data?.truncated)}
      />

      <OrdersSection
        orders={orders.data?.items}
        total={orders.data?.total}
        truncated={Boolean(orders.data?.truncated)}
        loading={orders.isPending}
        fetching={orders.isFetching && !orders.isPending}
        error={orders.error}
        onRetry={() => void orders.refetch()}
        lookups={lookups}
        range={range}
        onRangeChange={setRange}
      />

      <PeopleSection
        currentUserId={user.id}
        users={{
          items: users.data?.items,
          total: users.data?.total,
          loading: users.isPending,
          error: users.error,
          onRetry: () => void users.refetch(),
        }}
        employees={{
          items: employees.data?.items,
          total: employees.data?.total,
          loading: employees.isPending,
          error: employees.error,
          onRetry: () => void employees.refetch(),
        }}
      />

      <BackendGaps />
    </>
  );
}

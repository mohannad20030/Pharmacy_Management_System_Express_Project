import { CalendarClock, CalendarX2, PackageMinus, Pill, Plus, ReceiptText, Tags, Truck, UserPlus, UsersRound } from 'lucide-react';
import { lazy, Suspense, useMemo } from 'react';
import { Link } from 'react-router';
import { customersApi } from '../../api/customers';
import { ordersApi } from '../../api/orders';
import { useAuth, useCurrentUser } from '../../auth/AuthProvider';
import { buttonClass, ButtonLink } from '../../components/ui/Button';
import { Panel } from '../../components/ui/Panel';
import { Skeleton } from '../../components/ui/States';
import { config } from '../../config';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import { useCategoryLookup, useCustomerLookup, useEmployeeLookup, useMedicineLookup } from '../../hooks/useLookups';
import { usePagedList, useRecordCount } from '../../hooks/useResource';
import { firstName, formatLongDate, formatNumber, greeting, pluralize } from '../../utils/format';
import { summarizeInventory } from '../../utils/inventory';
import { contextLine } from './contextLine';
import type { OrderLookups } from '../orders/orderLabels';
import styles from './Dashboard.module.css';
import { InventoryHealth } from './InventoryHealth';
import { MetricTile } from './MetricTile';
import { RecentOrders } from './RecentOrders';

const RECENT_ORDERS = 6;

const AdminDashboard = lazy(() => import('./admin/AdminDashboard'));

/**
 * ADMIN gets a separate control-center dashboard (system-wide figures, user accounts).
 * Every other role gets the operational dashboard below. The admin code is a separate chunk,
 * and its data hooks are also gated by permission, so other roles never request admin data.
 */
export default function DashboardPage() {
  const user = useCurrentUser();
  useDocumentTitle(user.role === 'ADMIN' ? 'Control center' : 'Dashboard');
  if (user.role === 'ADMIN') {
    return (
      <Suspense fallback={<DashboardFallback />}>
        <AdminDashboard />
      </Suspense>
    );
  }
  return <StaffDashboard />;
}

function DashboardFallback() {
  return (
    <div style={{ display: 'grid', gap: 16 }} aria-busy>
      <Skeleton height={220} radius={16} />
      <Skeleton height={56} radius={12} />
      <Skeleton height={320} radius={12} />
    </div>
  );
}

function StaffDashboard() {
  const user = useCurrentUser();
  const { can } = useAuth();

  const isStaff = can('orders:read');

  const medicines = useMedicineLookup();
  const categories = useCategoryLookup();
  const customers = useCustomerLookup();
  const employees = useEmployeeLookup();
  const customerCount = useRecordCount('customers', customersApi, can('customers:read'));
  const orderCount = useRecordCount('orders', ordersApi, can('orders:read'));
  const recentOrders = usePagedList('orders', ordersApi, { page: 1, limit: RECENT_ORDERS }, { newestFirst: true, enabled: isStaff });

  const summary = useMemo(() => (medicines.data ? summarizeInventory(medicines.data.items) : null), [medicines.data]);
  const context = contextLine(summary);

  const lookups: OrderLookups = {
    medicines: medicines.map,
    customers: customers.map,
    employees: employees.map,
    canReadCustomers: customers.enabled,
    canReadEmployees: employees.enabled,
  };

  const quickActions = [
    can('orders:create') && (
      <ButtonLink key="order" to="/orders/new" variant="primary" icon={<ReceiptText />}>
        New order
      </ButtonLink>
    ),
    can('medicines:create') && (
      <ButtonLink key="medicine" to="/medicines?new=1" icon={<Plus />}>
        Add medicine
      </ButtonLink>
    ),
    can('customers:create') && (
      <ButtonLink key="customer" to="/customers?new=1" icon={<UserPlus />}>
        Add customer
      </ButtonLink>
    ),
    can('suppliers:create') && (
      <ButtonLink key="supplier" to="/suppliers?new=1" icon={<Truck />}>
        Add supplier
      </ButtonLink>
    ),
    !isStaff && (
      <ButtonLink key="browse" to="/medicines" variant="primary" icon={<Pill />}>
        Browse medicines
      </ButtonLink>
    ),
  ].filter(Boolean);

  const latestCategoryCount = categories.data?.total;
  const inventoryLoading = medicines.isPending;

  return (
    <>
      <header className={styles.header}>
        <div className={styles.headerText}>
          <p className={styles.date}>{formatLongDate(new Date())}</p>
          <h1 className={styles.greeting}>
            {greeting()}, {firstName(user.name)}
          </h1>
          {isStaff ? (
            <p className={styles.context}>
              <span className={styles.contextDot} style={{ background: context.tone }} aria-hidden />
              {context.text}
            </p>
          ) : (
            <p className={styles.context}>Browse the pharmacy’s catalogue of medicines and categories.</p>
          )}
        </div>
        {quickActions.length > 0 && <div className={styles.quickActions}>{quickActions}</div>}
      </header>

      {isStaff ? (
        <>
          <section className={styles.metrics} aria-label="Key figures">
            <MetricTile
              label="Medicines"
              value={medicines.data?.total}
              loading={inventoryLoading}
              icon={<Pill />}
              to="/medicines"
              note={latestCategoryCount !== undefined ? `Across ${pluralize(latestCategoryCount, 'category', 'categories')}` : undefined}
            />
            {can('customers:read') && (
              <MetricTile
                label="Customers"
                value={customerCount.data}
                loading={customerCount.isPending}
                icon={<UsersRound />}
                to="/customers"
                note="Registered records"
              />
            )}
            <MetricTile
              label="Orders"
              value={orderCount.data}
              loading={orderCount.isPending}
              icon={<ReceiptText />}
              to="/orders"
              note="Recorded in total"
            />
            <MetricTile
              label="Low stock"
              value={summary ? summary.lowStock.length + summary.outOfStock.length : undefined}
              loading={inventoryLoading}
              icon={<PackageMinus />}
              tone={summary && summary.outOfStock.length > 0 ? 'danger' : summary?.lowStock.length ? 'warning' : 'calm'}
              note={
                summary
                  ? `${formatNumber(summary.outOfStock.length)} out of stock · ≤ ${config.lowStockThreshold} units`
                  : `≤ ${config.lowStockThreshold} units`
              }
            />
            <MetricTile
              label="Expired"
              value={summary?.expired.length}
              loading={inventoryLoading}
              icon={<CalendarX2 />}
              tone={summary?.expired.length ? 'danger' : 'calm'}
              note="Remove from sale"
            />
            <MetricTile
              label="Expiring soon"
              value={summary?.expiringSoon.length}
              loading={inventoryLoading}
              icon={<CalendarClock />}
              tone={summary?.expiringSoon.length ? 'warning' : 'calm'}
              note={`Within ${config.nearExpiryDays} days`}
            />
          </section>

          <div className={styles.grid}>
            <InventoryHealth
              summary={summary}
              loading={inventoryLoading}
              error={medicines.error}
              onRetry={() => void medicines.refetch()}
              truncated={Boolean(medicines.data?.truncated)}
            />
            <RecentOrders
              orders={recentOrders.data?.data}
              lookups={lookups}
              loading={recentOrders.isPending}
              error={recentOrders.error}
              onRetry={() => void recentOrders.refetch()}
              total={recentOrders.data?.pagination.total}
            />
          </div>
        </>
      ) : (
        <CatalogueOverview />
      )}
    </>
  );
}

/** Dashboard for accounts that can only browse (the CUSTOMER role). */
function CatalogueOverview() {
  const medicines = useMedicineLookup();
  const categories = useCategoryLookup();

  const available = medicines.data?.items.filter((medicine) => medicine.stock > 0).length;
  const counts = useMemo(() => {
    const map = new Map<number, number>();
    for (const medicine of medicines.data?.items ?? []) {
      if (medicine.category_id !== null) map.set(medicine.category_id, (map.get(medicine.category_id) ?? 0) + 1);
    }
    return map;
  }, [medicines.data]);

  return (
    <>
      <section className={`${styles.metrics} ${styles.metricsThree}`} aria-label="Catalogue figures">
        <MetricTile label="Medicines" value={medicines.data?.total} loading={medicines.isPending} icon={<Pill />} to="/medicines" note="In the catalogue" />
        <MetricTile label="Available now" value={available} loading={medicines.isPending} icon={<PackageMinus />} note="With stock on hand" />
        <MetricTile label="Categories" value={categories.data?.total} loading={categories.isPending} icon={<Tags />} to="/categories" note="Ways to browse" />
      </section>
      <Panel
        title="Categories"
        flush
        actions={
          <Link to="/categories" className={buttonClass({ variant: 'ghost', size: 'sm' })}>
            View all
          </Link>
        }
      >
        <ul className={styles.categoryList}>
          {(categories.data?.items ?? []).slice(0, 8).map((category) => (
            <li key={category.category_id} className={styles.categoryRow}>
              <span>{category.category_name}</span>
              <span className={styles.panelNote}>{pluralize(counts.get(category.category_id) ?? 0, 'medicine')}</span>
            </li>
          ))}
        </ul>
      </Panel>
    </>
  );
}

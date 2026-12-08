import { ArrowRight, ChartColumn, ReceiptText, Table2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link } from 'react-router';
import { DataTable, type Column } from '../../../components/table/DataTable';
import { buttonClass } from '../../../components/ui/Button';
import { Panel } from '../../../components/ui/Panel';
import { SegmentedControl } from '../../../components/ui/SegmentedControl';
import { EmptyState, ErrorState, Skeleton } from '../../../components/ui/States';
import type { Order } from '../../../types/models';
import {
  ACTIVITY_RANGES,
  rankOrders,
  summarizeActivity,
  type ActivityBucket,
  type ActivityRange,
} from '../../../utils/analytics';
import { formatDate, formatNumber, pluralize } from '../../../utils/format';
import { CustomerCell, employeeLabel, medicineLabel, type OrderLookups } from '../../orders/orderLabels';
import styles from './AdminDashboard.module.css';
import { Section } from './ControlBand';
import { MeterList } from './MeterList';
import { OrderActivityChart, OrderActivityTable } from './OrderActivityChart';

const TOP_MEDICINES = 5;
const LATEST_ROWS = 8;

interface OrdersSectionProps {
  orders: readonly Order[] | undefined;
  total: number | undefined;
  truncated: boolean;
  loading: boolean;
  fetching: boolean;
  error: unknown;
  onRetry: () => void;
  lookups: OrderLookups;
  range: ActivityRange;
  onRangeChange: (range: ActivityRange) => void;
}

const dayMonth = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short' });
const monthYear = new Intl.DateTimeFormat('en-GB', { month: 'short', year: 'numeric' });

/** Short enough for a stat value: "11 Nov", "10–16 Nov" for a week, "Nov 2026". */
function busiestLabel(bucket: ActivityBucket, range: ActivityRange): string {
  if (range === '30d') return dayMonth.format(bucket.start);
  if (range === '12m') return monthYear.format(bucket.start);
  return bucket.start.getMonth() === bucket.end.getMonth()
    ? `${bucket.start.getDate()}–${dayMonth.format(bucket.end)}`
    : `${dayMonth.format(bucket.start)} – ${dayMonth.format(bucket.end)}`;
}

export function OrdersSection(props: OrdersSectionProps) {
  const { orders, total, truncated, loading, fetching, error, onRetry, lookups, range, onRangeChange } = props;
  const [view, setView] = useState<'chart' | 'table'>('chart');
  const rangeInfo = ACTIVITY_RANGES.find((option) => option.value === range) ?? ACTIVITY_RANGES[1]!;

  const activity = useMemo(() => (orders ? summarizeActivity(orders, range) : null), [orders, range]);
  const topMedicines = useMemo(() => (activity ? rankOrders(activity.inRange, (order) => order.medicine_id).slice(0, TOP_MEDICINES) : []), [activity]);
  const byStaff = useMemo(() => (activity ? rankOrders(activity.inRange, (order) => order.employee_id) : []), [activity]);
  const latest = useMemo(() => (orders ? [...orders].sort((a, b) => b.order_id - a.order_id).slice(0, LATEST_ROWS) : []), [orders]);

  const scope = truncated && total !== undefined ? ` · latest ${formatNumber(orders?.length ?? 0)} of ${formatNumber(total)} orders` : '';

  const latestColumns: Column<Order>[] = [
    {
      key: 'id',
      header: 'Order',
      mobile: 'subtitle',
      width: '84px',
      cell: (order) => <span className={styles.orderId}>#{order.order_id}</span>,
    },
    { key: 'date', header: 'Date', mobile: 'meta', cell: (order) => formatDate(order.order_date) },
    {
      key: 'medicine',
      header: 'Medicine',
      mobile: 'title',
      cell: (order) => <span style={{ fontWeight: 500 }}>{medicineLabel(order, lookups)}</span>,
    },
    { key: 'qty', header: 'Qty', align: 'right', mobile: 'meta', mobileLabel: 'Quantity', cell: (order) => formatNumber(order.quantity) },
    { key: 'customer', header: 'Customer', mobile: 'meta', cell: (order) => <CustomerCell order={order} lookups={lookups} /> },
    { key: 'employee', header: 'Served by', mobile: 'meta', hideBelow: 'lg', cell: (order) => employeeLabel(order, lookups) },
  ];

  return (
    <>
      <Section
        id="orders"
        title="Orders"
        description={`By order date · ${rangeInfo.span}${scope}`}
        actions={
          <SegmentedControl
            label="Period"
            value={range}
            onChange={onRangeChange}
            options={ACTIVITY_RANGES.map(({ value, label }) => ({ value, label }))}
          />
        }
      >
        {error && !activity ? (
          <Panel>
            <ErrorState compact error={error} onRetry={onRetry} />
          </Panel>
        ) : (
          <div className={`${styles.split} ${styles.splitOrders}`}>
            <Panel
              title="Order activity"
              description={`Orders per ${rangeInfo.unit}`}
              headingLevel={3}
              actions={
                <SegmentedControl
                  label="Show as"
                  value={view}
                  onChange={setView}
                  options={[
                    { value: 'chart', label: 'Chart', icon: <ChartColumn aria-hidden /> },
                    { value: 'table', label: 'Table', icon: <Table2 aria-hidden /> },
                  ]}
                />
              }
            >
              {loading || !activity ? (
                <div style={{ display: 'grid', gap: 16 }}>
                  <Skeleton height={64} radius={8} />
                  <Skeleton height={220} radius={8} />
                </div>
              ) : (
                <>
                  <dl className={styles.stats}>
                    <div className={styles.stat}>
                      <dt className={styles.statLabel}>Orders</dt>
                      <dd className={styles.statValue}>{formatNumber(activity.orders)}</dd>
                      <dd className={styles.statDetail}>Last {rangeInfo.label}</dd>
                    </div>
                    <div className={styles.stat}>
                      <dt className={styles.statLabel}>Units sold</dt>
                      <dd className={styles.statValue}>{formatNumber(activity.units)}</dd>
                      <dd className={styles.statDetail}>
                        {activity.orders ? `${(activity.units / activity.orders).toFixed(1)} per order` : 'No orders'}
                      </dd>
                    </div>
                    <div className={styles.stat}>
                      <dt className={styles.statLabel}>Walk-in</dt>
                      <dd className={styles.statValue}>
                        {activity.orders ? `${Math.round((activity.walkIn / activity.orders) * 100)}%` : '—'}
                      </dd>
                      <dd className={styles.statDetail}>
                        {activity.orders ? `${formatNumber(activity.walkIn)} of ${formatNumber(activity.orders)} orders` : 'No orders'}
                      </dd>
                    </div>
                    <div className={styles.stat}>
                      <dt className={styles.statLabel}>Busiest {rangeInfo.unit}</dt>
                      <dd className={styles.statValue}>{activity.busiest ? busiestLabel(activity.busiest, range) : '—'}</dd>
                      <dd className={styles.statDetail}>{activity.busiest ? pluralize(activity.busiest.orders, 'order') : 'No orders'}</dd>
                    </div>
                  </dl>

                  {view === 'chart' ? (
                    <OrderActivityChart buckets={activity.buckets} range={range} unit={rangeInfo.unit} stale={fetching} />
                  ) : (
                    <OrderActivityTable buckets={activity.buckets} range={range} unit={rangeInfo.unit} />
                  )}

                  <p className={styles.chartNote}>
                    {view === 'chart' && activity.buckets[activity.buckets.length - 1]!.orders > 0 && (
                      <span className={styles.chartKey}>This {rangeInfo.unit}, still in progress</span>
                    )}
                    <span>Counted by each order’s date, not when it was entered.</span>
                  </p>
                </>
              )}
            </Panel>

            <Panel title="Top sellers & staff" description={`Same period · ${rangeInfo.span}`} headingLevel={3}>
              {loading || !activity ? (
                <div style={{ display: 'grid', gap: 14 }}>
                  {Array.from({ length: 6 }, (_, index) => (
                    <Skeleton key={index} height={index % 3 === 0 ? 10 : 22} width={index % 3 === 0 ? '40%' : '100%'} />
                  ))}
                </div>
              ) : activity.orders === 0 ? (
                <p className={styles.panelEmpty}>No orders are dated in this period.</p>
              ) : (
                <>
                  <p className={styles.subhead}>
                    <span>Most ordered medicines</span>
                    <span>Orders</span>
                  </p>
                  <MeterList
                    scale="max"
                    label="Most ordered medicines"
                    items={topMedicines.map((entry) => ({
                      key: entry.id,
                      label: lookups.medicines.get(entry.id)?.medicine_name ?? `Medicine #${entry.id}`,
                      detail: pluralize(entry.units, 'unit'),
                      value: entry.orders,
                    }))}
                  />
                  <hr className={styles.divider} />
                  <p className={styles.subhead}>
                    <span>Orders by staff member</span>
                    <span>Share</span>
                  </p>
                  <MeterList
                    label="Orders by staff member"
                    items={byStaff.map((entry) => ({
                      key: entry.id,
                      label: lookups.employees.get(entry.id)?.full_name ?? `Employee #${entry.id}`,
                      detail: lookups.employees.get(entry.id)?.role,
                      value: entry.orders,
                    }))}
                  />
                </>
              )}
            </Panel>
          </div>
        )}
      </Section>

      <Section
        id="latest-orders"
        title="Latest orders"
        description={total !== undefined ? `The ${Math.min(LATEST_ROWS, total)} most recent of ${formatNumber(total)}, by order number` : undefined}
        actions={
          <Link to="/orders" className={buttonClass({ variant: 'ghost', size: 'sm' })}>
            View all orders <ArrowRight aria-hidden />
          </Link>
        }
      >
        <Panel flush>
          <DataTable
            columns={latestColumns}
            rows={latest}
            getRowKey={(order) => order.order_id}
            caption="Latest orders"
            loading={loading}
            error={error}
            onRetry={onRetry}
            skeletonRows={5}
            empty={<EmptyState compact icon={<ReceiptText />} title="No orders yet" description="Sales recorded at the counter will appear here." />}
          />
        </Panel>
      </Section>
    </>
  );
}

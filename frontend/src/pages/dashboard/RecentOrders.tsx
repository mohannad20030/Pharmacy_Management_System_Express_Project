import { ArrowRight, ReceiptText } from 'lucide-react';
import { Link } from 'react-router';
import { buttonClass } from '../../components/ui/Button';
import { Panel } from '../../components/ui/Panel';
import { EmptyState, ErrorState, Skeleton } from '../../components/ui/States';
import type { Order } from '../../types/models';
import { formatDate, formatNumber } from '../../utils/format';
import { customerLabel, medicineLabel, type OrderLookups } from '../orders/orderLabels';
import styles from './Dashboard.module.css';

interface RecentOrdersProps {
  orders: Order[] | undefined;
  lookups: OrderLookups;
  loading: boolean;
  error: unknown;
  onRetry: () => void;
  total: number | undefined;
}

export function RecentOrders({ orders, lookups, loading, error, onRetry, total }: RecentOrdersProps) {
  return (
    <Panel
      title="Recent orders"
      description={total !== undefined ? `Latest of ${formatNumber(total)} recorded` : undefined}
      actions={
        <Link to="/orders" className={buttonClass({ variant: 'ghost', size: 'sm' })}>
          All orders <ArrowRight aria-hidden />
        </Link>
      }
      flush
    >
      {error && !orders ? (
        <ErrorState compact error={error} onRetry={onRetry} />
      ) : loading || !orders ? (
        <div>
          {Array.from({ length: 5 }, (_, index) => (
            <div key={index} className={styles.skeletonRow}>
              <Skeleton width="55%" />
              <Skeleton width="35%" height={10} />
            </div>
          ))}
        </div>
      ) : orders.length === 0 ? (
        <EmptyState compact icon={<ReceiptText />} title="No orders yet" description="Sales you record will show up here." />
      ) : (
        <ul className={styles.orders}>
          {orders.map((order) => (
            <li key={order.order_id} className={styles.orderRow}>
              <span className={styles.orderId}>#{order.order_id}</span>
              <div className={styles.orderMain}>
                <p className={styles.orderTitle}>
                  {medicineLabel(order, lookups)} <span className={styles.qty}>× {formatNumber(order.quantity)}</span>
                </p>
                <p className={styles.orderMeta}>{customerLabel(order, lookups) ?? 'Walk-in customer'}</p>
              </div>
              <span className={styles.orderDate}>{formatDate(order.order_date)}</span>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}

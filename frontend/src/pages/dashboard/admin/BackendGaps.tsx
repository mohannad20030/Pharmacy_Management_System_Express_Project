import { ArrowLeftRight, CircleDollarSign, ClipboardList, KeyRound, UserRoundCheck, type LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { Panel } from '../../../components/ui/Panel';
import { config } from '../../../config';
import { formatNumber } from '../../../utils/format';
import styles from './AdminDashboard.module.css';
import { Section } from './ControlBand';

interface Gap {
  icon: LucideIcon;
  name: string;
  why: ReactNode;
  fix: ReactNode;
}

/*
 * Metrics an admin would expect that the current API cannot supply. They are named here
 * instead of being estimated, so nothing on the dashboard is invented.
 */
const GAPS: Gap[] = [
  {
    icon: ClipboardList,
    name: 'Activity log',
    why: 'No record is kept of who created, changed or deleted what, or when.',
    fix: (
      <>
        An <code>audit_log</code> table written by each route, read through <code>GET /api/audit-log</code>.
      </>
    ),
  },
  {
    icon: CircleDollarSign,
    name: 'Revenue',
    why: 'Orders store a quantity but no sale price, so sales value over time cannot be totalled.',
    fix: (
      <>
        An <code>orders.unit_price</code> column, copied from <code>medicines.price</code> when the order is saved.
      </>
    ),
  },
  {
    icon: ArrowLeftRight,
    name: 'Stock movement',
    why: 'Stock is a single number. Orders do not reduce it and deliveries are not recorded.',
    fix: (
      <>
        Reduce <code>stock</code> in the order transaction, and log changes in a <code>stock_movements</code> table.
      </>
    ),
  },
  {
    icon: UserRoundCheck,
    name: 'Accounts linked to staff and customers',
    why: (
      <>
        The database links them through <code>user_id</code>, but the employees and customers endpoints do not return it.
      </>
    ),
    fix: (
      <>
        Add <code>user_id</code> to the <code>SELECT</code> in <code>routes/employees.ts</code> and <code>routes/customers.ts</code>.
      </>
    ),
  },
  {
    icon: KeyRound,
    name: 'Sign-ups and sign-ins',
    why: 'User accounts have no timestamps, so new registrations and last activity cannot be dated.',
    fix: (
      <>
        <code>created_at</code> and <code>last_login_at</code> columns on <code>users</code>.
      </>
    ),
  },
];

export function BackendGaps() {
  return (
    <Section
      id="backend-gaps"
      title="Not shown: needs backend support"
      description="These figures cannot be worked out from the current API, so they are left out rather than estimated."
    >
      <Panel
        flush
        footer={
          <p className={styles.note}>
            Every figure above is counted in the browser from the API’s list endpoints, up to {formatNumber(config.maxBulkPages * config.maxPageSize)}{' '}
            records per list. A summary endpoint, such as <code>GET /api/dashboard/summary</code>, would keep them exact and fast at any size.
          </p>
        }
      >
        <ul className={styles.gaps}>
          {GAPS.map(({ icon: Icon, name, why, fix }) => (
            <li key={name} className={styles.gap}>
              <span className={styles.gapName}>
                <Icon aria-hidden />
                {name}
              </span>
              <div className={styles.gapWhy}>
                <span className={styles.gapLabel}>Why it’s missing</span>
                {why}
              </div>
              <div className={styles.gapFix}>
                <span className={styles.gapLabel}>Smallest fix</span>
                {fix}
              </div>
            </li>
          ))}
        </ul>
      </Panel>
    </Section>
  );
}

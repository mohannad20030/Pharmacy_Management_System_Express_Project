import { ShieldCheck, type LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { formatLongDate, formatNumber } from '../../../utils/format';
import styles from './AdminDashboard.module.css';

export interface LedgerEntry {
  key: string;
  label: string;
  icon: LucideIcon;
  to: string;
  value: number | undefined;
  note: ReactNode;
  loading: boolean;
  failed: boolean;
}

export interface QuickAction {
  to: string;
  label: string;
  icon: LucideIcon;
}

interface ControlBandProps {
  greeting: string;
  status: { text: string; tone: string };
  actions: readonly QuickAction[];
  ledger: readonly LedgerEntry[];
}

/** The top of the control center: who and when, inventory status, shortcuts, and every table's size. */
export function ControlBand({ greeting, status, actions, ledger }: ControlBandProps) {
  return (
    <header className={styles.band}>
      <div className={styles.bandTop}>
        <div className={styles.identity}>
          <p className={styles.eyebrow}>
            <span className={styles.roleChip}>
              <ShieldCheck aria-hidden />
              Administrator
            </span>
            <span>{formatLongDate(new Date())}</span>
          </p>
          <h1 className={styles.title}>Control center</h1>
          <p className={styles.subtitle}>{greeting} Every figure here is counted from the pharmacy’s live records.</p>
          <p className={styles.status} role="status">
            <span className={styles.statusDot} style={{ background: status.tone }} aria-hidden />
            {status.text}
          </p>
        </div>

        {actions.length > 0 && (
          <nav className={styles.actions} aria-labelledby="admin-actions-title">
            <h2 id="admin-actions-title" className={styles.actionsLabel}>
              Quick actions
            </h2>
            <ul className={styles.actionGrid}>
              {actions.map(({ to, label, icon: Icon }) => (
                <li key={to}>
                  <Link to={to} className={styles.action}>
                    <Icon aria-hidden />
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        )}
      </div>

      <h2 className="visually-hidden">System overview</h2>
      <ul className={styles.ledger}>
        {ledger.map(({ key, label, icon: Icon, to, value, note, loading, failed }) => (
          <li key={key} className={styles.ledgerItem}>
            <Link to={to} className={styles.ledgerLink}>
              <span className={styles.ledgerLabel}>
                <Icon aria-hidden />
                {label}
              </span>
              {loading ? (
                <span className={styles.ledgerSkeleton} aria-label="Loading" />
              ) : (
                <span className={styles.ledgerValue}>{failed || value === undefined ? '—' : formatNumber(value)}</span>
              )}
              <span className={styles.ledgerNote}>{failed ? 'Could not load' : loading ? ' ' : note}</span>
            </Link>
          </li>
        ))}
      </ul>
    </header>
  );
}

/** A titled page section: an h2, one line on what it covers, and optional controls on the right. */
export function Section({
  id,
  title,
  description,
  actions,
  children,
}: {
  id: string;
  title: string;
  description?: ReactNode;
  actions?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className={styles.section} aria-labelledby={`${id}-title`} id={id}>
      <div className={styles.sectionHead}>
        <div className={styles.sectionTitles}>
          <h2 id={`${id}-title`} className={styles.sectionTitle}>
            {title}
          </h2>
          {description && <p className={styles.sectionDescription}>{description}</p>}
        </div>
        {actions && <div className={styles.sectionActions}>{actions}</div>}
      </div>
      {children}
    </section>
  );
}


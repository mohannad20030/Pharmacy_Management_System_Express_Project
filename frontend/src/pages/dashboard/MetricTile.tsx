import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { Skeleton } from '../../components/ui/States';
import { formatNumber } from '../../utils/format';
import styles from './Dashboard.module.css';

interface MetricTileProps {
  label: string;
  value: number | undefined;
  icon: ReactNode;
  note?: ReactNode;
  /** Icon color only: the number itself always stays in the text color. */
  tone?: 'default' | 'warning' | 'danger' | 'calm';
  to?: string;
  loading?: boolean;
  /** Display format for the value (default: a grouped whole number). */
  format?: (value: number) => string;
  /** Full-precision value shown on hover when the display is compacted. */
  title?: string;
}

/** A stat tile: label, the real number, one line of context. No invented trends. */
export function MetricTile({ label, value, icon, note, tone = 'default', to, loading, format = formatNumber, title }: MetricTileProps) {
  const content = (
    <>
      <div className={styles.metricTop}>
        <span className={styles.metricLabel}>{label}</span>
        <span className={styles.metricIcon} aria-hidden>
          {icon}
        </span>
      </div>
      {loading || value === undefined ? (
        <Skeleton width="48%" height={30} radius={6} />
      ) : (
        <span className={styles.metricValue} title={title}>
          {format(value)}
        </span>
      )}
      {note && <span className={styles.metricNote}>{note}</span>}
    </>
  );

  return to ? (
    <Link to={to} className={styles.metric} data-tone={tone}>
      {content}
    </Link>
  ) : (
    <div className={styles.metric} data-tone={tone}>
      {content}
    </div>
  );
}

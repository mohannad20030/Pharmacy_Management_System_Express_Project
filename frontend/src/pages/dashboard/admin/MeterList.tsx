import type { ReactNode } from 'react';
import { formatNumber } from '../../../utils/format';
import styles from './MeterList.module.css';

export interface MeterItem {
  key: string | number;
  label: ReactNode;
  /** A short secondary fact beside the name, e.g. "12 units". */
  detail?: ReactNode;
  value: number;
}

interface MeterListProps {
  items: readonly MeterItem[];
  /**
   * What a full bar means. 'total' (default): each bar is its share of the sum, and the share
   * is printed. 'max': bars are scaled to the largest value, for rankings.
   */
  scale?: 'total' | 'max';
  label: string;
}

/**
 * A name, a figure and a thin bar per row. One hue throughout: the rows' names carry identity,
 * so no categorical colors are needed, and every value is printed as text.
 */
export function MeterList({ items, scale = 'total', label }: MeterListProps) {
  const total = items.reduce((sum, item) => sum + item.value, 0);
  const max = Math.max(0, ...items.map((item) => item.value));
  const whole = scale === 'total' ? total : max;

  return (
    <ul className={styles.list} aria-label={label}>
      {items.map((item) => {
        const share = whole > 0 ? item.value / whole : 0;
        return (
          <li key={item.key} className={styles.row}>
            <div className={styles.text}>
              <span className={styles.name}>{item.label}</span>
              {item.detail && <span className={styles.detail}>{item.detail}</span>}
              <span className={styles.value}>{formatNumber(item.value)}</span>
              {scale === 'total' && (
                <span className={styles.share}>{total > 0 ? `${Math.round((item.value / total) * 100)}%` : '—'}</span>
              )}
            </div>
            <span className={styles.track} aria-hidden>
              {item.value > 0 && <span className={styles.fill} style={{ width: `${Math.max(share * 100, 1.5)}%` }} />}
            </span>
          </li>
        );
      })}
    </ul>
  );
}

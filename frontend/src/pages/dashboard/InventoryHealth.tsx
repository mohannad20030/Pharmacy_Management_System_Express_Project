import { ArrowRight, CircleCheck } from 'lucide-react';
import { Link } from 'react-router';
import { ExpiryBadge, StockBadge } from '../../components/status/StatusBadges';
import { buttonClass } from '../../components/ui/Button';
import { Panel } from '../../components/ui/Panel';
import { ErrorState, Skeleton } from '../../components/ui/States';
import { config } from '../../config';
import type { Medicine } from '../../types/models';
import { describeDaysUntil, formatDate, formatNumber, pluralize } from '../../utils/format';
import { getExpiryStatus, getStockStatus, type InventorySummary } from '../../utils/inventory';
import { cn } from '../../utils/cn';
import styles from './Dashboard.module.css';

interface Part {
  name: string;
  count: number;
  tone: 'good' | 'warning' | 'critical';
}

/** Thin segmented bar + legend rows. The rows carry every figure, so the bar has no text. */
export function Breakdown({ label, parts, total }: { label: string; parts: Part[]; total: number }) {
  const description = parts.map((part) => `${part.name}: ${part.count}`).join(', ');
  return (
    <div>
      <p className={styles.groupLabel}>{label}</p>
      <div className={styles.bar} role="img" aria-label={`${label}. ${description}.`}>
        {parts
          .filter((part) => part.count > 0)
          .map((part) => (
            <span
              key={part.name}
              className={cn(styles.segment, styles[part.tone])}
              style={{ flexGrow: part.count }}
              title={`${part.name}: ${part.count} of ${total}`}
            />
          ))}
      </div>
      <ul className={styles.legend}>
        {parts.map((part) => (
          <li key={part.name} className={styles.legendRow}>
            <span className={cn(styles.swatch, styles[part.tone])} aria-hidden />
            <span className={styles.legendName}>{part.name}</span>
            <span className={styles.legendCount}>{formatNumber(part.count)}</span>
            <span className={styles.legendShare}>{total ? `${Math.round((part.count / total) * 100)}%` : '—'}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function attentionDetail(medicine: Medicine): string {
  const expiry = getExpiryStatus(medicine.expiry_date);
  const stock = getStockStatus(medicine.stock);
  const parts: string[] = [];
  if (expiry.status !== 'ok' && expiry.days !== null) {
    parts.push(`${expiry.status === 'expired' ? 'Expired' : 'Expires'} ${formatDate(medicine.expiry_date)} (${describeDaysUntil(expiry.days)})`);
  }
  if (stock !== 'ok') parts.push(stock === 'out' ? 'No units left' : `${pluralize(medicine.stock, 'unit')} left`);
  return parts.join(' · ');
}

const ATTENTION_LIMIT = 6;

interface InventoryHealthProps {
  summary: InventorySummary | null;
  loading: boolean;
  error: unknown;
  onRetry: () => void;
  truncated: boolean;
}

export function InventoryHealth({ summary, loading, error, onRetry, truncated }: InventoryHealthProps) {
  const action = (
    <Link to="/medicines" className={buttonClass({ variant: 'ghost', size: 'sm' })}>
      Inventory <ArrowRight aria-hidden />
    </Link>
  );

  if (error && !summary) {
    return (
      <Panel title="Inventory health" actions={action}>
        <ErrorState compact error={error} onRetry={onRetry} />
      </Panel>
    );
  }

  return (
    <Panel
      title="Inventory health"
      description={
        summary
          ? `${truncated ? 'Based on the first' : 'Based on all'} ${pluralize(summary.total, 'medicine')} · low stock ≤ ${config.lowStockThreshold} units · expiring within ${config.nearExpiryDays} days`
          : 'Checking stock levels and expiry dates…'
      }
      actions={action}
    >
      {loading || !summary ? (
        <div style={{ display: 'grid', gap: 12 }}>
          <Skeleton height={8} radius={999} />
          <Skeleton width="60%" />
          <Skeleton width="50%" />
          <Skeleton height={8} radius={999} />
          <Skeleton width="55%" />
        </div>
      ) : (
        <>
          <div className={styles.healthGroups}>
            <Breakdown
              label="Stock level"
              total={summary.total}
              parts={[
                { name: 'In stock', count: summary.inStock.length, tone: 'good' },
                { name: 'Low stock', count: summary.lowStock.length, tone: 'warning' },
                { name: 'Out of stock', count: summary.outOfStock.length, tone: 'critical' },
              ]}
            />
            <Breakdown
              label="Shelf life"
              total={summary.total}
              parts={[
                {
                  name: 'Valid',
                  count: summary.total - summary.expiringSoon.length - summary.expired.length,
                  tone: 'good',
                },
                { name: 'Expiring soon', count: summary.expiringSoon.length, tone: 'warning' },
                { name: 'Expired', count: summary.expired.length, tone: 'critical' },
              ]}
            />
          </div>

          <div className={styles.attentionHead}>
            <p className={styles.groupLabel} style={{ margin: 0 }}>
              Needs attention · {formatNumber(summary.attention.length)}
            </p>
            {summary.attention.length > ATTENTION_LIMIT && (
              <span className={styles.panelNote}>Most urgent {ATTENTION_LIMIT} shown</span>
            )}
          </div>

          {summary.attention.length === 0 ? (
            <div className={styles.allClear}>
              <CircleCheck aria-hidden />
              Nothing is low, out of stock, expired or close to expiry.
            </div>
          ) : (
            <ul className={styles.attentionList}>
              {summary.attention.slice(0, ATTENTION_LIMIT).map((medicine) => {
                const expiry = getExpiryStatus(medicine.expiry_date).status;
                const stock = getStockStatus(medicine.stock);
                return (
                  <li key={medicine.medicine_id} className={styles.attentionItem}>
                    <div className={styles.attentionMain}>
                      <p className={styles.attentionName}>{medicine.medicine_name}</p>
                      <p className={styles.attentionDetail}>{attentionDetail(medicine)}</p>
                    </div>
                    <div className={styles.attentionBadges}>
                      {expiry !== 'ok' && <ExpiryBadge expiryDate={medicine.expiry_date} />}
                      {stock !== 'ok' && <StockBadge stock={medicine.stock} />}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </>
      )}
    </Panel>
  );
}

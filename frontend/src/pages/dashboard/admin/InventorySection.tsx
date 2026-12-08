import { ArrowRight, Banknote, Boxes, CalendarClock, CalendarX2, CircleCheck, CircleSlash, PackageMinus } from 'lucide-react';
import { useMemo } from 'react';
import { Link } from 'react-router';
import { ExpiryBadge, StockBadge, StockLevel } from '../../../components/status/StatusBadges';
import { DataTable, type Column } from '../../../components/table/DataTable';
import { buttonClass } from '../../../components/ui/Button';
import { Panel } from '../../../components/ui/Panel';
import { ErrorState, Skeleton } from '../../../components/ui/States';
import { config } from '../../../config';
import type { Category, Medicine } from '../../../types/models';
import { describeDaysUntil, formatDate, formatMoney, formatMoneyShort, formatNumber, pluralize } from '../../../utils/format';
import { getExpiryStatus, getStockStatus, type InventorySummary } from '../../../utils/inventory';
import { Breakdown } from '../InventoryHealth';
import { MetricTile } from '../MetricTile';
import styles from './AdminDashboard.module.css';
import { Section } from './ControlBand';
import { MeterList, type MeterItem } from './MeterList';

const ATTENTION_ROWS = 8;
const CATEGORY_ROWS = 5;

interface InventorySectionProps {
  medicines: readonly Medicine[] | undefined;
  summary: InventorySummary | null;
  categories: Map<number, Category>;
  loading: boolean;
  error: unknown;
  onRetry: () => void;
  truncated: boolean;
}

export function InventorySection({ medicines, summary, categories, loading, error, onRetry, truncated }: InventorySectionProps) {
  const totals = useMemo(() => {
    if (!medicines) return null;
    let units = 0;
    let value = 0;
    for (const medicine of medicines) {
      units += medicine.stock;
      value += Number(medicine.price) * medicine.stock;
    }
    return { units, value };
  }, [medicines]);

  // Units on the shelf per category: the five largest, then everything else folded together.
  const byCategory = useMemo<MeterItem[]>(() => {
    if (!medicines) return [];
    const units = new Map<number | null, number>();
    for (const medicine of medicines) units.set(medicine.category_id, (units.get(medicine.category_id) ?? 0) + medicine.stock);
    const ranked = [...units.entries()]
      .filter(([id]) => id !== null)
      .sort((a, b) => b[1] - a[1]);
    const items: MeterItem[] = ranked.slice(0, CATEGORY_ROWS).map(([id, value]) => ({
      key: id ?? 'none',
      label: categories.get(id!)?.category_name ?? `Category #${id}`,
      value,
    }));
    const rest = ranked.slice(CATEGORY_ROWS).reduce((sum, [, value]) => sum + value, 0);
    if (ranked.length > CATEGORY_ROWS) items.push({ key: 'other', label: `${ranked.length - CATEGORY_ROWS} other categories`, value: rest });
    const unfiled = units.get(null);
    if (unfiled !== undefined) items.push({ key: 'none', label: 'No category', value: unfiled });
    return items;
  }, [medicines, categories]);

  const categoryName = (medicine: Medicine) =>
    medicine.category_id === null ? 'No category' : (categories.get(medicine.category_id)?.category_name ?? `Category #${medicine.category_id}`);

  const columns: Column<Medicine>[] = [
    {
      key: 'name',
      header: 'Medicine',
      mobile: 'title',
      cell: (medicine) => <span style={{ fontWeight: 500 }}>{medicine.medicine_name}</span>,
    },
    {
      key: 'category',
      header: 'Category',
      mobile: 'subtitle',
      hideBelow: 'xl',
      cell: (medicine) => <span style={{ color: 'var(--color-text-secondary)' }}>{categoryName(medicine)}</span>,
    },
    {
      key: 'stock',
      header: 'Stock',
      align: 'right',
      mobile: 'meta',
      cell: (medicine) => <StockLevel stock={medicine.stock} />,
    },
    {
      key: 'expiry',
      header: 'Expires',
      mobile: 'meta',
      cell: (medicine) => {
        const { days } = getExpiryStatus(medicine.expiry_date);
        return (
          <span className={styles.cellStack}>
            <span>{formatDate(medicine.expiry_date)}</span>
            {days !== null && <span className={styles.cellMuted}>{describeDaysUntil(days)}</span>}
          </span>
        );
      },
    },
    {
      key: 'status',
      header: 'Issue',
      mobile: 'badge',
      cell: (medicine) => (
        <span className={styles.badges}>
          {getExpiryStatus(medicine.expiry_date).status !== 'ok' && <ExpiryBadge expiryDate={medicine.expiry_date} />}
          {getStockStatus(medicine.stock) !== 'ok' && <StockBadge stock={medicine.stock} />}
        </span>
      ),
    },
  ];

  const ready = Boolean(summary && totals);
  const tone = (count: number | undefined, level: 'warning' | 'danger') => (count ? level : 'calm');

  return (
    <Section
      id="inventory"
      title="Inventory intelligence"
      description={`Low stock ≤ ${config.lowStockThreshold} units · expiring within ${config.nearExpiryDays} days${
        truncated && summary ? ` · first ${formatNumber(summary.total)} medicines only` : ''
      }`}
      actions={
        <Link to="/medicines" className={buttonClass({ variant: 'ghost', size: 'sm' })}>
          Open inventory <ArrowRight aria-hidden />
        </Link>
      }
    >
      <div className={styles.kpis}>
        <MetricTile label="Units in stock" value={totals?.units} loading={!ready} icon={<Boxes />} note={summary ? `Across ${pluralize(summary.total, 'medicine')}` : undefined} />
        <MetricTile
          label="Stock value"
          value={totals?.value}
          loading={!ready}
          icon={<Banknote />}
          format={formatMoneyShort}
          title={totals ? formatMoney(totals.value) : undefined}
          note="At today’s list prices"
        />
        <MetricTile
          label="Low stock"
          value={summary?.lowStock.length}
          loading={!ready}
          icon={<PackageMinus />}
          tone={tone(summary?.lowStock.length, 'warning')}
          note={`1–${config.lowStockThreshold} units left`}
        />
        <MetricTile
          label="Out of stock"
          value={summary?.outOfStock.length}
          loading={!ready}
          icon={<CircleSlash />}
          tone={tone(summary?.outOfStock.length, 'danger')}
          note="Cannot be sold"
        />
        <MetricTile
          label="Expired"
          value={summary?.expired.length}
          loading={!ready}
          icon={<CalendarX2 />}
          tone={tone(summary?.expired.length, 'danger')}
          note="Remove from sale"
        />
        <MetricTile
          label="Expiring soon"
          value={summary?.expiringSoon.length}
          loading={!ready}
          icon={<CalendarClock />}
          tone={tone(summary?.expiringSoon.length, 'warning')}
          note={`Within ${config.nearExpiryDays} days`}
        />
      </div>

      {error && !summary ? (
        <Panel>
          <ErrorState compact error={error} onRetry={onRetry} />
        </Panel>
      ) : (
        <div className={`${styles.split} ${styles.splitInventory}`}>
          <Panel title="Stock health" description="Every medicine, by stock level and by shelf life" headingLevel={3}>
            {loading || !summary ? (
              <div style={{ display: 'grid', gap: 12 }}>
                <Skeleton height={8} radius={999} />
                <Skeleton width="60%" />
                <Skeleton width="45%" />
                <Skeleton height={8} radius={999} />
                <Skeleton width="55%" />
              </div>
            ) : (
              <>
                <div className={styles.healthBars}>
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
                      { name: 'Valid', count: summary.total - summary.expiringSoon.length - summary.expired.length, tone: 'good' },
                      { name: 'Expiring soon', count: summary.expiringSoon.length, tone: 'warning' },
                      { name: 'Expired', count: summary.expired.length, tone: 'critical' },
                    ]}
                  />
                </div>
                {byCategory.length > 0 && (
                  <>
                    <hr className={styles.divider} />
                    <p className={styles.subhead}>
                      <span>Units by category</span>
                      <span>Share of {formatNumber(totals?.units ?? 0)} units</span>
                    </p>
                    <MeterList items={byCategory} label="Units in stock by category" />
                  </>
                )}
              </>
            )}
          </Panel>

          <Panel
            title="Needs attention"
            description={
              summary
                ? summary.attention.length > 0
                  ? `${pluralize(summary.attention.length, 'medicine')} · most urgent first`
                  : 'Nothing to act on'
                : 'Checking stock and expiry dates…'
            }
            headingLevel={3}
            flush
            footer={
              summary && summary.attention.length > ATTENTION_ROWS ? (
                <span className={styles.footnote}>
                  Showing the {ATTENTION_ROWS} most urgent. The inventory page lists the rest.
                </span>
              ) : undefined
            }
          >
            {summary && summary.attention.length === 0 ? (
              <div className={styles.allClear}>
                <CircleCheck aria-hidden />
                No medicine is low, out of stock, expired or close to expiry.
              </div>
            ) : (
              <DataTable
                columns={columns}
                rows={summary?.attention.slice(0, ATTENTION_ROWS) ?? []}
                getRowKey={(medicine) => medicine.medicine_id}
                caption="Medicines that need attention"
                loading={loading || !summary}
                skeletonRows={5}
              />
            )}
          </Panel>
        </div>
      )}
    </Section>
  );
}

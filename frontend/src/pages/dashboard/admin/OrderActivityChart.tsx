import { useId, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from 'react';
import { useElementWidth } from '../../../hooks/useElementWidth';
import { bucketAxisLabel, bucketLabel, type ActivityBucket, type ActivityRange } from '../../../utils/analytics';
import { cn } from '../../../utils/cn';
import { formatNumber, pluralize } from '../../../utils/format';
import styles from './OrderActivityChart.module.css';

const HEIGHT = 232;
const MARGIN = { top: 14, right: 6, bottom: 30, left: 34 };
const MAX_BAR = 24;
const GAP = 2;
const RADIUS = 4;
/** Matches the tooltip's max-width in the stylesheet. */
const TOOLTIP_WIDTH = 184;
/** Below this width a tooltip cannot sit beside a column without covering others. */
const NARROW = 2 * TOOLTIP_WIDTH + 56;
/** Rough width of one axis label, used to decide how many labels fit. */
const LABEL_WIDTH: Record<ActivityRange, number> = { '30d': 46, '12w': 48, '12m': 36 };

/** Whole-number ticks (counts), at most 5 of them, from 0 to a round top value. */
function niceTicks(max: number): number[] {
  if (max <= 0) return [0, 1, 2, 3, 4];
  const steps = [1, 2, 5];
  for (let magnitude = 1; ; magnitude *= 10) {
    for (const base of steps) {
      const step = base * magnitude;
      const count = Math.ceil(max / step);
      if (count <= 4) return Array.from({ length: count + 1 }, (_, index) => index * step);
    }
  }
}

/** A column with a 4px rounded data end and a square foot on the baseline. */
function columnPath(x: number, y: number, width: number, height: number): string {
  const r = Math.min(RADIUS, width / 2, height);
  const bottom = y + height;
  return `M${x},${bottom}V${y + r}A${r},${r} 0 0 1 ${x + r},${y}H${x + width - r}A${r},${r} 0 0 1 ${x + width},${y + r}V${bottom}Z`;
}

interface OrderActivityChartProps {
  buckets: ActivityBucket[];
  range: ActivityRange;
  unit: string;
  /** Hold the previous render at reduced opacity while new data loads. */
  stale?: boolean;
}

export function OrderActivityChart({ buckets, range, unit, stale }: OrderActivityChartProps) {
  const [ref, width] = useElementWidth<HTMLDivElement>();
  const [active, setActive] = useState<number | null>(null);
  const descriptionId = useId();

  const plotWidth = Math.max(0, width - MARGIN.left - MARGIN.right);
  const plotHeight = HEIGHT - MARGIN.top - MARGIN.bottom;
  const max = Math.max(0, ...buckets.map((bucket) => bucket.orders));
  const ticks = niceTicks(max);
  const top = ticks[ticks.length - 1] ?? 1;
  const band = buckets.length ? plotWidth / buckets.length : 0;
  const barWidth = Math.max(2, Math.min(MAX_BAR, band - GAP));
  const baseline = MARGIN.top + plotHeight;
  const yFor = (value: number) => baseline - (value / top) * plotHeight;
  const centerFor = (index: number) => MARGIN.left + band * index + band / 2;

  // Label every nth period, counting back from the latest so the current one is always named.
  const every = band > 0 ? Math.max(1, Math.ceil(LABEL_WIDTH[range] / band)) : 1;
  const activeBucket = active !== null ? buckets[active] : undefined;

  const onPointer = (index: number) => (event: PointerEvent) => {
    if (event.pointerType !== 'mouse' || event.type === 'pointerenter') setActive(index);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const last = buckets.length - 1;
    const current = active ?? last;
    const next =
      event.key === 'ArrowLeft' ? Math.max(0, current - 1)
      : event.key === 'ArrowRight' ? Math.min(last, current + 1)
      : event.key === 'Home' ? 0
      : event.key === 'End' ? last
      : null;
    if (next === null) return;
    event.preventDefault();
    setActive(next);
  };

  // The tooltip sits beside the hovered column at the top of the plot, so it never covers the bar
  // or the figures above the chart. Narrow charts use the readout line above the plot instead.
  const narrow = width > 0 && width < NARROW;
  const tooltipAt = (center: number): { flip: boolean; style: CSSProperties } => {
    const offset = barWidth / 2 + 8;
    const flip = width - center - offset < TOOLTIP_WIDTH && center - offset >= TOOLTIP_WIDTH;
    return { flip, style: { left: flip ? center - offset : center + offset, top: MARGIN.top } };
  };

  const describe = (bucket: ActivityBucket) =>
    `${bucketLabel(bucket, range)}: ${pluralize(bucket.orders, 'order')}, ${pluralize(bucket.units, 'unit')}`;

  return (
    <div
      ref={ref}
      className={cn(styles.chart, stale && styles.stale)}
      tabIndex={0}
      role="group"
      aria-roledescription="chart"
      aria-label={`Orders per ${unit}`}
      aria-describedby={descriptionId}
      onKeyDown={onKeyDown}
      onFocus={() => setActive((current) => current ?? buckets.length - 1)}
      onBlur={() => setActive(null)}
      onPointerLeave={(event) => event.pointerType === 'mouse' && setActive(null)}
    >
      <p id={descriptionId} className="visually-hidden">
        Use the left and right arrow keys to read each {unit}. The table view lists every value.
      </p>
      <p className="visually-hidden" aria-live="polite">
        {activeBucket ? describe(activeBucket) : ''}
      </p>

      {/* On narrow charts a floating tooltip would cover the bars: a fixed readout line is used instead. */}
      {narrow && (
        <div className={styles.readout} aria-hidden>
          {activeBucket ? (
            <>
              <span className={styles.tooltipValue}>{pluralize(activeBucket.orders, 'order')}</span>
              <span className={styles.tooltipMeta}>{pluralize(activeBucket.units, 'unit')} sold</span>
              <span className={styles.readoutLabel}>{bucketLabel(activeBucket, range)}</span>
            </>
          ) : (
            <span className={styles.readoutLabel}>Tap a bar to see its figures.</span>
          )}
        </div>
      )}

      <div className={styles.plot}>
      {width > 0 && (
        <svg width={width} height={HEIGHT} className={styles.svg} aria-hidden>
          {/* Recessive hairline grid with its tick values */}
          {ticks.map((tick) => (
            <g key={tick}>
              <line
                x1={MARGIN.left}
                x2={width - MARGIN.right}
                y1={Math.round(yFor(tick)) + 0.5}
                y2={Math.round(yFor(tick)) + 0.5}
                className={tick === 0 ? styles.baseline : styles.grid}
              />
              <text x={MARGIN.left - 10} y={yFor(tick)} dy="0.32em" textAnchor="end" className={styles.tick}>
                {formatNumber(tick)}
              </text>
            </g>
          ))}

          {buckets.map((bucket, index) => {
            const x = centerFor(index) - barWidth / 2;
            const height = (bucket.orders / top) * plotHeight;
            const labelled = (buckets.length - 1 - index) % every === 0;
            const center = centerFor(index);
            const half = LABEL_WIDTH[range] / 2;
            const anchor = center + half > width ? 'end' : center - half < 0 ? 'start' : 'middle';
            const labelX = anchor === 'end' ? width : anchor === 'start' ? 0 : center;
            return (
              <g key={bucket.start.getTime()}>
                {bucket.orders > 0 && (
                  <path
                    d={columnPath(x, baseline - height, barWidth, height)}
                    className={cn(styles.bar, active === index && styles.barActive, bucket.current && styles.barCurrent)}
                  />
                )}
                {labelled && (
                  <text x={labelX} y={baseline + 19} textAnchor={anchor} className={cn(styles.tick, bucket.current && styles.tickCurrent)}>
                    {bucketAxisLabel(bucket, range)}
                  </text>
                )}
                {/* The hit area is the whole column band, far larger than the bar itself */}
                <rect
                  x={MARGIN.left + band * index}
                  y={MARGIN.top}
                  width={band}
                  height={plotHeight + MARGIN.bottom}
                  className={styles.hit}
                  onPointerEnter={onPointer(index)}
                  onPointerDown={onPointer(index)}
                />
              </g>
            );
          })}
        </svg>
      )}

      {max === 0 && width > 0 && <p className={styles.empty}>No orders are dated in this period.</p>}

      {activeBucket && !narrow && (
        <div className={cn(styles.tooltip, tooltipAt(centerFor(active!)).flip && styles.tooltipLeft)} style={tooltipAt(centerFor(active!)).style} role="presentation">
          <span className={styles.tooltipValue}>{pluralize(activeBucket.orders, 'order')}</span>
          <span className={styles.tooltipMeta}>{pluralize(activeBucket.units, 'unit')} sold</span>
          <span className={styles.tooltipLabel}>{bucketLabel(activeBucket, range)}</span>
        </div>
      )}
      </div>
    </div>
  );
}

/** The chart's table twin: every value, readable without hovering. */
export function OrderActivityTable({ buckets, range, unit }: { buckets: ActivityBucket[]; range: ActivityRange; unit: string }) {
  return (
    <div className={styles.tableWrap}>
      <table className={styles.table}>
        <caption className="visually-hidden">Orders and units per {unit}</caption>
        <thead>
          <tr>
            <th scope="col">{unit.charAt(0).toUpperCase() + unit.slice(1)}</th>
            <th scope="col" className={styles.num}>
              Orders
            </th>
            <th scope="col" className={styles.num}>
              Units
            </th>
          </tr>
        </thead>
        <tbody>
          {[...buckets].reverse().map((bucket) => (
            <tr key={bucket.start.getTime()} className={bucket.orders === 0 ? styles.quietRow : undefined}>
              <th scope="row">{bucketLabel(bucket, range)}</th>
              <td className={styles.num}>{formatNumber(bucket.orders)}</td>
              <td className={styles.num}>{formatNumber(bucket.units)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

import type { ReactNode } from 'react';
import { useIsMobile } from '../../hooks/useMediaQuery';
import { cn } from '../../utils/cn';
import { ErrorState } from '../ui/States';
import styles from './DataTable.module.css';

export interface Column<T> {
  key: string;
  header: ReactNode;
  cell: (row: T) => ReactNode;
  align?: 'left' | 'right' | 'center';
  width?: string;
  /** Hide this column on narrower desktop/tablet tables. */
  hideBelow?: 'lg' | 'xl';
  /**
   * How the column appears on phones, where rows become cards:
   * 'title' and 'subtitle' head the card, 'badge' sits under them, 'meta' goes into the
   * label/value grid, 'hidden' is left out.
   */
  mobile?: 'title' | 'subtitle' | 'badge' | 'meta' | 'hidden';
  /** Label used in the card's meta grid, when the header is not plain text. */
  mobileLabel?: string;
}

interface DataTableProps<T> {
  columns: ReadonlyArray<Column<T>>;
  rows: readonly T[];
  getRowKey: (row: T) => string | number;
  caption: string;
  loading?: boolean;
  /** A background refetch (e.g. a page change): shows a thin progress bar. */
  fetching?: boolean;
  error?: unknown;
  onRetry?: () => void;
  empty?: ReactNode;
  rowActions?: (row: T) => ReactNode;
  skeletonRows?: number;
  /** Key of a row to flash briefly, e.g. a record that was just created. */
  highlightKey?: string | number | null;
}

export function DataTable<T>({
  columns,
  rows,
  getRowKey,
  caption,
  loading,
  fetching,
  error,
  onRetry,
  empty,
  rowActions,
  skeletonRows = 6,
  highlightKey = null,
}: DataTableProps<T>) {
  const isMobile = useIsMobile();

  if (error && rows.length === 0) return <ErrorState error={error} onRetry={onRetry} />;

  const showEmpty = !loading && rows.length === 0;

  return (
    <div className={styles.wrap} aria-busy={loading || fetching || undefined}>
      {fetching && !loading && <div className={styles.progress} role="progressbar" aria-label="Loading" />}
      {showEmpty ? (
        empty
      ) : isMobile ? (
        <MobileCards
          columns={columns}
          rows={rows}
          getRowKey={getRowKey}
          loading={loading}
          rowActions={rowActions}
          skeletonRows={skeletonRows}
          caption={caption}
          highlightKey={highlightKey}
        />
      ) : (
        <div className={styles.scroller}>
          <table className={styles.table}>
            <caption className="visually-hidden">{caption}</caption>
            <thead>
              <tr>
                {columns.map((column) => (
                  <th
                    key={column.key}
                    scope="col"
                    style={{ width: column.width }}
                    className={cn(
                      column.align === 'right' && styles.right,
                      column.align === 'center' && styles.center,
                      column.hideBelow === 'lg' && styles.hideLg,
                      column.hideBelow === 'xl' && styles.hideXl,
                    )}
                  >
                    {column.header}
                  </th>
                ))}
                {rowActions && (
                  <th scope="col" className={styles.actionsCell}>
                    <span className="visually-hidden">Actions</span>
                  </th>
                )}
              </tr>
            </thead>
            <tbody>
              {loading
                ? Array.from({ length: skeletonRows }, (_, rowIndex) => (
                    <tr key={`skeleton-${rowIndex}`}>
                      {columns.map((column, columnIndex) => (
                        <td
                          key={column.key}
                          className={cn(column.hideBelow === 'lg' && styles.hideLg, column.hideBelow === 'xl' && styles.hideXl)}
                        >
                          <span
                            className={styles.skeletonCell}
                            style={{
                              width: columnIndex === 0 ? '70%' : `${40 + ((rowIndex * 17 + columnIndex * 23) % 40)}%`,
                              marginLeft: column.align === 'right' ? 'auto' : undefined,
                            }}
                          />
                        </td>
                      ))}
                      {rowActions && <td className={styles.actionsCell} />}
                    </tr>
                  ))
                : rows.map((row) => (
                    <tr key={getRowKey(row)} className={highlightKey !== null && getRowKey(row) === highlightKey ? styles.highlight : undefined}>
                      {columns.map((column) => (
                        <td
                          key={column.key}
                          className={cn(
                            column.align === 'right' && styles.right,
                            column.align === 'center' && styles.center,
                            column.hideBelow === 'lg' && styles.hideLg,
                            column.hideBelow === 'xl' && styles.hideXl,
                          )}
                        >
                          {column.cell(row)}
                        </td>
                      ))}
                      {rowActions && (
                        <td className={styles.actionsCell}>
                          <div className={styles.actions}>{rowActions(row)}</div>
                        </td>
                      )}
                    </tr>
                  ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function MobileCards<T>({
  columns,
  rows,
  getRowKey,
  loading,
  rowActions,
  skeletonRows,
  caption,
  highlightKey,
}: Pick<DataTableProps<T>, 'columns' | 'rows' | 'getRowKey' | 'loading' | 'rowActions' | 'skeletonRows' | 'caption' | 'highlightKey'>) {
  const title = columns.find((column) => column.mobile === 'title') ?? columns[0];
  const subtitle = columns.find((column) => column.mobile === 'subtitle');
  const badges = columns.filter((column) => column.mobile === 'badge');
  const meta = columns.filter(
    (column) => column !== title && column !== subtitle && column.mobile !== 'badge' && column.mobile !== 'hidden',
  );

  if (loading) {
    return (
      <ul className={styles.cards} aria-label={caption}>
        {Array.from({ length: Math.min(skeletonRows ?? 4, 5) }, (_, index) => (
          <li key={index} className={styles.card}>
            <span className={styles.skeletonCell} style={{ width: '55%', height: 14 }} />
            <span className={styles.skeletonCell} style={{ width: '35%', marginTop: 10 }} />
            <span className={styles.skeletonCell} style={{ width: '80%', marginTop: 14 }} />
          </li>
        ))}
      </ul>
    );
  }

  return (
    <ul className={styles.cards} aria-label={caption}>
      {rows.map((row) => (
        <li key={getRowKey(row)} className={cn(styles.card, highlightKey !== null && getRowKey(row) === highlightKey && styles.highlight)}>
          <div className={styles.cardHead}>
            <div className={styles.cardTitle}>
              {title?.cell(row)}
              {subtitle && <div className={styles.cardSubtitle}>{subtitle.cell(row)}</div>}
            </div>
          </div>
          {badges.length > 0 && (
            <div className={styles.cardBadges}>
              {badges.map((column) => (
                <span key={column.key}>{column.cell(row)}</span>
              ))}
            </div>
          )}
          {meta.length > 0 && (
            <dl className={styles.cardMeta}>
              {meta.map((column) => (
                <div key={column.key}>
                  <dt>{column.mobileLabel ?? column.header}</dt>
                  <dd>{column.cell(row)}</dd>
                </div>
              ))}
            </dl>
          )}
          {rowActions && <div className={styles.cardActions}>{rowActions(row)}</div>}
        </li>
      ))}
    </ul>
  );
}

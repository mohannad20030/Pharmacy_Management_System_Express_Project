import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useId } from 'react';
import { PAGE_SIZES } from '../../hooks/usePagination';
import { useIsMobile } from '../../hooks/useMediaQuery';
import type { Pagination as PaginationMeta } from '../../types/api';
import { formatNumber } from '../../utils/format';
import { Button } from '../ui/Button';
import styles from './Pagination.module.css';

interface PaginationProps {
  meta: PaginationMeta | undefined;
  onPageChange: (page: number) => void;
  onLimitChange: (limit: number) => void;
  noun?: string;
}

/** Page numbers with ellipses: 1 … 4 5 6 … 12 */
function pageList(current: number, total: number): Array<number | 'gap'> {
  if (total <= 7) return Array.from({ length: total }, (_, index) => index + 1);
  const pages = new Set([1, total, current - 1, current, current + 1]);
  const sorted = [...pages].filter((page) => page >= 1 && page <= total).sort((a, b) => a - b);
  const result: Array<number | 'gap'> = [];
  sorted.forEach((page, index) => {
    const previous = sorted[index - 1];
    if (previous !== undefined && page - previous > 1) result.push('gap');
    result.push(page);
  });
  return result;
}

export function Pagination({ meta, onPageChange, onLimitChange, noun = 'records' }: PaginationProps) {
  const isMobile = useIsMobile();
  const sizeId = useId();
  if (!meta || meta.total === 0) return null;

  const { total, page, limit } = meta;
  const totalPages = Math.max(1, meta.totalPages);
  const from = (page - 1) * limit + 1;
  const to = Math.min(total, page * limit);

  return (
    <nav className={styles.bar} aria-label="Pagination">
      <p className={styles.summary}>
        {from > total ? (
          <>No {noun} on this page</>
        ) : (
          <>
            <strong>
              {formatNumber(from)}–{formatNumber(to)}
            </strong>{' '}
            of <strong>{formatNumber(total)}</strong> {noun}
          </>
        )}
      </p>
      <div className={styles.controls}>
        <div className={styles.size}>
          <label htmlFor={sizeId}>Rows per page</label>
          <select id={sizeId} value={limit} onChange={(event) => onLimitChange(Number(event.target.value))} aria-label="Rows per page">
            {PAGE_SIZES.map((size) => (
              <option key={size} value={size}>
                {size}
              </option>
            ))}
          </select>
        </div>
        <div className={styles.pages}>
          <Button
            variant="ghost"
            size="sm"
            iconOnly
            icon={<ChevronLeft />}
            aria-label="Previous page"
            disabled={page <= 1}
            onClick={() => onPageChange(page - 1)}
          />
          {isMobile ? (
            <span className={styles.compactLabel}>
              Page {page} of {totalPages}
            </span>
          ) : (
            pageList(page, totalPages).map((entry, index) =>
              entry === 'gap' ? (
                <span key={`gap-${index}`} className={styles.ellipsis} aria-hidden>
                  …
                </span>
              ) : (
                <button
                  key={entry}
                  type="button"
                  className={styles.page}
                  aria-current={entry === page ? 'page' : undefined}
                  aria-label={`Page ${entry}`}
                  onClick={() => onPageChange(entry)}
                >
                  {entry}
                </button>
              ),
            )
          )}
          <Button
            variant="ghost"
            size="sm"
            iconOnly
            icon={<ChevronRight />}
            aria-label="Next page"
            disabled={page >= totalPages}
            onClick={() => onPageChange(page + 1)}
          />
        </div>
      </div>
    </nav>
  );
}

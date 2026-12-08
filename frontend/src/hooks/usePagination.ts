import { useCallback } from 'react';
import { useSearchParams } from 'react-router';
import { config } from '../config';

export const PAGE_SIZES = [10, 25, 50, 100] as const;

/** Page and page size live in the URL, so a refresh or a shared link keeps the view. */
export function usePagination(defaultLimit = 10) {
  const [params, setParams] = useSearchParams();

  const page = Math.max(1, Number.parseInt(params.get('page') ?? '1', 10) || 1);
  const rawLimit = Number.parseInt(params.get('limit') ?? String(defaultLimit), 10) || defaultLimit;
  const limit = Math.min(config.maxPageSize, Math.max(1, rawLimit));

  const update = useCallback(
    (next: { page?: number; limit?: number }) => {
      setParams(
        (current) => {
          const copy = new URLSearchParams(current);
          if (next.page !== undefined) {
            if (next.page <= 1) copy.delete('page');
            else copy.set('page', String(next.page));
          }
          if (next.limit !== undefined) {
            if (next.limit === defaultLimit) copy.delete('limit');
            else copy.set('limit', String(next.limit));
          }
          return copy;
        },
        { replace: true },
      );
    },
    [setParams, defaultLimit],
  );

  return {
    page,
    limit,
    setPage: (nextPage: number) => update({ page: nextPage }),
    setLimit: (nextLimit: number) => update({ page: 1, limit: nextLimit }),
  };
}

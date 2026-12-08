import { config } from '../config';
import type { ItemResponse, MessageResponse, PageParams, PageResponse } from '../types/api';
import { request } from './client';

export interface BulkResult<T> {
  items: T[];
  total: number;
  /** True when the table holds more rows than the bulk-load safety cap allows. */
  truncated: boolean;
}

type ListFn<T> = (params: PageParams, signal?: AbortSignal) => Promise<PageResponse<T>>;

const range = (from: number, to: number) => Array.from({ length: Math.max(0, to - from + 1) }, (_, index) => from + index);

/**
 * Loads every record, 100 at a time (the API maximum), up to config.maxBulkPages pages.
 * The API has no search, lookup or summary endpoints, so dropdowns and dashboards need this.
 */
export async function loadAll<T>(list: ListFn<T>, signal?: AbortSignal): Promise<BulkResult<T>> {
  const limit = config.maxPageSize;
  const first = await list({ page: 1, limit }, signal);
  const { total, totalPages } = first.pagination;
  const lastPage = Math.min(totalPages, config.maxBulkPages);
  const rest = await Promise.all(range(2, lastPage).map((page) => list({ page, limit }, signal)));
  return {
    items: [...first.data, ...rest.flatMap((result) => result.data)],
    total,
    truncated: totalPages > lastPage,
  };
}

/**
 * Like loadAll, but when the table is larger than the cap it keeps the newest records
 * (the last pages, since the API sorts by id ascending) instead of the oldest.
 */
export async function loadLatest<T>(list: ListFn<T>, signal?: AbortSignal): Promise<BulkResult<T>> {
  const limit = config.maxPageSize;
  const head = await list({ page: 1, limit: 1 }, signal);
  const total = head.pagination.total;
  const totalPages = Math.ceil(total / limit);
  const firstPage = Math.max(1, totalPages - config.maxBulkPages + 1);
  const pages = await Promise.all(range(firstPage, totalPages).map((page) => list({ page, limit }, signal)));
  return { items: pages.flatMap((result) => result.data), total, truncated: firstPage > 1 };
}

/**
 * The six CRUD resources share one REST shape (routes/*.ts):
 * GET /?page&limit, GET /:id, POST /, PUT /:id (full body), DELETE /:id.
 */
export function createResourceApi<T, Input>(path: string) {
  const list = (params: PageParams, signal?: AbortSignal) =>
    request<PageResponse<T>>('GET', path, { query: { page: params.page, limit: params.limit }, signal });

  return {
    path,

    list,

    get: async (id: number, signal?: AbortSignal) =>
      (await request<ItemResponse<T>>('GET', `${path}/${id}`, { signal })).data,

    create: (input: Input) => request<ItemResponse<T>>('POST', path, { body: input }),

    update: (id: number, input: Input) => request<ItemResponse<T>>('PUT', `${path}/${id}`, { body: input }),

    remove: (id: number) => request<MessageResponse>('DELETE', `${path}/${id}`),

    /** Every record, for dropdowns, lookups and inventory checks (see loadAll). */
    listAll: (signal?: AbortSignal) => loadAll(list, signal),

    /** The most recent records by id (see loadLatest). */
    listLatest: (signal?: AbortSignal) => loadLatest(list, signal),

    /**
     * The API always sorts by id ascending. This returns pages newest-first by reading the
     * one or two ascending pages that cover the requested window and reversing it.
     */
    listNewestFirst: async (params: PageParams, signal?: AbortSignal): Promise<PageResponse<T>> => {
      const { page, limit } = params;
      const head = await list({ page: 1, limit: 1 }, signal);
      const total = head.pagination.total;
      const totalPages = Math.max(1, Math.ceil(total / limit));

      const end = total - (page - 1) * limit; // exclusive, in ascending order
      const start = Math.max(0, end - limit);
      if (end <= 0) {
        return { success: true, data: [], pagination: { total, page, limit, totalPages } };
      }

      const firstPage = Math.floor(start / limit) + 1;
      const lastPage = Math.floor((end - 1) / limit) + 1;
      const pages = await Promise.all(
        Array.from({ length: lastPage - firstPage + 1 }, (_, index) => list({ page: firstPage + index, limit }, signal)),
      );

      const offset = (firstPage - 1) * limit;
      const rows = pages.flatMap((pageResult) => pageResult.data);
      const data = rows.slice(start - offset, end - offset).reverse();

      return { success: true, data, pagination: { total, page, limit, totalPages } };
    },
  };
}

export type ResourceApi<T, Input> = ReturnType<typeof createResourceApi<T, Input>>;

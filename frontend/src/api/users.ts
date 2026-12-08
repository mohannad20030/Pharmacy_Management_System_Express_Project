import type { ItemResponse, PageParams, PageResponse } from '../types/api';
import type { User } from '../types/models';
import { request } from './client';
import { loadAll } from './resource';

// The API only exposes reading users: there are no create, update or delete endpoints.
const list = (params: PageParams, signal?: AbortSignal) =>
  request<PageResponse<User>>('GET', '/api/users', { query: { page: params.page, limit: params.limit }, signal });

export const usersApi = {
  list,

  /** Every account (bulk-loaded in pages of 100), for the admin dashboard's role breakdown. */
  listAll: (signal?: AbortSignal) => loadAll(list, signal),

  get: async (id: number, signal?: AbortSignal) =>
    (await request<ItemResponse<User>>('GET', `/api/users/${id}`, { signal })).data,
};

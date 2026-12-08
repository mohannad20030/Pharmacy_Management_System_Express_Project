import type { PageParams } from '../types/api';

export type ResourceName = 'categories' | 'medicines' | 'suppliers' | 'customers' | 'employees' | 'orders' | 'users';

/** One place for every TanStack Query key, so invalidation always matches. */
export const queryKeys = {
  me: ['auth', 'me'] as const,
  resource: (name: ResourceName) => [name] as const,
  list: (name: ResourceName, params: PageParams) => [name, 'list', params] as const,
  newest: (name: ResourceName, params: PageParams) => [name, 'newest', params] as const,
  all: (name: ResourceName) => [name, 'all'] as const,
  latest: (name: ResourceName) => [name, 'latest'] as const,
  detail: (name: ResourceName, id: number) => [name, 'detail', id] as const,
  count: (name: ResourceName) => [name, 'count'] as const,
};

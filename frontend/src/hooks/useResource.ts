import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { queryKeys, type ResourceName } from '../api/queryKeys';
import type { BulkResult, ResourceApi } from '../api/resource';
import type { PageParams } from '../types/api';

/*
 * Shared data hooks for the CRUD resources. Each screen passes its api module, so caching,
 * pagination and invalidation behave the same everywhere.
 */

export function usePagedList<T, Input>(
  name: ResourceName,
  api: ResourceApi<T, Input>,
  params: PageParams,
  options: { enabled?: boolean; newestFirst?: boolean } = {},
) {
  const { enabled = true, newestFirst = false } = options;
  return useQuery({
    queryKey: newestFirst ? queryKeys.newest(name, params) : queryKeys.list(name, params),
    queryFn: ({ signal }) => (newestFirst ? api.listNewestFirst(params, signal) : api.list(params, signal)),
    placeholderData: keepPreviousData,
    enabled,
  });
}

interface BulkApi<T> {
  listAll: (signal?: AbortSignal) => Promise<BulkResult<T>>;
  listLatest?: (signal?: AbortSignal) => Promise<BulkResult<T>>;
}

/** Every record of a resource (bulk-loaded in pages of 100), for dropdowns and lookups. */
export function useAllRecords<T>(name: ResourceName, api: BulkApi<T>, enabled = true) {
  return useQuery({
    queryKey: queryKeys.all(name),
    queryFn: ({ signal }) => api.listAll(signal),
    staleTime: 60_000,
    enabled,
  });
}

/** The total row count, read from pagination metadata with a 1-row request. */
/** The newest records of a resource (up to the bulk cap), for activity charts. */
export function useLatestRecords<T>(name: ResourceName, api: Required<BulkApi<T>>, enabled = true) {
  return useQuery({
    queryKey: queryKeys.latest(name),
    queryFn: ({ signal }) => api.listLatest(signal),
    staleTime: 60_000,
    enabled,
  });
}

export function useRecordCount<T, Input>(name: ResourceName, api: ResourceApi<T, Input>, enabled = true) {
  return useQuery({
    queryKey: queryKeys.count(name),
    queryFn: ({ signal }) => api.list({ page: 1, limit: 1 }, signal),
    select: (response) => response.pagination.total,
    enabled,
  });
}

export function useRecord<T, Input>(name: ResourceName, api: ResourceApi<T, Input>, id: number | null) {
  return useQuery({
    queryKey: queryKeys.detail(name, id ?? 0),
    queryFn: ({ signal }) => api.get(id!, signal),
    enabled: id !== null && id > 0,
  });
}

/**
 * Records that display another resource's data. When a resource changes, its dependents
 * are refreshed too (e.g. renaming a medicine changes how orders are labelled).
 */
const DEPENDENTS: Partial<Record<ResourceName, ResourceName[]>> = {
  categories: ['medicines'],
  medicines: ['orders'],
  customers: ['orders'],
  employees: ['orders'],
};

export function useResourceMutations<T, Input>(name: ResourceName, api: ResourceApi<T, Input>) {
  const queryClient = useQueryClient();

  const invalidate = () => {
    for (const resource of [name, ...(DEPENDENTS[name] ?? [])]) {
      void queryClient.invalidateQueries({ queryKey: queryKeys.resource(resource) });
    }
  };

  const create = useMutation({
    mutationFn: (input: Input) => api.create(input),
    onSuccess: invalidate,
  });

  const update = useMutation({
    mutationFn: ({ id, input }: { id: number; input: Input }) => api.update(id, input),
    onSuccess: invalidate,
  });

  const remove = useMutation({
    mutationFn: (id: number) => api.remove(id),
    onSuccess: invalidate,
  });

  return { create, update, remove };
}

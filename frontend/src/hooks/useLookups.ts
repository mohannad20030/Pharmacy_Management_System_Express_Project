import { useMemo } from 'react';
import { categoriesApi } from '../api/categories';
import { customersApi } from '../api/customers';
import { employeesApi } from '../api/employees';
import { medicinesApi } from '../api/medicines';
import { useAuth } from '../auth/AuthProvider';
import { useAllRecords } from './useResource';

/*
 * Orders and medicines reference other records only by id. These hooks load the referenced
 * lists once (cached) and index them, so tables can show names instead of numbers.
 * Each lookup is only requested when the role is allowed to read that resource.
 */

function useIndexed<T>(items: readonly T[] | undefined, key: (item: T) => number) {
  return useMemo(() => new Map((items ?? []).map((item) => [key(item), item])), [items, key]);
}

const categoryKey = (item: { category_id: number }) => item.category_id;
const medicineKey = (item: { medicine_id: number }) => item.medicine_id;
const customerKey = (item: { customer_id: number }) => item.customer_id;
const employeeKey = (item: { employee_id: number }) => item.employee_id;

export function useCategoryLookup() {
  const { can } = useAuth();
  const query = useAllRecords('categories', categoriesApi, can('categories:read'));
  return { ...query, map: useIndexed(query.data?.items, categoryKey) };
}

export function useMedicineLookup() {
  const { can } = useAuth();
  const query = useAllRecords('medicines', medicinesApi, can('medicines:read'));
  return { ...query, map: useIndexed(query.data?.items, medicineKey) };
}

export function useCustomerLookup() {
  const { can } = useAuth();
  const enabled = can('customers:read');
  const query = useAllRecords('customers', customersApi, enabled);
  return { ...query, enabled, map: useIndexed(query.data?.items, customerKey) };
}

export function useEmployeeLookup() {
  const { can } = useAuth();
  const enabled = can('employees:read');
  const query = useAllRecords('employees', employeesApi, enabled);
  return { ...query, enabled, map: useIndexed(query.data?.items, employeeKey) };
}

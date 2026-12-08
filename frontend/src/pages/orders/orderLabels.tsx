import { Badge } from '../../components/ui/Badge';
import type { Customer, Employee, Medicine, Order } from '../../types/models';

/*
 * Orders store only ids. These helpers turn them into names using the cached lookups, and
 * fall back to "#id" when the role cannot read that resource or the record is not loaded.
 */

export interface OrderLookups {
  medicines: Map<number, Medicine>;
  customers: Map<number, Customer>;
  employees: Map<number, Employee>;
  canReadCustomers: boolean;
  canReadEmployees: boolean;
}

export function medicineLabel(order: Order, lookups: OrderLookups): string {
  return lookups.medicines.get(order.medicine_id)?.medicine_name ?? `Medicine #${order.medicine_id}`;
}

export function customerLabel(order: Order, lookups: OrderLookups): string | null {
  if (order.customer_id === null) return null;
  return lookups.customers.get(order.customer_id)?.full_name ?? `Customer #${order.customer_id}`;
}

export function employeeLabel(order: Order, lookups: OrderLookups): string {
  return lookups.employees.get(order.employee_id)?.full_name ?? `Employee #${order.employee_id}`;
}

export function CustomerCell({ order, lookups }: { order: Order; lookups: OrderLookups }) {
  const label = customerLabel(order, lookups);
  return label === null ? <Badge tone="outline">Walk-in</Badge> : <>{label}</>;
}

/** Quantity × today's list price. The API stores no sale price, so this is only an estimate. */
export function estimatedValue(order: Order, lookups: OrderLookups): number | null {
  const medicine = lookups.medicines.get(order.medicine_id);
  return medicine ? Number(medicine.price) * order.quantity : null;
}

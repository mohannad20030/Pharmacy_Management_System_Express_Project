import { USER_ROLES, type Employee, type EmployeeRole, type Order, type User, type UserRole } from '../types/models';
import { parseIsoDate, todayIso } from './format';

/*
 * Figures for the admin dashboard, computed in the browser from records the API returns.
 * The API has no aggregation endpoints, so nothing here is estimated or projected: every
 * number is a count or a sum over loaded rows.
 */

const DAY_MS = 86_400_000;

function addDays(date: Date, days: number): Date {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
}

/** Whole calendar days from a to b (DST-safe). */
function dayDiff(a: Date, b: Date): number {
  return Math.round((b.getTime() - a.getTime()) / DAY_MS);
}

function startOfWeek(date: Date): Date {
  // Weeks start on Monday.
  return addDays(date, -((date.getDay() + 6) % 7));
}

// ---------- Order activity ----------

export type ActivityRange = '30d' | '12w' | '12m';

export const ACTIVITY_RANGES: ReadonlyArray<{ value: ActivityRange; label: string; unit: string; span: string }> = [
  { value: '30d', label: '30 days', unit: 'day', span: 'last 30 days' },
  { value: '12w', label: '12 weeks', unit: 'week', span: 'last 12 weeks' },
  { value: '12m', label: '12 months', unit: 'month', span: 'last 12 months' },
];

export interface ActivityBucket {
  /** First day in the bucket. */
  start: Date;
  /** Last day in the bucket (inclusive). */
  end: Date;
  /** The bucket that contains today: it is still filling up. */
  current: boolean;
  orders: number;
  units: number;
}

export interface ActivitySummary {
  buckets: ActivityBucket[];
  /** Orders dated inside the range, for the breakdowns that share the same filter. */
  inRange: Order[];
  orders: number;
  units: number;
  walkIn: number;
  busiest: ActivityBucket | null;
}

function emptyBuckets(range: ActivityRange, today: Date): ActivityBucket[] {
  const buckets: ActivityBucket[] = [];
  if (range === '30d') {
    for (let offset = 29; offset >= 0; offset -= 1) {
      const day = addDays(today, -offset);
      buckets.push({ start: day, end: day, current: offset === 0, orders: 0, units: 0 });
    }
  } else if (range === '12w') {
    const thisWeek = startOfWeek(today);
    for (let offset = 11; offset >= 0; offset -= 1) {
      const start = addDays(thisWeek, -7 * offset);
      buckets.push({ start, end: addDays(start, 6), current: offset === 0, orders: 0, units: 0 });
    }
  } else {
    for (let offset = 11; offset >= 0; offset -= 1) {
      const start = new Date(today.getFullYear(), today.getMonth() - offset, 1);
      const end = new Date(today.getFullYear(), today.getMonth() - offset + 1, 0);
      buckets.push({ start, end, current: offset === 0, orders: 0, units: 0 });
    }
  }
  return buckets;
}

function bucketIndex(range: ActivityRange, first: Date, date: Date): number {
  if (range === '30d') return dayDiff(first, date);
  if (range === '12w') return Math.floor(dayDiff(first, date) / 7);
  return (date.getFullYear() - first.getFullYear()) * 12 + (date.getMonth() - first.getMonth());
}

/** Orders per day, week or month by order_date, ending with the period that contains today. */
export function summarizeActivity(orders: readonly Order[], range: ActivityRange, today = parseIsoDate(todayIso())!): ActivitySummary {
  const buckets = emptyBuckets(range, today);
  const first = buckets[0]!.start;
  const last = buckets[buckets.length - 1]!.end;
  const inRange: Order[] = [];

  for (const order of orders) {
    const date = parseIsoDate(order.order_date);
    if (!date || date < first || date > last) continue;
    const bucket = buckets[bucketIndex(range, first, date)];
    if (!bucket) continue;
    bucket.orders += 1;
    bucket.units += order.quantity;
    inRange.push(order);
  }

  let busiest: ActivityBucket | null = null;
  for (const bucket of buckets) {
    if (bucket.orders > 0 && (!busiest || bucket.orders > busiest.orders)) busiest = bucket;
  }

  return {
    buckets,
    inRange,
    orders: inRange.length,
    units: inRange.reduce((sum, order) => sum + order.quantity, 0),
    walkIn: inRange.filter((order) => order.customer_id === null).length,
    busiest,
  };
}

const dayMonth = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short' });
const dayMonthYear = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
const weekdayDate = new Intl.DateTimeFormat('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
const shortMonth = new Intl.DateTimeFormat('en-GB', { month: 'short' });
const longMonth = new Intl.DateTimeFormat('en-GB', { month: 'long', year: 'numeric' });

/** Short axis label: "24 Nov" for days and weeks, "Nov" for months ("Jan 27" at a year change). */
export function bucketAxisLabel(bucket: ActivityBucket, range: ActivityRange): string {
  if (range !== '12m') return dayMonth.format(bucket.start);
  const month = shortMonth.format(bucket.start);
  return bucket.start.getMonth() === 0 ? `${month} ${String(bucket.start.getFullYear()).slice(2)}` : month;
}

/** Full period name for tooltips and the table view. */
export function bucketLabel(bucket: ActivityBucket, range: ActivityRange): string {
  if (range === '30d') return bucket.current ? `Today · ${dayMonthYear.format(bucket.start)}` : weekdayDate.format(bucket.start);
  if (range === '12w') {
    const span = `${dayMonth.format(bucket.start)} – ${dayMonthYear.format(bucket.end)}`;
    return bucket.current ? `This week so far · ${span}` : `Week of ${span}`;
  }
  return bucket.current ? `${longMonth.format(bucket.start)} so far` : longMonth.format(bucket.start);
}

// ---------- Rankings ----------

export interface Ranked {
  id: number;
  orders: number;
  units: number;
}

/** Orders grouped by a key, most orders first (ties: more units, then lower id). */
export function rankOrders(orders: readonly Order[], key: (order: Order) => number): Ranked[] {
  const totals = new Map<number, Ranked>();
  for (const order of orders) {
    const id = key(order);
    const entry = totals.get(id) ?? { id, orders: 0, units: 0 };
    entry.orders += 1;
    entry.units += order.quantity;
    totals.set(id, entry);
  }
  return [...totals.values()].sort((a, b) => b.orders - a.orders || b.units - a.units || a.id - b.id);
}

// ---------- People ----------

export function countUsersByRole(users: readonly User[]): Record<UserRole, number> {
  const counts = Object.fromEntries(USER_ROLES.map((role) => [role, 0])) as Record<UserRole, number>;
  for (const user of users) counts[user.role] += 1;
  return counts;
}

export interface EmployeeSummary {
  byRole: Record<EmployeeRole, number>;
  totalSalary: number;
  averageSalary: number | null;
}

export function summarizeEmployees(employees: readonly Employee[]): EmployeeSummary {
  const byRole: Record<EmployeeRole, number> = { Manager: 0, Pharmacist: 0, Cashier: 0 };
  let totalSalary = 0;
  for (const employee of employees) {
    byRole[employee.role] += 1;
    const salary = Number(employee.salary);
    if (Number.isFinite(salary)) totalSalary += salary;
  }
  return { byRole, totalSalary, averageSalary: employees.length ? totalSalary / employees.length : null };
}

/** Distinct cities, ignoring case and surrounding spaces. */
export function countDistinct(values: ReadonlyArray<string | null>): number {
  return new Set(values.filter((value): value is string => Boolean(value?.trim())).map((value) => value.trim().toLowerCase())).size;
}

import { config } from '../config';

const moneyFormatter = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: config.currency,
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const numberFormatter = new Intl.NumberFormat('en-US');

const dateFormatter = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
const longDateFormatter = new Intl.DateTimeFormat('en-GB', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
  year: 'numeric',
});

/**
 * Formats NUMERIC values that the API returns as strings ("3.50").
 * Parsing happens only for display, so the stored string is never altered.
 */
export function formatMoney(value: string | number | null | undefined): string {
  if (value === null || value === undefined || value === '') return '—';
  const amount = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(amount) ? moneyFormatter.format(amount) : String(value);
}

export function formatNumber(value: number | null | undefined): string {
  return value === null || value === undefined ? '—' : numberFormatter.format(value);
}

/** Parses 'YYYY-MM-DD' as a local calendar date (no time-zone shift). */
export function parseIsoDate(iso: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!match) return null;
  return new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
}

export function formatDate(iso: string | null | undefined): string {
  if (!iso) return '—';
  const date = parseIsoDate(iso);
  return date ? dateFormatter.format(date) : iso;
}

export function formatLongDate(date: Date): string {
  return longDateFormatter.format(date);
}

/** Today's date as 'YYYY-MM-DD' in the user's time zone. */
export function todayIso(): string {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${now.getFullYear()}-${month}-${day}`;
}

const DAY_MS = 86_400_000;

/** Whole days from today until the date: negative when it is in the past. */
export function daysUntil(iso: string): number | null {
  const date = parseIsoDate(iso);
  if (!date) return null;
  const today = parseIsoDate(todayIso())!;
  return Math.round((date.getTime() - today.getTime()) / DAY_MS);
}

export function describeDaysUntil(days: number): string {
  if (days === 0) return 'today';
  if (days === 1) return 'tomorrow';
  if (days === -1) return 'yesterday';
  return days > 0 ? `in ${numberFormatter.format(days)} days` : `${numberFormatter.format(-days)} days ago`;
}

export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  const first = parts[0]?.[0] ?? '';
  const last = parts.length > 1 ? (parts[parts.length - 1]?.[0] ?? '') : '';
  return (first + last).toUpperCase();
}

export function pluralize(count: number, singular: string, plural = `${singular}s`): string {
  return `${numberFormatter.format(count)} ${count === 1 ? singular : plural}`;
}

export function firstName(name: string): string {
  return name.trim().split(/\s+/)[0] ?? name;
}

/** Money without cents for headline figures; compact ($12.3K) from 100,000 up. */
export function formatMoneyShort(value: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: config.currency,
    notation: Math.abs(value) >= 100_000 ? 'compact' : 'standard',
    maximumFractionDigits: Math.abs(value) >= 100_000 ? 1 : 0,
  }).format(value);
}

export function greeting(date = new Date()): string {
  const hour = date.getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 18) return 'Good afternoon';
  return 'Good evening';
}

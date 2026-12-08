import { config } from '../config';
import type { Medicine } from '../types/models';
import { daysUntil } from './format';

/*
 * Inventory rules. The backend stores stock and expiry dates but defines no thresholds,
 * so "low stock" and "expiring soon" are frontend settings (config.ts / .env).
 */

export type StockStatus = 'out' | 'low' | 'ok';
export type ExpiryStatus = 'expired' | 'soon' | 'ok';

export function getStockStatus(stock: number): StockStatus {
  if (stock <= 0) return 'out';
  if (stock <= config.lowStockThreshold) return 'low';
  return 'ok';
}

export function getExpiryStatus(expiryDate: string): { status: ExpiryStatus; days: number | null } {
  const days = daysUntil(expiryDate);
  if (days === null) return { status: 'ok', days };
  if (days < 0) return { status: 'expired', days };
  if (days <= config.nearExpiryDays) return { status: 'soon', days };
  return { status: 'ok', days };
}

export interface InventorySummary {
  total: number;
  inStock: Medicine[];
  lowStock: Medicine[];
  outOfStock: Medicine[];
  expired: Medicine[];
  expiringSoon: Medicine[];
  /** Medicines with at least one problem, most urgent first. */
  attention: Medicine[];
}

const byExpiry = (a: Medicine, b: Medicine) => a.expiry_date.localeCompare(b.expiry_date);
const byStock = (a: Medicine, b: Medicine) => a.stock - b.stock;

export function summarizeInventory(medicines: Medicine[]): InventorySummary {
  const inStock: Medicine[] = [];
  const lowStock: Medicine[] = [];
  const outOfStock: Medicine[] = [];
  const expired: Medicine[] = [];
  const expiringSoon: Medicine[] = [];

  for (const medicine of medicines) {
    const stock = getStockStatus(medicine.stock);
    if (stock === 'out') outOfStock.push(medicine);
    else if (stock === 'low') lowStock.push(medicine);
    else inStock.push(medicine);

    const expiry = getExpiryStatus(medicine.expiry_date).status;
    if (expiry === 'expired') expired.push(medicine);
    else if (expiry === 'soon') expiringSoon.push(medicine);
  }

  expired.sort(byExpiry);
  expiringSoon.sort(byExpiry);
  outOfStock.sort(byStock);
  lowStock.sort(byStock);

  const seen = new Set<number>();
  const attention = [...expired, ...outOfStock, ...expiringSoon, ...lowStock].filter((medicine) => {
    if (seen.has(medicine.medicine_id)) return false;
    seen.add(medicine.medicine_id);
    return true;
  });

  return { total: medicines.length, inStock, lowStock, outOfStock, expired, expiringSoon, attention };
}

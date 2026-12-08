// Runtime settings. Every value can be overridden in frontend/.env (see .env.example).

function readNumber(value: string | undefined, fallback: number): number {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : fallback;
}

export const config = {
  /** Base URL of the Express API. The API's CORS list only allows http://localhost:5173. */
  apiUrl: (import.meta.env.VITE_API_URL ?? 'http://localhost:3000').replace(/\/$/, ''),

  /** Display currency. The API stores plain NUMERIC values with no currency. */
  currency: import.meta.env.VITE_CURRENCY ?? 'USD',

  /**
   * A medicine at or below this many units counts as "low stock".
   * The backend defines no threshold, so this is a frontend rule.
   */
  lowStockThreshold: readNumber(import.meta.env.VITE_LOW_STOCK_THRESHOLD, 10),

  /** A medicine expiring within this many days counts as "expiring soon". Frontend rule. */
  nearExpiryDays: readNumber(import.meta.env.VITE_NEAR_EXPIRY_DAYS, 90),

  /** The API caps `limit` at 100 (dto/common_request.ts). */
  maxPageSize: 100,

  /**
   * Safety cap for screens that need every record (dropdowns, dashboard inventory checks):
   * at most this many pages of 100 are loaded. Beyond that the UI says the list is partial.
   */
  maxBulkPages: 20,
} as const;

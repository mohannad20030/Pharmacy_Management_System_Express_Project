import { z } from 'zod';

/**
 * Money fields (price, salary) are NUMERIC(10,2) in Postgres: up to 8 digits before the
 * decimal point and 2 after. Forms keep them as strings and convert once, on submit.
 */
export const moneyField = (label: string) =>
  z
    .string()
    .trim()
    .min(1, `Enter the ${label}`)
    .regex(/^\d{1,8}(\.\d{1,2})?$/, `Enter the ${label} as a number with up to 2 decimals`)
    .refine((value) => Number(value) > 0, `The ${label} must be greater than 0`);

/** Converts a validated money string for the API, which requires a JSON number. */
export const toMoneyNumber = (value: string) => Math.round(Number(value) * 100) / 100;

/** "1500.00" from the API -> "1500.00" for the input (kept as text, never re-rounded). */
export const toMoneyInput = (value: string | null | undefined) => value ?? '';

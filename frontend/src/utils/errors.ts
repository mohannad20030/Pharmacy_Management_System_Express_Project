import type { FieldValues, Path, UseFormSetError } from 'react-hook-form';
import { ApiError } from '../api/client';

export function errorMessage(error: unknown, fallback = 'Something went wrong. Please try again.'): string {
  if (error instanceof ApiError) return error.message;
  if (error instanceof Error && error.message) return error.message;
  return fallback;
}

export function errorStatus(error: unknown): number | null {
  return error instanceof ApiError ? error.status : null;
}

/**
 * Puts the API's Zod field errors (400 "Validation failed") onto the matching form fields.
 * Returns true when at least one field error was applied.
 */
export function applyServerFieldErrors<T extends FieldValues>(
  error: unknown,
  setError: UseFormSetError<T>,
  fields: ReadonlyArray<Path<T>>,
): boolean {
  if (!(error instanceof ApiError)) return false;
  let applied = false;
  for (const issue of error.fieldIssues) {
    const field = fields.find((name) => name === issue.field);
    if (field) {
      setError(field, { type: 'server', message: issue.message });
      applied = true;
    }
  }
  return applied;
}

/** Friendly copy for the API's 409 answers, which are generic database messages. */
export function conflictMessage(error: unknown, context: string): string {
  if (error instanceof ApiError && error.status === 409) return context;
  return errorMessage(error);
}

/**
 * For a 409 duplicate, the column that clashed. The error handler forwards the Postgres
 * detail, e.g. "Key (phone)=(+961 1 700 800) already exists."
 */
export function conflictField(error: unknown): string | null {
  if (!(error instanceof ApiError) || error.status !== 409 || typeof error.details !== 'string') return null;
  return /Key \(([^)]+)\)=/.exec(error.details)?.[1] ?? null;
}

/**
 * Applies a duplicate-value 409 to the matching field. `messages` maps a column to its message.
 * Returns true when handled.
 */
export function applyConflictError<T extends FieldValues>(
  error: unknown,
  setError: UseFormSetError<T>,
  messages: Partial<Record<Path<T>, string>>,
): boolean {
  const field = conflictField(error) as Path<T> | null;
  const message = field ? messages[field] : undefined;
  if (field && message) {
    setError(field, { type: 'server', message });
    return true;
  }
  return false;
}

import { config } from '../config';
import type { ErrorResponse, FieldIssue } from '../types/api';

/** Every failed request becomes an ApiError, so screens handle one error type. */
export class ApiError extends Error {
  readonly status: number;
  readonly details: unknown;

  constructor(status: number, message: string, details?: unknown) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.details = details;
  }

  /** Field-level problems from Zod validation (400), if any. */
  get fieldIssues(): FieldIssue[] {
    if (!Array.isArray(this.details)) return [];
    return this.details.filter(
      (item): item is FieldIssue =>
        typeof item === 'object' &&
        item !== null &&
        typeof (item as FieldIssue).field === 'string' &&
        typeof (item as FieldIssue).message === 'string',
    );
  }

  get isNetworkError() {
    return this.status === 0;
  }
}

type Method = 'GET' | 'POST' | 'PUT' | 'DELETE';

interface RequestOptions {
  body?: unknown;
  query?: Record<string, string | number | undefined>;
  signal?: AbortSignal;
  /**
   * Skip the global "session expired" handler for this call. Used by /auth/me and /auth/login,
   * where a 401 is an expected answer rather than a lost session.
   */
  skipAuthHandler?: boolean;
}

let unauthorizedHandler: (() => void) | null = null;

/** The auth provider registers what happens when any request answers 401. */
export function setUnauthorizedHandler(handler: (() => void) | null) {
  unauthorizedHandler = handler;
}

function buildUrl(path: string, query?: RequestOptions['query']) {
  const url = new URL(config.apiUrl + path);
  if (query) {
    for (const [key, value] of Object.entries(query)) {
      if (value !== undefined) url.searchParams.set(key, String(value));
    }
  }
  return url.toString();
}

function isErrorResponse(value: unknown): value is ErrorResponse {
  return (
    typeof value === 'object' &&
    value !== null &&
    (value as ErrorResponse).success === false &&
    typeof (value as ErrorResponse).error?.message === 'string'
  );
}

export async function request<T>(method: Method, path: string, options: RequestOptions = {}): Promise<T> {
  const { body, query, signal, skipAuthHandler } = options;

  let response: Response;
  try {
    response = await fetch(buildUrl(path, query), {
      method,
      credentials: 'include', // send the HTTP-only "session" cookie
      headers: body === undefined ? { Accept: 'application/json' } : { Accept: 'application/json', 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal,
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') throw error;
    throw new ApiError(0, 'Cannot reach the server. Check that the API is running and try again.');
  }

  let payload: unknown = null;
  const text = await response.text();
  if (text) {
    try {
      payload = JSON.parse(text);
    } catch {
      payload = null;
    }
  }

  if (!response.ok) {
    const message = isErrorResponse(payload) ? payload.error.message : `Request failed (${response.status})`;
    const details = isErrorResponse(payload) ? payload.error.details : undefined;
    const error = new ApiError(response.status, message, details);

    if (response.status === 401 && !skipAuthHandler) unauthorizedHandler?.();
    throw error;
  }

  return payload as T;
}

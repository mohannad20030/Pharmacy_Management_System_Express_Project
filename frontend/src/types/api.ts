// Response envelopes used by every route (see middleware/error_handler.ts and routes/*.ts).

export interface Pagination {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface ItemResponse<T> {
  success: true;
  message?: string;
  data: T;
}

export interface PageResponse<T> {
  success: true;
  data: T[];
  pagination: Pagination;
}

export interface MessageResponse {
  success: true;
  message: string;
}

export interface FieldIssue {
  field: string;
  message: string;
}

export interface ErrorResponse {
  success: false;
  error: {
    message: string;
    /** Zod issues (array), a Postgres detail (string), or RBAC info (object). */
    details?: unknown;
  };
}

export interface PageParams {
  page: number;
  limit: number;
}

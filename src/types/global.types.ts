export type ID = string;

export type UserRole = "admin" | "vendedor" | "economista";

export type ApiErrorResponse = {
  error: string;
  code?: string;
  details?: unknown;
};

export type ApiSuccessResponse<T> = {
  data: T;
};

export type ID = string;

export type ApiErrorResponse = {
  error: string;
  details?: unknown;
};

export type ApiSuccessResponse<T> = {
  data: T;
};

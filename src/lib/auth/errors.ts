export class UnauthorizedError extends Error {
  readonly status = 401;
  readonly code = "UNAUTHORIZED";

  constructor(message = "No autenticado.") {
    super(message);
    this.name = "UnauthorizedError";
  }
}

export class ForbiddenError extends Error {
  readonly status = 403;
  readonly code = "FORBIDDEN";

  constructor(message = "No autorizado.") {
    super(message);
    this.name = "ForbiddenError";
  }
}

export type AuthError = UnauthorizedError | ForbiddenError;

export function isAuthError(error: unknown): error is AuthError {
  return error instanceof UnauthorizedError || error instanceof ForbiddenError;
}

export function authErrorToResponse(error: AuthError) {
  return {
    status: error.status,
    body: {
      error: error.message,
      code: error.code,
    },
  };
}

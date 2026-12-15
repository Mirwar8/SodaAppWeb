export type ApiErrorInfo = {
  status: number;
  code?: string;
  message: string;
};

export class ApiError extends Error {
  readonly status: number;
  readonly code?: string;

  constructor(info: ApiErrorInfo) {
    super(info.message);
    this.name = "ApiError";
    this.status = info.status;
    this.code = info.code;
  }
}

async function parseJsonSafe(response: Response): Promise<unknown> {
  const text = await response.text();
  if (!text) return null;
  try {
    return JSON.parse(text) as unknown;
  } catch {
    return null;
  }
}

function messageFromPayload(payload: unknown, fallback: string): string {
  if (payload && typeof payload === "object" && "error" in payload) {
    const err = (payload as { error?: unknown }).error;
    if (typeof err === "string" && err.trim()) return err;
  }
  return fallback;
}

function codeFromPayload(payload: unknown): string | undefined {
  if (payload && typeof payload === "object" && "code" in payload) {
    const code = (payload as { code?: unknown }).code;
    if (typeof code === "string") return code;
  }
  return undefined;
}

export async function apiRequest<T>(input: string, init?: RequestInit): Promise<T> {
  const response = await fetch(input, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
    cache: "no-store",
  });

  const payload = await parseJsonSafe(response);

  if (!response.ok) {
    const fallback =
      response.status === 401
        ? "No autenticado. Inicia sesión para continuar."
        : response.status === 403
          ? "No tienes permisos para realizar esta acción."
          : "Ocurrió un error al procesar la solicitud.";
    throw new ApiError({
      status: response.status,
      code: codeFromPayload(payload),
      message: messageFromPayload(payload, fallback),
    });
  }

  if (payload && typeof payload === "object" && "data" in payload) {
    return (payload as { data: T }).data;
  }
  return payload as T;
}

export function friendlyErrorMessage(error: unknown): string {
  if (error instanceof ApiError) return error.message;
  if (error instanceof Error && error.message) return error.message;
  return "Ocurrió un error inesperado.";
}

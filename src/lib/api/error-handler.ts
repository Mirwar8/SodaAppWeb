import { NextResponse } from "next/server";
import { authErrorToResponse, isAuthError } from "@/lib/auth/errors";
import { ValidationError } from "@/features/sales/schemas/sales.schema";
import { ConflictError, NotFoundError } from "@/features/sales/services/sales.service";

export function apiErrorResponse(error: unknown) {
  if (isAuthError(error)) {
    const { status, body } = authErrorToResponse(error);
    return NextResponse.json(body, { status });
  }
  if (
    error instanceof ValidationError ||
    error instanceof NotFoundError ||
    error instanceof ConflictError
  ) {
    return NextResponse.json({ error: error.message, code: error.code }, { status: error.status });
  }
  console.error("[api] Error inesperado:", error);
  return NextResponse.json({ error: "Error interno del servidor.", code: "INTERNAL_ERROR" }, { status: 500 });
}

export async function parseJsonBody(request: Request): Promise<unknown> {
  try {
    return await request.json();
  } catch {
    throw new ValidationError("El cuerpo de la solicitud debe ser JSON válido.");
  }
}

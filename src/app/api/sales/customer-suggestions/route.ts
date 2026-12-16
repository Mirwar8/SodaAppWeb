import { NextResponse } from "next/server";
import { authErrorToResponse, isAuthError } from "@/lib/auth/errors";
import { requirePermission } from "@/lib/auth/session";
import { salesService } from "@/features/sales/services/sales.service";
import { ValidationError } from "@/features/sales/schemas/sales.schema";

function errorResponse(error: unknown) {
  if (isAuthError(error)) {
    const { status, body } = authErrorToResponse(error);
    return NextResponse.json(body, { status });
  }
  if (error instanceof ValidationError) {
    return NextResponse.json({ error: error.message, code: error.code }, { status: error.status });
  }
  return NextResponse.json({ error: "Internal Server Error", code: "INTERNAL_ERROR" }, { status: 500 });
}

export async function GET(request: Request) {
  try {
    await requirePermission("sales:read");
    const url = new URL(request.url);
    const q = url.searchParams.get("q")?.trim() || undefined;
    const limitRaw = url.searchParams.get("limit");
    let limit = 10;
    if (limitRaw !== null && limitRaw !== "") {
      const n = Number(limitRaw);
      if (!Number.isInteger(n) || n < 1 || n > 25) {
        throw new ValidationError("El parametro 'limit' debe ser un entero entre 1 y 25.");
      }
      limit = n;
    }

    const suggestions = await salesService.listCustomerSuggestions(q, limit);
    return NextResponse.json({ data: suggestions }, { status: 200 });
  } catch (error) {
    return errorResponse(error);
  }
}

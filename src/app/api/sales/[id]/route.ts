import { NextResponse } from "next/server";
import { authErrorToResponse, isAuthError } from "@/lib/auth/errors";
import { requirePermission } from "@/lib/auth/session";
import { parseUpdateSaleInput, ValidationError } from "@/features/sales/schemas/sales.schema";
import { salesService, ConflictError, NotFoundError } from "@/features/sales/services/sales.service";

type RouteContext = {
  params: Promise<{ id: string }>;
};

function errorResponse(error: unknown) {
  if (isAuthError(error)) {
    const { status, body } = authErrorToResponse(error);
    return NextResponse.json(body, { status });
  }
  if (error instanceof ValidationError) {
    return NextResponse.json({ error: error.message, code: error.code }, { status: error.status });
  }
  if (error instanceof NotFoundError || error instanceof ConflictError) {
    return NextResponse.json({ error: error.message, code: error.code }, { status: error.status });
  }
  return NextResponse.json({ error: "Internal Server Error", code: "INTERNAL_ERROR" }, { status: 500 });
}

export async function GET(_request: Request, context: RouteContext) {
  try {
    await requirePermission("sales:read");
    const { id } = await context.params;
    const sale = await salesService.getSaleById(id);
    return NextResponse.json({ data: sale }, { status: 200 });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function PATCH(request: Request, context: RouteContext) {
  try {
    // D4: Admin corrige; Vendedor NO edita.
    await requirePermission("sales:update");

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { error: "El cuerpo de la solicitud debe ser JSON válido.", code: "INVALID_JSON" },
        { status: 400 },
      );
    }

    const { id } = await context.params;
    const input = parseUpdateSaleInput(body);
    const sale = await salesService.updateSale(id, input);
    return NextResponse.json({ data: sale }, { status: 200 });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function DELETE(request: Request, context: RouteContext) {
  try {
    // D4: Admin anula; Vendedor NO anula.
    await requirePermission("sales:void");

    let body: unknown | undefined;
    const contentType = request.headers.get("content-type") || "";
    if (contentType.includes("application/json")) {
      const text = await request.text();
      if (text.trim()) {
        try {
          body = JSON.parse(text);
        } catch {
          return NextResponse.json(
            { error: "El cuerpo de la solicitud debe ser JSON válido.", code: "INVALID_JSON" },
            { status: 400 },
          );
        }
      }
    }

    let reason: string | undefined;
    let action: "anular" | "devolver" = "anular";

    if (body && typeof body === "object" && !Array.isArray(body)) {
      const b = body as Record<string, unknown>;
      if (typeof b.reason === "string" && b.reason.trim()) reason = b.reason.trim();
      if (b.action === "devolver") action = "devolver";
      else if (b.action === "anular" || b.action === undefined) action = "anular";
      else throw new ValidationError("El campo 'action' debe ser 'anular' o 'devolver'.");
    }

    const { id } = await context.params;
    const sale =
      action === "devolver"
        ? await salesService.markSaleReturned(id, reason)
        : await salesService.voidSale(id, reason);

    return NextResponse.json({ data: sale }, { status: 200 });
  } catch (error) {
    return errorResponse(error);
  }
}

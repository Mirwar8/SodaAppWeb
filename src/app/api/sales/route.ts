import { NextResponse } from "next/server";
import { authErrorToResponse, isAuthError } from "@/lib/auth/errors";
import { requirePermission } from "@/lib/auth/session";
import { parseCreateSaleInput, parseSaleListFilters, ValidationError } from "@/features/sales/schemas/sales.schema";
import { salesService, ConflictError, NotFoundError } from "@/features/sales/services/sales.service";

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

export async function GET(request: Request) {
  try {
    await requirePermission("sales:read");
    const url = new URL(request.url);
    const filters = parseSaleListFilters(url.searchParams);
    const sales = await salesService.listSales(filters);
    return NextResponse.json({ data: sales }, { status: 200 });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function POST(request: Request) {
  try {
    await requirePermission("sales:create");

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { error: "El cuerpo de la solicitud debe ser JSON válido.", code: "INVALID_JSON" },
        { status: 400 },
      );
    }

    const input = parseCreateSaleInput(body);
    const sale = await salesService.createSale(input);
    return NextResponse.json({ data: sale }, { status: 201 });
  } catch (error) {
    return errorResponse(error);
  }
}

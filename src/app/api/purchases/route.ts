import { NextResponse } from "next/server";
import { requirePermission } from "@/lib/auth/session";
import { apiErrorResponse, parseJsonBody } from "@/lib/api/error-handler";
import {
  parseCreatePurchaseInput,
  parsePurchaseListFilters,
} from "@/features/purchases/schemas/purchases.schema";
import { purchasesService } from "@/features/purchases/services/purchases.service";

export async function GET(request: Request) {
  try {
    await requirePermission("purchases:read");
    const url = new URL(request.url);
    const filters = parsePurchaseListFilters(url.searchParams);
    const data = await purchasesService.listPurchases(filters);
    return NextResponse.json({ data }, { status: 200 });
  } catch (error) {
    return apiErrorResponse(error);
  }
}

export async function POST(request: Request) {
  try {
    await requirePermission("purchases:create");
    const body = await parseJsonBody(request);
    const input = parseCreatePurchaseInput(body);
    const data = await purchasesService.createPurchase(input);
    return NextResponse.json({ data }, { status: 201 });
  } catch (error) {
    return apiErrorResponse(error);
  }
}

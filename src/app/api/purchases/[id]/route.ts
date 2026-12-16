import { NextResponse } from "next/server";
import { requirePermission } from "@/lib/auth/session";
import { apiErrorResponse, parseJsonBody } from "@/lib/api/error-handler";
import { parseUpdatePurchaseInput } from "@/features/purchases/schemas/purchases.schema";
import { purchasesService } from "@/features/purchases/services/purchases.service";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    await requirePermission("purchases:read");
    const { id } = await context.params;
    const data = await purchasesService.getPurchaseById(id);
    return NextResponse.json({ data }, { status: 200 });
  } catch (error) {
    return apiErrorResponse(error);
  }
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    await requirePermission("purchases:update");
    const { id } = await context.params;
    const body = await parseJsonBody(request);
    const input = parseUpdatePurchaseInput(body);
    const data = await purchasesService.updatePurchase(id, input);
    return NextResponse.json({ data }, { status: 200 });
  } catch (error) {
    return apiErrorResponse(error);
  }
}

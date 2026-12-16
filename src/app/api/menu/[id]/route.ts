import { NextResponse } from "next/server";
import { requirePermission } from "@/lib/auth/session";
import { apiErrorResponse, parseJsonBody } from "@/lib/api/error-handler";
import { parseUpdateMenuProductInput } from "@/features/menu/schemas/menu.schema";
import { menuService } from "@/features/menu/services/menu.service";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    await requirePermission("menu:manage");
    const { id } = await context.params;
    const body = await parseJsonBody(request);
    const input = parseUpdateMenuProductInput(body);
    const data = await menuService.updateProduct(id, input);
    return NextResponse.json({ data }, { status: 200 });
  } catch (error) {
    return apiErrorResponse(error);
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    await requirePermission("menu:manage");
    const { id } = await context.params;
    await menuService.deleteProduct(id);
    return NextResponse.json({ data: { deleted: true } }, { status: 200 });
  } catch (error) {
    return apiErrorResponse(error);
  }
}

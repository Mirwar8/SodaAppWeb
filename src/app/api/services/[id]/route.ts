import { NextResponse } from "next/server";
import { requirePermission } from "@/lib/auth/session";
import { apiErrorResponse, parseJsonBody } from "@/lib/api/error-handler";
import { parseUpdateServiceInput } from "@/features/services/schemas/services.schema";
import { servicesService } from "@/features/services/services/services.service";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    await requirePermission("services:update");
    const { id } = await context.params;
    const body = await parseJsonBody(request);
    const input = parseUpdateServiceInput(body);
    const data = await servicesService.updateService(id, input);
    return NextResponse.json({ data }, { status: 200 });
  } catch (error) {
    return apiErrorResponse(error);
  }
}

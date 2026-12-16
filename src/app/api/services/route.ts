import { NextResponse } from "next/server";
import { requirePermission } from "@/lib/auth/session";
import { apiErrorResponse, parseJsonBody } from "@/lib/api/error-handler";
import { parseCreateServiceInput } from "@/features/services/schemas/services.schema";
import { servicesService } from "@/features/services/services/services.service";
import type { ServiceStatus } from "@/features/services/types/services.types";

export async function GET(request: Request) {
  try {
    await requirePermission("services:read");
    const url = new URL(request.url);
    const statusParam = url.searchParams.get("status")?.trim();
    const status =
      statusParam === "pendiente" || statusParam === "pagado"
        ? (statusParam as ServiceStatus)
        : undefined;
    const data = await servicesService.listServices(status);
    return NextResponse.json({ data }, { status: 200 });
  } catch (error) {
    return apiErrorResponse(error);
  }
}

export async function POST(request: Request) {
  try {
    await requirePermission("services:create");
    const body = await parseJsonBody(request);
    const input = parseCreateServiceInput(body);
    const data = await servicesService.createService(input);
    return NextResponse.json({ data }, { status: 201 });
  } catch (error) {
    return apiErrorResponse(error);
  }
}

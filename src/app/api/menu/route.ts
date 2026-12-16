import { NextResponse } from "next/server";
import { requirePermission } from "@/lib/auth/session";
import { apiErrorResponse, parseJsonBody } from "@/lib/api/error-handler";
import { parseCreateMenuProductInput } from "@/features/menu/schemas/menu.schema";
import { menuService } from "@/features/menu/services/menu.service";

export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const scope = url.searchParams.get("scope");
    if (scope === "admin") {
      await requirePermission("menu:manage");
      const data = await menuService.listAdminMenu();
      return NextResponse.json({ data }, { status: 200 });
    }
    const data = await menuService.listPublicMenu();
    return NextResponse.json({ data }, { status: 200 });
  } catch (error) {
    return apiErrorResponse(error);
  }
}

export async function POST(request: Request) {
  try {
    await requirePermission("menu:manage");
    const body = await parseJsonBody(request);
    const input = parseCreateMenuProductInput(body);
    const data = await menuService.createProduct(input);
    return NextResponse.json({ data }, { status: 201 });
  } catch (error) {
    return apiErrorResponse(error);
  }
}

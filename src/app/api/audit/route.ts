import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";
import { requirePermission } from "@/lib/auth/session";
import { apiErrorResponse } from "@/lib/api/error-handler";
import { auditService } from "@/features/audit/services/audit.service";

export async function GET(request: Request) {
  try {
    await requirePermission("audit:read");
    const url = new URL(request.url);
    const limitParam = Number(url.searchParams.get("limit") ?? 40);
    const limit = Number.isFinite(limitParam) && limitParam > 0 && limitParam <= 200 ? Math.trunc(limitParam) : 40;
    const data = await auditService.listRecent(limit);
    return NextResponse.json({ data }, { status: 200 });
  } catch (error) {
    return apiErrorResponse(error);
  }
}

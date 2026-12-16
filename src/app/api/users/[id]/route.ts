import { NextResponse } from "next/server";
import { requirePermission } from "@/lib/auth/session";
import { apiErrorResponse, parseJsonBody } from "@/lib/api/error-handler";
import { parseUpdateUserInput } from "@/features/users/schemas/users.schema";
import { usersService } from "@/features/users/services/users.service";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    await requirePermission("users:manage");
    const { id } = await context.params;
    const body = await parseJsonBody(request);
    const input = parseUpdateUserInput(body);
    const data = await usersService.updateUser(id, input);
    return NextResponse.json({ data }, { status: 200 });
  } catch (error) {
    return apiErrorResponse(error);
  }
}

import { NextResponse } from "next/server";
import { requirePermission } from "@/lib/auth/session";
import { apiErrorResponse, parseJsonBody } from "@/lib/api/error-handler";
import { parseCreateUserInput } from "@/features/users/schemas/users.schema";
import { usersService } from "@/features/users/services/users.service";

export async function GET() {
  try {
    await requirePermission("users:manage");
    const data = await usersService.listUsers();
    return NextResponse.json({ data }, { status: 200 });
  } catch (error) {
    return apiErrorResponse(error);
  }
}

export async function POST(request: Request) {
  try {
    await requirePermission("users:manage");
    const body = await parseJsonBody(request);
    const input = parseCreateUserInput(body);
    const data = await usersService.createUser(input);
    return NextResponse.json({ data }, { status: 201 });
  } catch (error) {
    return apiErrorResponse(error);
  }
}

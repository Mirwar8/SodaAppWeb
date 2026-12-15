import { NextResponse } from "next/server";
import { authErrorToResponse, isAuthError } from "@/lib/auth/errors";
import { requirePermission } from "@/lib/auth/session";

const NOT_IMPLEMENTED = { error: "Not implemented (S3)" };

export async function GET() {
  try {
    await requirePermission("sales:read");
    return NextResponse.json(NOT_IMPLEMENTED, { status: 501 });
  } catch (error) {
    if (isAuthError(error)) {
      const { status, body } = authErrorToResponse(error);
      return NextResponse.json(body, { status });
    }
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}

export async function POST() {
  try {
    await requirePermission("sales:create");
    return NextResponse.json(NOT_IMPLEMENTED, { status: 501 });
  } catch (error) {
    if (isAuthError(error)) {
      const { status, body } = authErrorToResponse(error);
      return NextResponse.json(body, { status });
    }
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}

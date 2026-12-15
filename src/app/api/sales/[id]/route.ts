import { NextResponse } from "next/server";
import { authErrorToResponse, isAuthError } from "@/lib/auth/errors";
import { requirePermission } from "@/lib/auth/session";

const NOT_IMPLEMENTED = { error: "Not implemented (S3)" };

type RouteContext = {
  params: { id: string };
};

export async function GET(_request: Request, _context: RouteContext) {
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

export async function PATCH(_request: Request, _context: RouteContext) {
  try {
    // D4: Admin corrige; Vendedor NO edita.
    await requirePermission("sales:update");
    return NextResponse.json(NOT_IMPLEMENTED, { status: 501 });
  } catch (error) {
    if (isAuthError(error)) {
      const { status, body } = authErrorToResponse(error);
      return NextResponse.json(body, { status });
    }
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}

export async function DELETE(_request: Request, _context: RouteContext) {
  try {
    // D4: Admin anula; Vendedor NO anula.
    await requirePermission("sales:void");
    return NextResponse.json(NOT_IMPLEMENTED, { status: 501 });
  } catch (error) {
    if (isAuthError(error)) {
      const { status, body } = authErrorToResponse(error);
      return NextResponse.json(body, { status });
    }
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}

import { NextResponse } from "next/server";

const NOT_IMPLEMENTED = { error: "Not implemented (S3)" };

type RouteContext = {
  params: { id: string };
};

export async function GET(_request: Request, _context: RouteContext) {
  return NextResponse.json(NOT_IMPLEMENTED, { status: 501 });
}

export async function PATCH(_request: Request, _context: RouteContext) {
  return NextResponse.json(NOT_IMPLEMENTED, { status: 501 });
}

export async function DELETE(_request: Request, _context: RouteContext) {
  return NextResponse.json(NOT_IMPLEMENTED, { status: 501 });
}

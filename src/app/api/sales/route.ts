import { NextResponse } from "next/server";

const NOT_IMPLEMENTED = { error: "Not implemented (S3)" };

export async function GET() {
  return NextResponse.json(NOT_IMPLEMENTED, { status: 501 });
}

export async function POST() {
  return NextResponse.json(NOT_IMPLEMENTED, { status: 501 });
}

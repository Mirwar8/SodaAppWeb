import { NextResponse } from "next/server";
import { buildClearedSessionCookie } from "@/lib/auth/session";

export async function POST() {
  const response = NextResponse.json({ data: { ok: true } }, { status: 200 });
  response.headers.set("Set-Cookie", buildClearedSessionCookie());
  return response;
}

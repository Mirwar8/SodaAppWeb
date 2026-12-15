import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth/session";

export async function GET() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json(
      { error: "No autenticado.", code: "UNAUTHORIZED" },
      { status: 401 },
    );
  }

  return NextResponse.json(
    {
      data: {
        user: session.user,
        expiresAt: session.expiresAt ?? null,
      },
    },
    { status: 200 },
  );
}

import { NextResponse } from "next/server";
import {
  authenticateWithDatabase,
  buildSessionCookie,
  createSessionToken,
} from "@/lib/auth/session";
import { auditService } from "@/features/audit/services/audit.service";

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "El cuerpo de la solicitud debe ser JSON válido.", code: "INVALID_JSON" },
      { status: 400 },
    );
  }

  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return NextResponse.json(
      { error: "Credenciales inválidas.", code: "INVALID_CREDENTIALS" },
      { status: 400 },
    );
  }

  const { username, password } = body as Record<string, unknown>;
  if (typeof username !== "string" || typeof password !== "string") {
    return NextResponse.json(
      { error: "Usuario y contraseña son requeridos.", code: "INVALID_CREDENTIALS" },
      { status: 400 },
    );
  }

  let user;
  try {
    user = await authenticateWithDatabase(username, password);
  } catch (err) {
    console.error("[auth/login] Error conectando con MongoDB:", err);
    return NextResponse.json(
      { error: "No se pudo verificar credenciales con la base de datos.", code: "DB_ERROR" },
      { status: 500 },
    );
  }
  if (!user) {
    return NextResponse.json(
      { error: "Usuario o contraseña incorrectos.", code: "INVALID_CREDENTIALS" },
      { status: 401 },
    );
  }

  await auditService.log({
    resource: "user",
    resourceId: user.id,
    action: "login",
    actor: user,
    summary: `Inicio de sesión de ${user.username} (${user.role}).`,
  });

  const token = createSessionToken(user);
  const response = NextResponse.json(
    {
      data: {
        user: { id: user.id, name: user.name, role: user.role },
      },
    },
    { status: 200 },
  );
  response.headers.set("Set-Cookie", buildSessionCookie(token));
  return response;
}

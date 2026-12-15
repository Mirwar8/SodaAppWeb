import { ForbiddenError, UnauthorizedError } from "@/lib/auth/errors";
import { hasUserPermission, type Permission } from "@/lib/auth/permissions";
import type { AuthSession, SessionUser, UserRole } from "@/lib/auth/types";

/**
 * S2 (base): NO hay auth real todavía.
 *
 * Contrato deliberadamente explícito:
 * - getSession() retorna null por defecto.
 * - No se leen headers/cookies para "simular" login (evita auth insegura accidental).
 * - Los handlers deben usar requireSession/requirePermission y responder 401/403.
 *
 * En S3+ este archivo se reemplazará por lectura real de sesión (cookie/JWT) y
 * validación contra DB/secret.
 */
export async function getSession(): Promise<AuthSession | null> {
  return null;
}

export async function getCurrentUser(): Promise<SessionUser | null> {
  const session = await getSession();
  return session?.user ?? null;
}

export async function requireSession(): Promise<AuthSession> {
  const session = await getSession();
  if (!session) {
    throw new UnauthorizedError();
  }
  return session;
}

export async function requireUser(): Promise<SessionUser> {
  const session = await requireSession();
  return session.user;
}

export async function requireRole(roles: UserRole | readonly UserRole[]): Promise<SessionUser> {
  const user = await requireUser();
  const allowed = Array.isArray(roles) ? roles : [roles];
  if (!allowed.includes(user.role)) {
    throw new ForbiddenError();
  }
  return user;
}

export async function requirePermission(permission: Permission): Promise<SessionUser> {
  const user = await requireUser();
  if (!hasUserPermission(user, permission)) {
    throw new ForbiddenError();
  }
  return user;
}

import { ForbiddenError, UnauthorizedError } from "@/lib/auth/errors";
import type { SessionUser, UserRole } from "@/lib/auth/types";

export type Permission =
  | "sales:create"
  | "sales:read"
  | "sales:update"
  | "sales:void"
  | "sales:export"
  | "purchases:create"
  | "purchases:read"
  | "purchases:update"
  | "expenses:create"
  | "expenses:read"
  | "expenses:update"
  | "services:create"
  | "services:read"
  | "services:update"
  | "menu:manage"
  | "reports:read"
  | "users:manage"
  | "audit:read";

const ROLE_PERMISSIONS: Record<UserRole, readonly Permission[]> = {
  // D4: Admin = control total.
  admin: [
    "sales:create",
    "sales:read",
    "sales:update",
    "sales:void",
    "sales:export",
    "purchases:create",
    "purchases:read",
    "purchases:update",
    "expenses:create",
    "expenses:read",
    "expenses:update",
    "services:create",
    "services:read",
    "services:update",
    "menu:manage",
    "reports:read",
    "users:manage",
    "audit:read",
  ],
  // D4: Vendedor = crea y consulta ventas y compras; no edita/anula.
  vendedor: ["sales:create", "sales:read", "purchases:create", "purchases:read"],
  // D4: Economista = solo lectura global y exportación.
  economista: [
    "sales:read",
    "purchases:read",
    "expenses:read",
    "services:read",
    "reports:read",
    "sales:export",
  ],
} as const;

export function getPermissionsForRole(role: UserRole): readonly Permission[] {
  return ROLE_PERMISSIONS[role];
}

export function hasPermission(role: UserRole | null | undefined, permission: Permission): boolean {
  if (!role) return false;
  return ROLE_PERMISSIONS[role].includes(permission);
}

export function assertPermission(
  role: UserRole | null | undefined,
  permission: Permission,
): asserts role is UserRole {
  if (!role) {
    throw new UnauthorizedError();
  }
  if (!hasPermission(role, permission)) {
    throw new ForbiddenError();
  }
}

export function hasUserPermission(user: SessionUser | null | undefined, permission: Permission): boolean {
  return hasPermission(user?.role, permission);
}

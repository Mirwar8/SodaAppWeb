import type { SessionUser } from "@/lib/auth/session";

export type Permission = "sales:read" | "sales:write" | "reports:read";

const ROLE_PERMISSIONS: Record<SessionUser["role"], Permission[]> = {
  admin: ["sales:read", "sales:write", "reports:read"],
  staff: ["sales:read", "sales:write"],
};

export function hasPermission(user: SessionUser | null, permission: Permission): boolean {
  if (!user) return false;
  return ROLE_PERMISSIONS[user.role].includes(permission);
}

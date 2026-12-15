export type SessionUser = {
  id: string;
  email: string;
  role: "admin" | "staff";
};

// Placeholder S1: implementar sesión real en S2.
export async function getCurrentUser(): Promise<SessionUser | null> {
  return null;
}

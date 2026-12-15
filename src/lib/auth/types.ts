export type UserRole = "admin" | "vendedor" | "economista";

export type SessionUser = {
  id: string;
  name?: string;
  email?: string;
  role: UserRole;
};

export type AuthSession = {
  user: SessionUser;
  /**
   * Placeholder para S2. En S3+ puede venir de JWT/cookie firmada.
   */
  source?: "placeholder";
};

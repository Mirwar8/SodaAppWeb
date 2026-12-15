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
   * Origen de la sesi�n (cookie firmada en S3, etc.).
   */
  source?: "cookie" | "placeholder";
  expiresAt?: string;
};

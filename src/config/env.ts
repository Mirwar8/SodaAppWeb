export type AppEnv = {
  MONGODB_URI: string;
  MONGODB_DB: string;
  AUTH_SECRET: string;
};

export type Env = AppEnv;

let cachedEnv: AppEnv | null = null;

function readRequired(name: keyof AppEnv): string {
  const value = process.env[name];
  if (!value || value.trim() === "") {
    throw new Error(
      `[env] Falta la variable ${name}. Define ${name} en tu .env.local (ver .env.example).`,
    );
  }
  return value;
}

export function getEnv(): AppEnv {
  if (cachedEnv) return cachedEnv;

  const MONGODB_URI = readRequired("MONGODB_URI");
  const MONGODB_DB = process.env.MONGODB_DB?.trim() || "soda_management";

  // S1/S2: opcional en desarrollo local para no bloquear el scaffold.
  // En producción debe definirse un secreto real (auth real en S3+).
  const authSecretRaw = process.env.AUTH_SECRET?.trim();
  const AUTH_SECRET =
    authSecretRaw || (process.env.NODE_ENV === "production" ? "" : "dev-change-me");
  if (!AUTH_SECRET) {
    throw new Error(
      "[env] Falta la variable AUTH_SECRET. Define AUTH_SECRET en tu .env.local (ver .env.example). En producción debe ser un valor real y secreto.",
    );
  }

  cachedEnv = {
    MONGODB_URI,
    MONGODB_DB,
    AUTH_SECRET,
  };

  return cachedEnv;
}

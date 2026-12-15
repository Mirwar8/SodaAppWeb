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

function isProduction(): boolean {
  return process.env.NODE_ENV === "production";
}

function resolveAuthSecret(): string {
  const secret = process.env.AUTH_SECRET?.trim();
  if (!secret || (isProduction() && secret === "dev-change-me")) {
    if (isProduction()) {
      throw new Error(
        '[env] Configuración inválida: AUTH_SECRET es obligatorio en producción y no puede ser "dev-change-me". Define un secreto real en las variables de entorno.',
      );
    }
    return "dev-change-me";
  }
  return secret;
}

export function getEnv(): AppEnv {
  if (cachedEnv) return cachedEnv;

  const MONGODB_URI = readRequired("MONGODB_URI");
  const MONGODB_DB = process.env.MONGODB_DB?.trim() || "soda_management";
  const AUTH_SECRET = resolveAuthSecret();

  cachedEnv = {
    MONGODB_URI,
    MONGODB_DB,
    AUTH_SECRET,
  };

  return cachedEnv;
}

export type AuthUserConfig = {
  username: string;
  password: string;
  name: string;
  role: "admin" | "vendedor" | "economista";
};

export function getAuthSecret(): string {
  return resolveAuthSecret();
}

function readRequiredAuthEnv(name: string): string {
  const value = process.env[name];
  if (!value || value.trim() === "") {
    throw new Error(
      `[env] Configuración inválida: falta ${name} en producción. Define credenciales explícitas en las variables de entorno.`,
    );
  }
  return value;
}

export function getAuthUsers(): AuthUserConfig[] {
  const prod = isProduction();

  const adminUser = process.env.AUTH_ADMIN_USER?.trim() || "admin";
  const sellerUser = process.env.AUTH_SELLER_USER?.trim() || "vendedor";
  const economistUser = process.env.AUTH_ECONOMIST_USER?.trim() || "economista";

  const adminPass = prod ? readRequiredAuthEnv("AUTH_ADMIN_PASS") : (process.env.AUTH_ADMIN_PASS ?? "admin123");
  const sellerPass = prod ? readRequiredAuthEnv("AUTH_SELLER_PASS") : (process.env.AUTH_SELLER_PASS ?? "vendedor123");
  const economistPass = prod
    ? readRequiredAuthEnv("AUTH_ECONOMIST_PASS")
    : (process.env.AUTH_ECONOMIST_PASS ?? "econo123");

  return [
    { username: adminUser, password: adminPass, name: "Administrador", role: "admin" },
    { username: sellerUser, password: sellerPass, name: "Vendedor", role: "vendedor" },
    { username: economistUser, password: economistPass, name: "Economista", role: "economista" },
  ];
}

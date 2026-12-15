import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { ForbiddenError, UnauthorizedError } from "@/lib/auth/errors";
import { hasUserPermission, type Permission } from "@/lib/auth/permissions";
import type { AuthSession, SessionUser, UserRole } from "@/lib/auth/types";
import { getAuthSecret, getAuthUsers } from "@/config/env";

export const SESSION_COOKIE_NAME = "soda_session";
const SESSION_MAX_AGE_SECONDS = 60 * 60 * 8; // 8 horas

type SessionPayload = {
  sub: string;
  name: string;
  role: UserRole;
  username: string;
  iat: number;
  exp: number;
};

function base64UrlEncode(input: string | Uint8Array): string {
  const buffer = typeof input === "string" ? Buffer.from(input, "utf8") : Buffer.from(input);
  return buffer.toString("base64url");
}

function base64UrlDecode(input: string): string {
  return Buffer.from(input, "base64url").toString("utf8");
}

function sign(data: string, secret: string): string {
  return createHmac("sha256", secret).update(data).digest("base64url");
}

function safeEqual(a: string, b: string): boolean {
  const aBuf = Buffer.from(a);
  const bBuf = Buffer.from(b);
  if (aBuf.length !== bBuf.length) return false;
  return timingSafeEqual(aBuf, bBuf);
}

function isRole(value: unknown): value is UserRole {
  return value === "admin" || value === "vendedor" || value === "economista";
}

function parsePayload(raw: string): SessionPayload | null {
  try {
    const parsed = JSON.parse(raw) as Partial<SessionPayload>;
    if (typeof parsed.sub !== "string" || !parsed.sub) return null;
    if (typeof parsed.name !== "string" || !parsed.name) return null;
    if (typeof parsed.username !== "string" || !parsed.username) return null;
    if (!isRole(parsed.role)) return null;
    if (typeof parsed.iat !== "number" || !Number.isFinite(parsed.iat)) return null;
    if (typeof parsed.exp !== "number" || !Number.isFinite(parsed.exp)) return null;
    return parsed as SessionPayload;
  } catch {
    return null;
  }
}

export function createSessionToken(user: SessionUser & { username: string }): string {
  const now = Math.floor(Date.now() / 1000);
  const payload: SessionPayload = {
    sub: user.id,
    name: user.name ?? user.username,
    role: user.role,
    username: user.username,
    iat: now,
    exp: now + SESSION_MAX_AGE_SECONDS,
  };
  const encodedPayload = base64UrlEncode(JSON.stringify(payload));
  const signature = sign(encodedPayload, getAuthSecret());
  return `${encodedPayload}.${signature}`;
}

export function verifySessionToken(token: string | undefined | null): SessionPayload | null {
  if (!token) return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [encodedPayload, providedSig] = parts;
  if (!encodedPayload || !providedSig) return null;

  const expectedSig = sign(encodedPayload, getAuthSecret());
  if (!safeEqual(providedSig, expectedSig)) return null;

  let payload: SessionPayload | null = null;
  try {
    payload = parsePayload(base64UrlDecode(encodedPayload));
  } catch {
    return null;
  }
  if (!payload) return null;

  const now = Math.floor(Date.now() / 1000);
  if (payload.exp <= now) return null;
  return payload;
}

function payloadToSession(payload: SessionPayload): AuthSession {
  return {
    user: {
      id: payload.sub,
      name: payload.name,
      role: payload.role,
    },
    source: "cookie",
    expiresAt: new Date(payload.exp * 1000).toISOString(),
  };
}

export async function getSession(): Promise<AuthSession | null> {
  const cookieStore = await Promise.resolve(cookies());
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  const payload = verifySessionToken(token);
  if (!payload) return null;
  return payloadToSession(payload);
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

export type AuthenticatedUser = SessionUser & { username: string };

export function authenticateWithPassword(username: string, password: string): AuthenticatedUser | null {
  const normalizedUsername = username.trim().toLowerCase();
  const users = getAuthUsers();
  const match = users.find((u) => u.username.toLowerCase() === normalizedUsername);
  if (!match) return null;
  // Comparación directa (MVP, credenciales de entorno). timingSafeEqual requiere misma longitud.
  const passOk =
    match.password.length === password.length &&
    timingSafeEqual(Buffer.from(match.password), Buffer.from(password));
  if (!passOk) return null;
  return {
    id: `user:${match.role}:${match.username.toLowerCase()}`,
    name: match.name,
    role: match.role,
    username: match.username,
  };
}

export function getSessionCookieOptions() {
  return {
    name: SESSION_COOKIE_NAME,
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_MAX_AGE_SECONDS,
  };
}

export function setSessionCookie(response: { cookies: { set: (opts: any) => void } }, token: string) {
  const opts = getSessionCookieOptions();
  response.cookies.set({ ...opts, value: token });
}

export function clearSessionCookie(response: { cookies: { set: (opts: any) => void } }) {
  const opts = getSessionCookieOptions();
  response.cookies.set({ ...opts, value: "", maxAge: 0 });
}

// Exposed for route handlers that need to craft manual cookie headers in edge-less contexts.
export function buildSessionCookie(token: string): string {
  const opts = getSessionCookieOptions();
  const parts = [
    `${opts.name}=${encodeURIComponent(token)}`,
    `Path=${opts.path}`,
    `Max-Age=${opts.maxAge}`,
    `SameSite=Lax`,
    `HttpOnly`,
  ];
  if (opts.secure) parts.push("Secure");
  return parts.join("; ");
}

export function buildClearedSessionCookie(): string {
  const opts = getSessionCookieOptions();
  const parts = [
    `${opts.name}=`,
    `Path=${opts.path}`,
    `Max-Age=0`,
    `SameSite=Lax`,
    `HttpOnly`,
  ];
  if (opts.secure) parts.push("Secure");
  return parts.join("; ");
}

export function getSessionMaxAgeSeconds() {
  return SESSION_MAX_AGE_SECONDS;
}

import { ValidationError } from "@/features/sales/schemas/sales.schema";
import type { CreateUserInput, UpdateUserInput } from "@/features/users/types/users.types";
import type { UserRole } from "@/lib/auth/types";

const ROLES: readonly UserRole[] = ["admin", "vendedor", "economista"];

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

function parseRole(value: unknown): UserRole {
  if (typeof value !== "string" || !ROLES.includes(value as UserRole)) {
    throw new ValidationError("El campo 'role' debe ser: admin, vendedor o economista.");
  }
  return value as UserRole;
}

export function parseCreateUserInput(input: unknown): CreateUserInput {
  if (!isRecord(input)) throw new ValidationError("El cuerpo de la solicitud debe ser JSON válido.");

  const username = typeof input.username === "string" ? input.username.trim().toLowerCase() : "";
  if (!username || !/^[a-z0-9._-]{3,32}$/.test(username)) {
    throw new ValidationError("El usuario debe tener 3-32 caracteres (letras minúsculas, números, ., _, -).");
  }

  const name = typeof input.name === "string" ? input.name.trim() : "";
  if (!name) throw new ValidationError("El campo 'name' es obligatorio.");

  const password = typeof input.password === "string" ? input.password : "";
  if (password.length < 6) {
    throw new ValidationError("La contraseña debe tener al menos 6 caracteres.");
  }

  const role = parseRole(input.role);
  const email =
    typeof input.email === "string" && input.email.trim() ? input.email.trim().toLowerCase() : undefined;
  const active = typeof input.active === "boolean" ? input.active : true;

  return { username, name, email, role, password, active };
}

export function parseUpdateUserInput(input: unknown): UpdateUserInput {
  if (!isRecord(input)) throw new ValidationError("El cuerpo de la solicitud debe ser JSON válido.");

  const out: UpdateUserInput = {};
  if ("name" in input) {
    const name = typeof input.name === "string" ? input.name.trim() : "";
    if (!name) throw new ValidationError("El campo 'name' no puede estar vacío.");
    out.name = name;
  }
  if ("email" in input) {
    if (input.email === null || input.email === "") {
      out.email = null;
    } else if (typeof input.email === "string") {
      out.email = input.email.trim().toLowerCase();
    } else {
      throw new ValidationError("El campo 'email' debe ser texto.");
    }
  }
  if ("role" in input) {
    out.role = parseRole(input.role);
  }
  if ("active" in input) {
    if (typeof input.active !== "boolean") {
      throw new ValidationError("El campo 'active' debe ser booleano.");
    }
    out.active = input.active;
  }
  if ("password" in input && input.password !== undefined && input.password !== "") {
    if (typeof input.password !== "string" || input.password.length < 6) {
      throw new ValidationError("La contraseña debe tener al menos 6 caracteres.");
    }
    out.password = input.password;
  }

  if (Object.keys(out).length === 0) {
    throw new ValidationError("Debe incluir al menos un campo para actualizar.");
  }
  return out;
}

import { ValidationError } from "@/features/sales/schemas/sales.schema";
import type {
  CreateMenuProductInput,
  MenuCategory,
  UpdateMenuProductInput,
} from "@/features/menu/types/menu.types";

const CATEGORIES: readonly MenuCategory[] = [
  "Desayunos y Comidas",
  "Bebidas Calientes",
  "Bebidas Frías",
];

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

function parseCategory(value: unknown): MenuCategory {
  if (typeof value !== "string" || !CATEGORIES.includes(value as MenuCategory)) {
    throw new ValidationError(
      "La categoría debe ser: Desayunos y Comidas, Bebidas Calientes o Bebidas Frías.",
    );
  }
  return value as MenuCategory;
}

function parseNullablePrice(value: unknown): number | null {
  if (value === null || value === "") return null;
  if (typeof value !== "number" || !Number.isFinite(value) || value < 0) {
    throw new ValidationError("El precio debe ser un número mayor o igual a 0 o nulo.");
  }
  return Math.round(value * 100) / 100;
}

export function parseCreateMenuProductInput(input: unknown): CreateMenuProductInput {
  if (!isRecord(input)) throw new ValidationError("El cuerpo debe ser un objeto JSON válido.");

  const name = typeof input.name === "string" ? input.name.trim() : "";
  if (!name) throw new ValidationError("El nombre del producto es obligatorio.");

  const category = parseCategory(input.category);
  const priceCRC = input.priceCRC === undefined ? null : parseNullablePrice(input.priceCRC);
  const description =
    typeof input.description === "string" && input.description.trim()
      ? input.description.trim()
      : undefined;
  const active = typeof input.active === "boolean" ? input.active : true;
  const sortOrder =
    typeof input.sortOrder === "number" && Number.isFinite(input.sortOrder)
      ? Math.trunc(input.sortOrder)
      : 100;

  return { name, category, priceCRC, imageUrl: null, description, active, sortOrder };
}

export function parseUpdateMenuProductInput(input: unknown): UpdateMenuProductInput {
  if (!isRecord(input)) throw new ValidationError("El cuerpo debe ser un objeto JSON válido.");

  const out: UpdateMenuProductInput = {};
  if ("name" in input) {
    const name = typeof input.name === "string" ? input.name.trim() : "";
    if (!name) throw new ValidationError("El nombre no puede estar vacío.");
    out.name = name;
  }
  if ("category" in input) {
    out.category = parseCategory(input.category);
  }
  if ("priceCRC" in input) {
    out.priceCRC = parseNullablePrice(input.priceCRC);
  }
  if ("imageUrl" in input) {
    out.imageUrl =
      input.imageUrl === null || input.imageUrl === ""
        ? null
        : typeof input.imageUrl === "string"
          ? input.imageUrl.trim()
          : null;
  }
  if ("description" in input) {
    if (input.description === null || input.description === "") {
      out.description = null;
    } else if (typeof input.description === "string") {
      out.description = input.description.trim();
    } else {
      throw new ValidationError("La descripción debe ser texto.");
    }
  }
  if ("active" in input) {
    if (typeof input.active !== "boolean") {
      throw new ValidationError("El campo 'active' debe ser booleano.");
    }
    out.active = input.active;
  }
  if ("sortOrder" in input) {
    if (typeof input.sortOrder !== "number" || !Number.isFinite(input.sortOrder)) {
      throw new ValidationError("El campo 'sortOrder' debe ser numérico.");
    }
    out.sortOrder = Math.trunc(input.sortOrder);
  }

  if (Object.keys(out).length === 0) {
    throw new ValidationError("Debe incluir al menos un campo para actualizar.");
  }
  return out;
}

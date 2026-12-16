import { BASE_MENU_ITEMS } from "@/features/menu/menu-base";
import { menuRepository } from "@/features/menu/repositories/menu.repository";
import type {
  CreateMenuProductInput,
  MenuProduct,
  UpdateMenuProductInput,
} from "@/features/menu/types/menu.types";
import { ConflictError, NotFoundError } from "@/features/sales/services/sales.service";

export const menuService = {
  async ensureBaseMenuSeeded(): Promise<number> {
    const count = await menuRepository.count();
    if (count > 0) return 0;

    const now = new Date().toISOString();
    let inserted = 0;
    for (const item of BASE_MENU_ITEMS) {
      const res = await menuRepository.upsertSeedProduct({
        name: item.name,
        category: item.category,
        priceCRC: null,
        imageUrl: null,
        active: true,
        sortOrder: item.sortOrder,
        createdAt: now,
        updatedAt: now,
      });
      if (res.created) inserted++;
    }
    return inserted;
  },

  async listPublicMenu(): Promise<MenuProduct[]> {
    await this.ensureBaseMenuSeeded();
    return menuRepository.list(true);
  },

  async listAdminMenu(): Promise<MenuProduct[]> {
    await this.ensureBaseMenuSeeded();
    return menuRepository.list(false);
  },

  async createProduct(input: CreateMenuProductInput): Promise<MenuProduct> {
    const now = new Date().toISOString();
    try {
      return await menuRepository.create({
        name: input.name,
        category: input.category,
        priceCRC: input.priceCRC ?? null,
        imageUrl: input.imageUrl ?? null,
        description: input.description,
        active: input.active ?? true,
        sortOrder: input.sortOrder ?? 100,
        createdAt: now,
        updatedAt: now,
      });
    } catch (err: unknown) {
      if (typeof err === "object" && err !== null && (err as { code?: number }).code === 11000) {
        throw new ConflictError("Ya existe un producto con ese nombre.");
      }
      throw err;
    }
  },

  async updateProduct(id: string, input: UpdateMenuProductInput): Promise<MenuProduct> {
    const patch: Record<string, unknown> = {
      updatedAt: new Date().toISOString(),
    };
    if (input.name !== undefined) patch.name = input.name;
    if (input.category !== undefined) patch.category = input.category;
    if ("priceCRC" in input) patch.priceCRC = input.priceCRC ?? null;
    if ("imageUrl" in input) patch.imageUrl = input.imageUrl ?? null;
    if (input.active !== undefined) patch.active = input.active;
    if (input.sortOrder !== undefined) patch.sortOrder = input.sortOrder;

    let unsetDescription = false;
    if (input.description === null) {
      unsetDescription = true;
    } else if (input.description !== undefined) {
      patch.description = input.description;
    }

    const updated = await menuRepository.update(id, patch, unsetDescription);
    if (!updated) throw new NotFoundError("Producto no encontrado.");
    return updated;
  },

  async deleteProduct(id: string): Promise<void> {
    const deleted = await menuRepository.remove(id);
    if (!deleted) throw new NotFoundError("Producto no encontrado.");
  },
};

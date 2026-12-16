export type MenuCategory = "Desayunos y Comidas" | "Bebidas Calientes" | "Bebidas Frías";

export interface MenuProduct {
  id: string;
  name: string;
  category: MenuCategory;
  priceCRC: number | null;
  imageUrl: string | null;
  description?: string;
  active: boolean;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
}

export interface CreateMenuProductInput {
  name: string;
  category: MenuCategory;
  priceCRC?: number | null;
  imageUrl?: string | null;
  description?: string;
  active?: boolean;
  sortOrder?: number;
}

export interface UpdateMenuProductInput {
  name?: string;
  category?: MenuCategory;
  priceCRC?: number | null;
  imageUrl?: string | null;
  description?: string | null;
  active?: boolean;
  sortOrder?: number;
}

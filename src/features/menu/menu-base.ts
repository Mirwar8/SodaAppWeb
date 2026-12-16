import type { MenuCategory } from "@/features/menu/types/menu.types";

export const BASE_MENU_ITEMS: Array<{
  name: string;
  category: MenuCategory;
  sortOrder: number;
}> = [
  // Desayunos y Comidas
  { name: "Tortillas aliñadas con queso", category: "Desayunos y Comidas", sortOrder: 1 },
  { name: "Empanadas de queso", category: "Desayunos y Comidas", sortOrder: 2 },
  { name: "Empanadas de carne", category: "Desayunos y Comidas", sortOrder: 3 },
  { name: "Empanadas de frijoles con queso", category: "Desayunos y Comidas", sortOrder: 4 },
  { name: "Empanadas de picadillo", category: "Desayunos y Comidas", sortOrder: 5 },
  { name: "Empanadas de chicharrón", category: "Desayunos y Comidas", sortOrder: 6 },
  { name: "Gallo de pescado", category: "Desayunos y Comidas", sortOrder: 7 },
  { name: "Gallo de salchichón", category: "Desayunos y Comidas", sortOrder: 8 },
  { name: "Ceviche costeño", category: "Desayunos y Comidas", sortOrder: 9 },
  { name: "Ceviche mixto", category: "Desayunos y Comidas", sortOrder: 10 },
  { name: "Ceviche tradicional", category: "Desayunos y Comidas", sortOrder: 11 },
  { name: "Hamburguesas", category: "Desayunos y Comidas", sortOrder: 12 },
  { name: "Sandwich de carne", category: "Desayunos y Comidas", sortOrder: 13 },
  { name: "Sandwich de jamón y queso", category: "Desayunos y Comidas", sortOrder: 14 },

  // Bebidas Calientes
  { name: "Café negro", category: "Bebidas Calientes", sortOrder: 15 },
  { name: "Café con leche", category: "Bebidas Calientes", sortOrder: 16 },
  { name: "Aguadulce", category: "Bebidas Calientes", sortOrder: 17 },
  { name: "Té", category: "Bebidas Calientes", sortOrder: 18 },
  { name: "Chocolate", category: "Bebidas Calientes", sortOrder: 19 },

  // Bebidas Frías
  { name: "Gaseosas", category: "Bebidas Frías", sortOrder: 20 },
  { name: "Batidos en agua (mora, papaya, crema, piña)", category: "Bebidas Frías", sortOrder: 21 },
  { name: "Batidos en leche (mora, papaya, crema, piña)", category: "Bebidas Frías", sortOrder: 22 },
];

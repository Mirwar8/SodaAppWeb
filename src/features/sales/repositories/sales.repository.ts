import type { Sale } from "@/features/sales/types/sales.types";

export const salesRepository = {
  async list(): Promise<Sale[]> {
    // Placeholder S1: acceso MongoDB se implementa en S3.
    return [];
  },
};

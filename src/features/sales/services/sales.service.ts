import type { CreateSaleInput, Sale } from "@/features/sales/types/sales.types";
import { salesRepository } from "@/features/sales/repositories/sales.repository";

export const salesService = {
  async listSales(): Promise<Sale[]> {
    // Placeholder S2/S3: la lógica real se implementa en S3.
    return salesRepository.list();
  },

  async createSale(_input: CreateSaleInput): Promise<Sale> {
    // Placeholder S2/S3: validar con schema y aplicar reglas de negocio en S3.
    throw new Error("Not implemented (S3)");
  },
};

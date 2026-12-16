import { getCurrentUser } from "@/lib/auth/session";
import { UnauthorizedError } from "@/lib/auth/errors";
import { auditService } from "@/features/audit/services/audit.service";
import { purchasesRepository } from "@/features/purchases/repositories/purchases.repository";
import type {
  CreatePurchaseInput,
  Purchase,
  PurchaseListFilters,
  UpdatePurchaseInput,
} from "@/features/purchases/types/purchase.types";
import { NotFoundError } from "@/features/sales/services/sales.service";

export const purchasesService = {
  async listPurchases(filters: PurchaseListFilters = {}): Promise<Purchase[]> {
    return purchasesRepository.list(filters);
  },

  async getPurchaseById(id: string): Promise<Purchase> {
    const purchase = await purchasesRepository.getById(id);
    if (!purchase) throw new NotFoundError("Compra no encontrada.");
    return purchase;
  },

  async createPurchase(input: CreatePurchaseInput): Promise<Purchase> {
    const actor = await getCurrentUser();
    if (!actor) throw new UnauthorizedError();
    const now = new Date().toISOString();

    const created = await purchasesRepository.create({
      date: input.date,
      supplierName: input.supplierName,
      supplierInvoiceNumber: input.supplierInvoiceNumber,
      items: input.items,
      totalPaidCRC: input.totalPaidCRC,
      paymentMethod: input.paymentMethod,
      status: input.status,
      note: input.note,
      createdAt: now,
      createdBy: actor.id,
      updatedAt: now,
      updatedBy: actor.id,
    });

    await auditService.log({
      resource: "purchase",
      resourceId: created.id,
      action: "create",
      actor,
      summary: `Compra a ${created.supplierName} por ₡${created.totalPaidCRC} (${created.status}).`,
    });

    return created;
  },

  async updatePurchase(id: string, input: UpdatePurchaseInput): Promise<Purchase> {
    const actor = await getCurrentUser();
    if (!actor) throw new UnauthorizedError();

    const patch: Record<string, unknown> = {
      updatedAt: new Date().toISOString(),
      updatedBy: actor.id,
    };
    const unsetFields: Array<"note" | "supplierInvoiceNumber"> = [];

    if (input.date !== undefined) patch.date = input.date;
    if (input.supplierName !== undefined) patch.supplierName = input.supplierName;
    if (input.items !== undefined) patch.items = input.items;
    if (input.totalPaidCRC !== undefined) patch.totalPaidCRC = input.totalPaidCRC;
    if (input.paymentMethod !== undefined) patch.paymentMethod = input.paymentMethod;
    if (input.status !== undefined) patch.status = input.status;

    if (input.supplierInvoiceNumber === null) {
      unsetFields.push("supplierInvoiceNumber");
    } else if (input.supplierInvoiceNumber !== undefined) {
      patch.supplierInvoiceNumber = input.supplierInvoiceNumber;
    }

    if (input.note === null) {
      unsetFields.push("note");
    } else if (input.note !== undefined) {
      patch.note = input.note;
    }

    const updated = await purchasesRepository.update(id, patch, unsetFields);
    if (!updated) throw new NotFoundError("Compra no encontrada.");

    await auditService.log({
      resource: "purchase",
      resourceId: updated.id,
      action: "update",
      actor,
      summary: `Compra a ${updated.supplierName} actualizada (${updated.status}).`,
    });

    return updated;
  },
};

import { getCurrentUser } from "@/lib/auth/session";
import { UnauthorizedError } from "@/lib/auth/errors";
import { auditService } from "@/features/audit/services/audit.service";
import { expensesRepository } from "@/features/expenses/repositories/expenses.repository";
import type {
  CreateExpenseInput,
  Expense,
  ExpenseListFilters,
  UpdateExpenseInput,
} from "@/features/expenses/types/expenses.types";
import { NotFoundError } from "@/features/sales/services/sales.service";

export const expensesService = {
  async listExpenses(filters: ExpenseListFilters = {}): Promise<Expense[]> {
    return expensesRepository.list(filters);
  },

  async createExpense(input: CreateExpenseInput): Promise<Expense> {
    const actor = await getCurrentUser();
    if (!actor) throw new UnauthorizedError();
    const now = new Date().toISOString();

    const created = await expensesRepository.create({
      date: input.date,
      category: input.category,
      description: input.description,
      amountCRC: input.amountCRC,
      paymentMethod: input.paymentMethod,
      status: input.status,
      note: input.note,
      createdAt: now,
      createdBy: actor.id,
      updatedAt: now,
      updatedBy: actor.id,
    });

    await auditService.log({
      resource: "expense",
      resourceId: created.id,
      action: "create",
      actor,
      summary: `Gasto (${created.category}: ${created.description}) por ₡${created.amountCRC}.`,
    });

    return created;
  },

  async updateExpense(id: string, input: UpdateExpenseInput): Promise<Expense> {
    const actor = await getCurrentUser();
    if (!actor) throw new UnauthorizedError();

    const patch: Record<string, unknown> = {
      updatedAt: new Date().toISOString(),
      updatedBy: actor.id,
    };
    if (input.date !== undefined) patch.date = input.date;
    if (input.category !== undefined) patch.category = input.category;
    if (input.description !== undefined) patch.description = input.description;
    if (input.amountCRC !== undefined) patch.amountCRC = input.amountCRC;
    if (input.paymentMethod !== undefined) patch.paymentMethod = input.paymentMethod;
    if (input.status !== undefined) patch.status = input.status;

    let unsetNote = false;
    if (input.note === null) {
      unsetNote = true;
    } else if (input.note !== undefined) {
      patch.note = input.note;
    }

    const updated = await expensesRepository.update(id, patch, unsetNote);
    if (!updated) throw new NotFoundError("Gasto no encontrado.");

    await auditService.log({
      resource: "expense",
      resourceId: updated.id,
      action: "update",
      actor,
      summary: `Gasto ${updated.description} actualizado (${updated.status}).`,
    });

    return updated;
  },
};

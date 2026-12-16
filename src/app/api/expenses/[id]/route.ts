import { NextResponse } from "next/server";
import { requirePermission } from "@/lib/auth/session";
import { apiErrorResponse, parseJsonBody } from "@/lib/api/error-handler";
import { parseUpdateExpenseInput } from "@/features/expenses/schemas/expenses.schema";
import { expensesService } from "@/features/expenses/services/expenses.service";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    await requirePermission("expenses:update");
    const { id } = await context.params;
    const body = await parseJsonBody(request);
    const input = parseUpdateExpenseInput(body);
    const data = await expensesService.updateExpense(id, input);
    return NextResponse.json({ data }, { status: 200 });
  } catch (error) {
    return apiErrorResponse(error);
  }
}

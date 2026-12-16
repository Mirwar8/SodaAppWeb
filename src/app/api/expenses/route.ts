import { NextResponse } from "next/server";
import { requirePermission } from "@/lib/auth/session";
import { apiErrorResponse, parseJsonBody } from "@/lib/api/error-handler";
import {
  parseCreateExpenseInput,
  parseExpenseListFilters,
} from "@/features/expenses/schemas/expenses.schema";
import { expensesService } from "@/features/expenses/services/expenses.service";

export async function GET(request: Request) {
  try {
    await requirePermission("expenses:read");
    const url = new URL(request.url);
    const filters = parseExpenseListFilters(url.searchParams);
    const data = await expensesService.listExpenses(filters);
    return NextResponse.json({ data }, { status: 200 });
  } catch (error) {
    return apiErrorResponse(error);
  }
}

export async function POST(request: Request) {
  try {
    await requirePermission("expenses:create");
    const body = await parseJsonBody(request);
    const input = parseCreateExpenseInput(body);
    const data = await expensesService.createExpense(input);
    return NextResponse.json({ data }, { status: 201 });
  } catch (error) {
    return apiErrorResponse(error);
  }
}

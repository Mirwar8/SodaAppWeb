import type { PaymentMethod } from "@/features/sales/types/sales.types";

export type ExpenseStatus = "pagado" | "pendiente";

export interface Expense {
  id: string;
  date: string; // YYYY-MM-DD
  category: string;
  description: string;
  amountCRC: number;
  paymentMethod: PaymentMethod;
  status: ExpenseStatus;
  note?: string;
  createdAt: string;
  createdBy: string;
  updatedAt: string;
  updatedBy: string;
}

export interface CreateExpenseInput {
  date: string;
  category: string;
  description: string;
  amountCRC: number;
  paymentMethod: PaymentMethod;
  status: ExpenseStatus;
  note?: string;
}

export interface UpdateExpenseInput {
  date?: string;
  category?: string;
  description?: string;
  amountCRC?: number;
  paymentMethod?: PaymentMethod;
  status?: ExpenseStatus;
  note?: string | null;
}

export interface ExpenseListFilters {
  fechaDesde?: string;
  fechaHasta?: string;
  status?: ExpenseStatus;
}

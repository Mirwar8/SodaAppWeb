import type { PaymentMethod } from "@/features/sales/types/sales.types";

export type PurchaseStatus = "pagada" | "pendiente";

export interface PurchaseItem {
  productName: string;
  quantity?: number;
  unitPriceCRC?: number;
  lineTotalCRC?: number;
}

export interface Purchase {
  id: string;
  date: string; // YYYY-MM-DD
  supplierName: string;
  supplierInvoiceNumber?: string;
  items: PurchaseItem[];
  totalPaidCRC: number;
  paymentMethod: PaymentMethod;
  status: PurchaseStatus;
  note?: string;
  createdAt: string;
  createdBy: string;
  updatedAt: string;
  updatedBy: string;
}

export interface CreatePurchaseInput {
  date: string;
  supplierName: string;
  supplierInvoiceNumber?: string;
  items: PurchaseItem[];
  totalPaidCRC: number;
  paymentMethod: PaymentMethod;
  status: PurchaseStatus;
  note?: string;
}

export interface UpdatePurchaseInput {
  date?: string;
  supplierName?: string;
  supplierInvoiceNumber?: string | null;
  items?: PurchaseItem[];
  totalPaidCRC?: number;
  paymentMethod?: PaymentMethod;
  status?: PurchaseStatus;
  note?: string | null;
}

export interface PurchaseListFilters {
  fechaDesde?: string;
  fechaHasta?: string;
  status?: PurchaseStatus;
}

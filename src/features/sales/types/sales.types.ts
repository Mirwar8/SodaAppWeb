export type SaleStatus = "pending" | "paid" | "cancelled";

export interface SaleLineItem {
  productId: string;
  name: string;
  quantity: number;
  unitPrice: number;
}

export interface Sale {
  id: string;
  items: SaleLineItem[];
  total: number;
  status: SaleStatus;
  createdAt: string;
}

export interface CreateSaleInput {
  items: Array<{
    productId: string;
    quantity: number;
  }>;
  notes?: string;
}

export type PurchaseStatus = "draft" | "ordered" | "received";

export interface Purchase {
  id: string;
  supplierName: string;
  total: number;
  status: PurchaseStatus;
  createdAt: string;
}

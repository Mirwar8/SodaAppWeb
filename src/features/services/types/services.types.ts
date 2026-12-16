export type ServiceStatus = "pendiente" | "pagado";

export interface UtilityService {
  id: string;
  name: string;
  provider: string;
  cutoffDate: string; // YYYY-MM-DD
  paymentDate: string | null; // YYYY-MM-DD | null
  amountCRC: number;
  status: ServiceStatus;
  note?: string;
  createdAt: string;
  createdBy: string;
  updatedAt: string;
  updatedBy: string;
}

export interface CreateServiceInput {
  name: string;
  provider: string;
  cutoffDate: string;
  paymentDate?: string | null;
  amountCRC: number;
  status: ServiceStatus;
  note?: string;
}

export interface UpdateServiceInput {
  name?: string;
  provider?: string;
  cutoffDate?: string;
  paymentDate?: string | null;
  amountCRC?: number;
  status?: ServiceStatus;
  note?: string | null;
}

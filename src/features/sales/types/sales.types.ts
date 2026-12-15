export type SaleStatus = "active" | "voided";

export type PaymentMethod = "cash" | "sinpe" | "card" | "transfer" | "other";

export interface SaleAuditEntry {
  at: string; // ISO datetime
  byUserId: string;
  byUserName?: string;
  action: "create" | "update" | "void" | "refund";
  reason?: string;
}

/**
 * Modelo D2 (S2: solo tipos, sin lógica).
 */
export interface Sale {
  id: string;
  /** Fecha del negocio (YYYY-MM-DD) */
  fecha: string;
  /** Hora opcional (HH:mm) si se captura */
  hora?: string;
  /** Hora reportada / mostrada para reporte */
  horaReportada: string;
  /** Formato: N-YYYYMMDD */
  numeroFactura: string;
  /** Total en colones (CRC) */
  totalCRC: number;
  /** Método de pago */
  metodoPago: PaymentMethod;
  /** Estado de la venta */
  estado: SaleStatus;
  /** Vendedor que registró */
  vendedorId: string;
  vendedorNombre?: string;
  /** Nota opcional */
  nota?: string;
  /** Auditoría */
  createdAt: string;
  updatedAt: string;
  voidedAt?: string;
  audit: SaleAuditEntry[];
}

export interface CreateSaleInput {
  fecha: string;
  hora?: string;
  totalCRC: number;
  metodoPago: PaymentMethod;
  nota?: string;
  // vendedorId se tomará de la sesión en S3; no confiar en cliente.
}

export interface UpdateSaleInput {
  fecha?: string;
  hora?: string;
  totalCRC?: number;
  metodoPago?: PaymentMethod;
  nota?: string;
  reason?: string;
}

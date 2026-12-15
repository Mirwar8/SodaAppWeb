export type SaleStatus = "valida" | "anulada" | "devuelta";

export type PaymentMethod = "efectivo" | "sinpe" | "tarjeta" | "otro";

export interface Sale {
  id: string;
  /** Fecha del negocio (YYYY-MM-DD) */
  fecha: string;
  /** Hora opcional (HH:mm). Si no hay hora => null */
  hora: string | null;
  /** true solo cuando la hora fue reportada explícitamente */
  horaReportada: boolean;
  /** Formato: {consecutivo}-{YYYYMMDD} (consecutivo diario, ej: 1-20260315) */
  numeroFactura: string;
  /** Total en colones enteros (CRC), sin decimales */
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
  createdBy: string;
  updatedAt: string;
  updatedBy: string;
  voidedAt?: string;
  voidedBy?: string;
  voidReason?: string;
}

export interface CreateSaleInput {
  fecha: string;
  hora?: string | null;
  /** Colones enteros (CRC) */
  totalCRC: number;
  metodoPago: PaymentMethod;
  nota?: string;
}

export interface UpdateSaleInput {
  /** La fecha no es editable porque forma parte del numeroFactura. */
  hora?: string | null;
  /** Colones enteros (CRC) */
  totalCRC?: number;
  metodoPago?: PaymentMethod;
  nota?: string | null;
}

export interface SaleListFilters {
  fechaDesde?: string;
  fechaHasta?: string;
  numeroFactura?: string;
}

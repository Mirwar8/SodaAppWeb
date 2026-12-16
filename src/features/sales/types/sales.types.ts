export type SaleStatus = "valida" | "anulada" | "devuelta";

export type PaymentMethod = "efectivo" | "sinpe" | "tarjeta" | "otro";

export interface SaleItem {
  /** Nombre libre del producto/item (manual, sin catalogo en S7a). */
  productName: string;
  /** Cantidad opcional (> 0). */
  quantity?: number;
  /** Precio unitario opcional en colones enteros (CRC). */
  unitPriceCRC?: number | null;
  /** Total de linea opcional en colones enteros (CRC). */
  lineTotalCRC?: number | null;
}

export interface Sale {
  id: string;
  /** Fecha del negocio (YYYY-MM-DD) */
  fecha: string;
  /** Hora opcional (HH:mm). Si no hay hora => null */
  hora: string | null;
  /** true solo cuando la hora fue reportada explicitamente */
  horaReportada: boolean;
  /** Formato: {consecutivo}-{YYYYMMDD} (consecutivo diario, ej: 1-20260315) */
  numeroFactura: string;
  /** Total en colones enteros (CRC), sin decimales */
  totalCRC: number;
  /** Metodo de pago */
  metodoPago: PaymentMethod;
  /** Estado de la venta */
  estado: SaleStatus;
  /** Vendedor que registro */
  vendedorId: string;
  vendedorNombre?: string;
  /** Cliente simbolico opcional (texto libre, sin modulo de clientes). */
  clienteSimbolico?: string | null;
  /** Items opcionales manuales (S7a). Ausente en ventas antiguas. */
  items?: SaleItem[];
  /** Nota opcional */
  nota?: string;
  /** Auditoria */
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
  /** Cliente simbolico opcional (texto libre). null limpia. */
  clienteSimbolico?: string | null;
  /** Items opcionales manuales (S7a). */
  items?: SaleItem[];
  nota?: string;
}

export interface UpdateSaleInput {
  /** La fecha no es editable porque forma parte del numeroFactura. */
  hora?: string | null;
  /** Colones enteros (CRC) */
  totalCRC?: number;
  metodoPago?: PaymentMethod;
  /** Cliente simbolico opcional (texto libre). null limpia. */
  clienteSimbolico?: string | null;
  /** Items opcionales manuales (S7a). */
  items?: SaleItem[];
  nota?: string | null;
}

export interface SaleListFilters {
  fechaDesde?: string;
  fechaHasta?: string;
  numeroFactura?: string;
}

export type ReportDateRange = {
  /** YYYY-MM-DD; null cuando no se envió filtro (rango global). */
  fechaDesde: string | null;
  /** YYYY-MM-DD; null cuando no se envió filtro (rango global). */
  fechaHasta: string | null;
};

export type BasicReportMetrics = {
  /** Suma de totalCRC de ventas con estado "valida" dentro del rango. */
  totalVendidoCRC: number;
  /** Cantidad de ventas con estado "valida" dentro del rango. */
  cantidadTransacciones: number;
  /** Venta válida de mayor monto en el rango (0 si no hay ventas válidas). */
  ventaMaximaCRC: number;
  /** Promedio por transacción válida (CRC). */
  ticketPromedioCRC: number;
  /** Total de compras en el rango. */
  totalComprasCRC: number;
  /** Total de gastos en el rango. */
  totalGastosCRC: number;
  /** Total de servicios pagados en el rango. */
  totalServiciosPagadosCRC: number;
  /** Suma de compras + gastos + servicios pagados. */
  totalCompradoGastadoCRC: number;
  /** Balance simple informativo: ventas - compras - gastos. */
  balanceSimpleCRC: number;
  /** Cantidad de obligaciones pendientes (servicios/compras/gastos pendientes). */
  pendientesPago: number;
  /** Monto total pendiente por pagar (CRC). */
  pendientesPagoCRC: number;
  /** Conteos por estado de ventas dentro del rango. */
  conteosPorEstado: {
    valida: number;
    anulada: number;
    devuelta: number;
  };
};

export type BasicReport = {
  range: ReportDateRange;
  metrics: BasicReportMetrics;
};

export type BasicReportFilters = {
  fechaDesde?: string;
  fechaHasta?: string;
};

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
  /** Promedio por transacción válida (entero CRC, redondeado; 0 si no hay ventas válidas). */
  ticketPromedioCRC: number;
  /** Placeholder: compras aún no implementadas en S4a. */
  totalCompradoGastadoCRC: number;
  /** Placeholder: cuentas por pagar aún no implementadas en S4a. */
  pendientesPago: number;
  /** Conteos por estado dentro del rango (incluye válidas para trazabilidad). */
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

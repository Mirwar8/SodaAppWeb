import type { PaymentMethod, SaleStatus } from "@/features/sales/types/sales.types";

export function formatCRC(value: number): string {
  const safe = Number.isFinite(value) ? value : 0;
  return new Intl.NumberFormat("es-CR", {
    style: "currency",
    currency: "CRC",
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(safe);
}

export function formatSaleDate(fecha: string, hora: string | null): string {
  if (!fecha) return "-";
  return hora ? `${fecha} ${hora}` : fecha;
}

export function paymentMethodLabel(method: PaymentMethod): string {
  const labels: Record<PaymentMethod, string> = {
    efectivo: "Efectivo",
    sinpe: "SINPE",
    tarjeta: "Tarjeta",
    otro: "Otro",
  };
  return labels[method] ?? method;
}

export function saleStatusLabel(status: SaleStatus): string {
  const labels: Record<SaleStatus, string> = {
    valida: "Válida",
    anulada: "Anulada",
    devuelta: "Devuelta",
  };
  return labels[status] ?? status;
}

export function saleStatusClass(status: SaleStatus): string {
  switch (status) {
    case "valida":
      return "bg-emerald-50 text-emerald-700 ring-emerald-200";
    case "anulada":
      return "bg-rose-50 text-rose-700 ring-rose-200";
    case "devuelta":
      return "bg-amber-50 text-amber-700 ring-amber-200";
    default:
      return "bg-slate-50 text-slate-700 ring-slate-200";
  }
}

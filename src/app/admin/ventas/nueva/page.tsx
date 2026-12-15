import Link from "next/link";
import { SaleForm } from "@/features/sales/components/SaleForm";

export default function NuevaVentaPage() {
  return (
    <section className="mx-auto max-w-3xl space-y-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-sm text-slate-500">
            <Link href="/admin/ventas" className="hover:underline">
              Ventas
            </Link>{" "}
            / Nueva
          </p>
          <h1 className="mt-2 text-2xl font-semibold text-slate-900">Nueva venta</h1>
          <p className="mt-1 text-sm text-slate-600">
            Registra una venta en colones (CRC). El número de factura se genera automáticamente.
          </p>
        </div>
      </div>

      <SaleForm />

      <p className="text-xs text-slate-500">
        Nota: si la API responde 401/403, es porque la autenticación real aún no está configurada.
      </p>
    </section>
  );
}

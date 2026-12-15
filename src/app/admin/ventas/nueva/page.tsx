import Link from "next/link";
import { redirect } from "next/navigation";
import { SaleForm } from "@/features/sales/components/SaleForm";
import { hasPermission } from "@/lib/auth/permissions";
import { getSession } from "@/lib/auth/session";

export default async function NuevaVentaPage() {
  const session = await getSession();
  if (!session) redirect("/login");
  if (!hasPermission(session.user.role, "sales:create")) {
    redirect("/admin/ventas");
  }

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
        Nota: esta pantalla requiere un usuario con permiso para crear ventas.
      </p>
    </section>
  );
}

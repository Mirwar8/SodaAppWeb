"use client";

import { useCallback, useEffect, useState } from "react";
import type { Purchase, PurchaseItem, PurchaseStatus } from "@/features/purchases/types/purchase.types";
import type { PaymentMethod } from "@/features/sales/types/sales.types";
import { formatCRC, paymentMethodLabel } from "@/features/sales/utils/format";
import { hasPermission } from "@/lib/auth/permissions";
import type { UserRole } from "@/lib/auth/types";

function todayISO() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export default function ComprasPage() {
  const [purchases, setPurchases] = useState<Purchase[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [role, setRole] = useState<UserRole | null>(null);

  // Form
  const [showForm, setShowForm] = useState(false);
  const [date, setDate] = useState(todayISO());
  const [supplierName, setSupplierName] = useState("");
  const [supplierInvoiceNumber, setSupplierInvoiceNumber] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("efectivo");
  const [status, setStatus] = useState<PurchaseStatus>("pagada");
  const [totalPaidCRC, setTotalPaidCRC] = useState("");
  const [note, setNote] = useState("");
  const [items, setItems] = useState<Array<{ productName: string; quantity: string; unitPriceCRC: string }>>([
    { productName: "", quantity: "", unitPriceCRC: "" },
  ]);
  const [submitting, setSubmitting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [meRes, listRes] = await Promise.all([
        fetch("/api/auth/me", { cache: "no-store" }),
        fetch("/api/purchases", { cache: "no-store" }),
      ]);
      if (meRes.ok) {
        const me = await meRes.json();
        setRole(me.data?.user?.role ?? null);
      }
      const listJson = await listRes.json();
      if (!listRes.ok) throw new Error(listJson.error || "No se pudieron cargar las compras.");
      setPurchases(listJson.data ?? []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error cargando compras.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const canCreate = role ? hasPermission(role, "purchases:create") : false;
  const canUpdate = role ? hasPermission(role, "purchases:update") : false;

  const addItemRow = () => {
    setItems((prev) => [...prev, { productName: "", quantity: "", unitPriceCRC: "" }]);
  };

  const removeItemRow = (idx: number) => {
    setItems((prev) => (prev.length > 1 ? prev.filter((_, i) => i !== idx) : prev));
  };

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const parsedItems: PurchaseItem[] = items
      .filter((it) => it.productName.trim())
      .map((it) => {
        const out: PurchaseItem = { productName: it.productName.trim() };
        if (it.quantity.trim()) out.quantity = Number(it.quantity.replace(",", "."));
        if (it.unitPriceCRC.trim()) out.unitPriceCRC = Number(it.unitPriceCRC.replace(",", "."));
        return out;
      });

    if (parsedItems.length === 0) {
      setError("Agrega al menos un producto a la compra.");
      return;
    }

    const total = Number(totalPaidCRC.trim().replace(",", "."));
    if (!Number.isFinite(total) || total <= 0) {
      setError("Ingresa un total pagado válido mayor a 0.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/purchases", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          date,
          supplierName: supplierName.trim(),
          supplierInvoiceNumber: supplierInvoiceNumber.trim() || undefined,
          items: parsedItems,
          totalPaidCRC: Math.round(total * 100) / 100,
          paymentMethod,
          status,
          note: note.trim() || undefined,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "No se pudo guardar la compra.");
      setSupplierName("");
      setSupplierInvoiceNumber("");
      setTotalPaidCRC("");
      setNote("");
      setItems([{ productName: "", quantity: "", unitPriceCRC: "" }]);
      setShowForm(false);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error guardando compra.");
    } finally {
      setSubmitting(false);
    }
  };

  const markPaid = async (id: string) => {
    try {
      const res = await fetch(`/api/purchases/${encodeURIComponent(id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "pagada" }),
      });
      if (!res.ok) {
        const j = await res.json().catch(() => ({}));
        throw new Error(j.error || "No se pudo actualizar la compra.");
      }
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error actualizando compra.");
    }
  };

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#161D17]">Compras</h1>
          <p className="mt-1 text-sm text-[#546356]">
            Registro de compras a proveedores con detalle manual de productos.
          </p>
        </div>
        {canCreate && (
          <button
            type="button"
            onClick={() => setShowForm((v) => !v)}
            className="rounded-lg bg-[#00450D] px-4 py-2 text-sm font-medium text-white hover:bg-[#005B12]"
          >
            {showForm ? "Cerrar formulario" : "Nueva compra"}
          </button>
        )}
      </div>

      {showForm && canCreate && (
        <form
          onSubmit={onSubmit}
          className="space-y-4 rounded-xl border border-[#C0C9BB]/70 bg-white p-5"
        >
          <h2 className="font-display text-base font-semibold text-[#161D17]">
            Registrar compra
          </h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <label className="flex flex-col gap-1 text-sm">
              <span className="font-medium text-[#3B493D]">Fecha *</span>
              <input
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="rounded-md border border-[#C0C9BB] px-3 py-2 text-sm"
              />
            </label>
            <label className="flex flex-col gap-1 text-sm">
              <span className="font-medium text-[#3B493D]">Proveedor *</span>
              <input
                type="text"
                required
                placeholder="Ej: Distribuidora Central"
                value={supplierName}
                onChange={(e) => setSupplierName(e.target.value)}
                className="rounded-md border border-[#C0C9BB] px-3 py-2 text-sm"
              />
            </label>
            <label className="flex flex-col gap-1 text-sm">
              <span className="font-medium text-[#3B493D]">N.º factura proveedor</span>
              <input
                type="text"
                placeholder="Opcional"
                value={supplierInvoiceNumber}
                onChange={(e) => setSupplierInvoiceNumber(e.target.value)}
                className="rounded-md border border-[#C0C9BB] px-3 py-2 text-sm"
              />
            </label>
            <label className="flex flex-col gap-1 text-sm">
              <span className="font-medium text-[#3B493D]">Total pagado (CRC) *</span>
              <input
                type="number"
                step="0.01"
                min="0.01"
                required
                placeholder="Ej: 18500"
                value={totalPaidCRC}
                onChange={(e) => setTotalPaidCRC(e.target.value)}
                className="rounded-md border border-[#C0C9BB] px-3 py-2 text-sm font-mono-num"
              />
            </label>
            <label className="flex flex-col gap-1 text-sm">
              <span className="font-medium text-[#3B493D]">Método de pago *</span>
              <select
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
                className="rounded-md border border-[#C0C9BB] px-3 py-2 text-sm"
              >
                <option value="efectivo">Efectivo</option>
                <option value="sinpe">SINPE</option>
                <option value="tarjeta">Tarjeta</option>
                <option value="otro">Otro</option>
              </select>
            </label>
            <label className="flex flex-col gap-1 text-sm">
              <span className="font-medium text-[#3B493D]">Estado *</span>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as PurchaseStatus)}
                className="rounded-md border border-[#C0C9BB] px-3 py-2 text-sm"
              >
                <option value="pagada">Pagada</option>
                <option value="pendiente">Pendiente</option>
              </select>
            </label>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-[#3B493D]">Productos comprados *</span>
              <button
                type="button"
                onClick={addItemRow}
                className="text-xs font-medium text-[#00450D] hover:underline"
              >
                + Agregar línea
              </button>
            </div>
            {items.map((it, idx) => (
              <div key={idx} className="grid grid-cols-1 gap-2 sm:grid-cols-4">
                <input
                  type="text"
                  required
                  placeholder="Producto (ej: Queso mozzarella)"
                  value={it.productName}
                  onChange={(e) =>
                    setItems((prev) =>
                      prev.map((row, i) => (i === idx ? { ...row, productName: e.target.value } : row)),
                    )
                  }
                  className="sm:col-span-2 rounded-md border border-[#C0C9BB] px-3 py-1.5 text-sm"
                />
                <input
                  type="number"
                  step="0.01"
                  min="0.01"
                  placeholder="Cant. (opc)"
                  value={it.quantity}
                  onChange={(e) =>
                    setItems((prev) =>
                      prev.map((row, i) => (i === idx ? { ...row, quantity: e.target.value } : row)),
                    )
                  }
                  className="rounded-md border border-[#C0C9BB] px-3 py-1.5 text-sm"
                />
                <div className="flex gap-2">
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    placeholder="Precio u. (opc)"
                    value={it.unitPriceCRC}
                    onChange={(e) =>
                      setItems((prev) =>
                        prev.map((row, i) =>
                          i === idx ? { ...row, unitPriceCRC: e.target.value } : row,
                        ),
                      )
                    }
                    className="w-full rounded-md border border-[#C0C9BB] px-3 py-1.5 text-sm"
                  />
                  {items.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeItemRow(idx)}
                      className="rounded border border-rose-200 px-2 text-xs text-rose-700"
                    >
                      ✕
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>

          <label className="flex flex-col gap-1 text-sm">
            <span className="font-medium text-[#3B493D]">Nota (opcional)</span>
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              className="rounded-md border border-[#C0C9BB] px-3 py-2 text-sm"
            />
          </label>

          <button
            type="submit"
            disabled={submitting}
            className="rounded-lg bg-[#00450D] px-5 py-2 text-sm font-medium text-white hover:bg-[#005B12] disabled:opacity-60"
          >
            {submitting ? "Guardando…" : "Guardar compra"}
          </button>
        </form>
      )}

      {error && (
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
          {error}
        </div>
      )}

      {loading ? (
        <div className="rounded-xl border border-[#C0C9BB]/70 bg-white p-8 text-center text-sm text-[#546356]">
          Cargando compras…
        </div>
      ) : purchases.length === 0 ? (
        <div className="rounded-xl border border-[#C0C9BB]/70 bg-white p-8 text-center text-sm text-[#546356]">
          No hay compras registradas aún.
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-[#C0C9BB]/70 bg-white">
          <table className="min-w-full divide-y divide-[#C0C9BB]/50 text-sm">
            <thead className="bg-[#F2F5EC] text-left text-xs font-semibold uppercase text-[#3B493D]">
              <tr>
                <th className="px-4 py-3">Fecha</th>
                <th className="px-4 py-3">Proveedor</th>
                <th className="px-4 py-3">Productos</th>
                <th className="px-4 py-3">Método</th>
                <th className="px-4 py-3">Estado</th>
                <th className="px-4 py-3 text-right">Total</th>
                {canUpdate && <th className="px-4 py-3 text-right">Acción</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#C0C9BB]/40">
              {purchases.map((p) => (
                <tr key={p.id}>
                  <td className="font-mono-num px-4 py-3">{p.date}</td>
                  <td className="px-4 py-3 font-medium text-[#161D17]">{p.supplierName}</td>
                  <td className="px-4 py-3 text-[#546356]">
                    {p.items.map((i) => i.productName).join(", ")}
                  </td>
                  <td className="px-4 py-3">{paymentMethodLabel(p.paymentMethod)}</td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${
                        p.status === "pagada"
                          ? "bg-emerald-50 text-emerald-700"
                          : "bg-amber-50 text-amber-800"
                      }`}
                    >
                      {p.status}
                    </span>
                  </td>
                  <td className="font-mono-num px-4 py-3 text-right font-semibold text-[#161D17]">
                    {formatCRC(p.totalPaidCRC)}
                  </td>
                  {canUpdate && (
                    <td className="px-4 py-3 text-right">
                      {p.status === "pendiente" && (
                        <button
                          type="button"
                          onClick={() => markPaid(p.id)}
                          className="rounded border border-[#00450D] px-2.5 py-1 text-xs font-medium text-[#00450D] hover:bg-[#ECF3E4]"
                        >
                          Marcar pagada
                        </button>
                      )}
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

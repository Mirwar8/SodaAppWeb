"use client";

import { useCallback, useEffect, useState } from "react";
import type { Expense, ExpenseStatus } from "@/features/expenses/types/expenses.types";
import type { PaymentMethod } from "@/features/sales/types/sales.types";
import { formatCRC, paymentMethodLabel } from "@/features/sales/utils/format";
import { hasPermission } from "@/lib/auth/permissions";
import type { UserRole } from "@/lib/auth/types";

function todayISO() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export default function GastosPage() {
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [role, setRole] = useState<UserRole | null>(null);

  const [showForm, setShowForm] = useState(false);
  const [date, setDate] = useState(todayISO());
  const [category, setCategory] = useState("Insumos");
  const [description, setDescription] = useState("");
  const [amountCRC, setAmountCRC] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("efectivo");
  const [status, setStatus] = useState<ExpenseStatus>("pagado");
  const [note, setNote] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [meRes, listRes] = await Promise.all([
        fetch("/api/auth/me", { cache: "no-store" }),
        fetch("/api/expenses", { cache: "no-store" }),
      ]);
      if (meRes.ok) {
        const me = await meRes.json();
        setRole(me.data?.user?.role ?? null);
      }
      const json = await listRes.json();
      if (!listRes.ok) throw new Error(json.error || "No se pudieron cargar los gastos.");
      setExpenses(json.data ?? []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error cargando gastos.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const canCreate = role ? hasPermission(role, "expenses:create") : false;
  const canUpdate = role ? hasPermission(role, "expenses:update") : false;

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const amount = Number(amountCRC.trim().replace(",", "."));
    if (!Number.isFinite(amount) || amount <= 0) {
      setError("El monto debe ser mayor a 0.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/expenses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          date,
          category: category.trim(),
          description: description.trim(),
          amountCRC: Math.round(amount * 100) / 100,
          paymentMethod,
          status,
          note: note.trim() || undefined,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "No se pudo guardar el gasto.");
      setDescription("");
      setAmountCRC("");
      setNote("");
      setShowForm(false);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error guardando gasto.");
    } finally {
      setSubmitting(false);
    }
  };

  const markPaid = async (id: string) => {
    try {
      const res = await fetch(`/api/expenses/${encodeURIComponent(id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "pagado" }),
      });
      if (!res.ok) throw new Error("No se pudo actualizar el gasto.");
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error actualizando gasto.");
    }
  };

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#161D17]">Gastos Operativos</h1>
          <p className="mt-1 text-sm text-[#546356]">
            Control de egresos operativos de la soda.
          </p>
        </div>
        {canCreate && (
          <button
            type="button"
            onClick={() => setShowForm((v) => !v)}
            className="rounded-lg bg-[#00450D] px-4 py-2 text-sm font-medium text-white hover:bg-[#005B12]"
          >
            {showForm ? "Cerrar formulario" : "Nuevo gasto"}
          </button>
        )}
      </div>

      {showForm && canCreate && (
        <form
          onSubmit={onSubmit}
          className="grid grid-cols-1 gap-4 rounded-xl border border-[#C0C9BB]/70 bg-white p-5 sm:grid-cols-2 lg:grid-cols-3"
        >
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
            <span className="font-medium text-[#3B493D]">Categoría *</span>
            <input
              type="text"
              required
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              placeholder="Limpieza, Mantenimiento, Otros"
              className="rounded-md border border-[#C0C9BB] px-3 py-2 text-sm"
            />
          </label>
          <label className="flex flex-col gap-1 text-sm">
            <span className="font-medium text-[#3B493D]">Descripción *</span>
            <input
              type="text"
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Ej: Reparación plancha"
              className="rounded-md border border-[#C0C9BB] px-3 py-2 text-sm"
            />
          </label>
          <label className="flex flex-col gap-1 text-sm">
            <span className="font-medium text-[#3B493D]">Monto (CRC) *</span>
            <input
              type="number"
              step="0.01"
              min="0.01"
              required
              value={amountCRC}
              onChange={(e) => setAmountCRC(e.target.value)}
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
              onChange={(e) => setStatus(e.target.value as ExpenseStatus)}
              className="rounded-md border border-[#C0C9BB] px-3 py-2 text-sm"
            >
              <option value="pagado">Pagado</option>
              <option value="pendiente">Pendiente</option>
            </select>
          </label>
          <label className="flex flex-col gap-1 text-sm sm:col-span-2 lg:col-span-3">
            <span className="font-medium text-[#3B493D]">Nota (opcional)</span>
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              className="rounded-md border border-[#C0C9BB] px-3 py-2 text-sm"
            />
          </label>
          <div className="sm:col-span-2 lg:col-span-3">
            <button
              type="submit"
              disabled={submitting}
              className="rounded-lg bg-[#00450D] px-5 py-2 text-sm font-medium text-white hover:bg-[#005B12] disabled:opacity-60"
            >
              {submitting ? "Guardando…" : "Guardar gasto"}
            </button>
          </div>
        </form>
      )}

      {error && (
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
          {error}
        </div>
      )}

      {loading ? (
        <div className="rounded-xl border border-[#C0C9BB]/70 bg-white p-8 text-center text-sm text-[#546356]">
          Cargando gastos…
        </div>
      ) : expenses.length === 0 ? (
        <div className="rounded-xl border border-[#C0C9BB]/70 bg-white p-8 text-center text-sm text-[#546356]">
          No hay gastos registrados aún.
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-[#C0C9BB]/70 bg-white">
          <table className="min-w-full divide-y divide-[#C0C9BB]/50 text-sm">
            <thead className="bg-[#F2F5EC] text-left text-xs font-semibold uppercase text-[#3B493D]">
              <tr>
                <th className="px-4 py-3">Fecha</th>
                <th className="px-4 py-3">Categoría</th>
                <th className="px-4 py-3">Descripción</th>
                <th className="px-4 py-3">Método</th>
                <th className="px-4 py-3">Estado</th>
                <th className="px-4 py-3 text-right">Monto</th>
                {canUpdate && <th className="px-4 py-3 text-right">Acción</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#C0C9BB]/40">
              {expenses.map((g) => (
                <tr key={g.id}>
                  <td className="font-mono-num px-4 py-3">{g.date}</td>
                  <td className="px-4 py-3 text-[#546356]">{g.category}</td>
                  <td className="px-4 py-3 font-medium text-[#161D17]">{g.description}</td>
                  <td className="px-4 py-3">{paymentMethodLabel(g.paymentMethod)}</td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${
                        g.status === "pagado"
                          ? "bg-emerald-50 text-emerald-700"
                          : "bg-amber-50 text-amber-800"
                      }`}
                    >
                      {g.status}
                    </span>
                  </td>
                  <td className="font-mono-num px-4 py-3 text-right font-semibold">
                    {formatCRC(g.amountCRC)}
                  </td>
                  {canUpdate && (
                    <td className="px-4 py-3 text-right">
                      {g.status === "pendiente" && (
                        <button
                          type="button"
                          onClick={() => markPaid(g.id)}
                          className="rounded border border-[#00450D] px-2.5 py-1 text-xs font-medium text-[#00450D] hover:bg-[#ECF3E4]"
                        >
                          Marcar pagado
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

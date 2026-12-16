"use client";

import { useCallback, useEffect, useState } from "react";
import type { ServiceStatus, UtilityService } from "@/features/services/types/services.types";
import { formatCRC } from "@/features/sales/utils/format";
import { hasPermission } from "@/lib/auth/permissions";
import type { UserRole } from "@/lib/auth/types";

function todayISO() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export default function ServiciosPage() {
  const [services, setServices] = useState<UtilityService[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [role, setRole] = useState<UserRole | null>(null);

  const [showForm, setShowForm] = useState(false);
  const [name, setName] = useState("");
  const [provider, setProvider] = useState("");
  const [cutoffDate, setCutoffDate] = useState(todayISO());
  const [paymentDate, setPaymentDate] = useState("");
  const [amountCRC, setAmountCRC] = useState("");
  const [status, setStatus] = useState<ServiceStatus>("pendiente");
  const [note, setNote] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [meRes, listRes] = await Promise.all([
        fetch("/api/auth/me", { cache: "no-store" }),
        fetch("/api/services", { cache: "no-store" }),
      ]);
      if (meRes.ok) {
        const me = await meRes.json();
        setRole(me.data?.user?.role ?? null);
      }
      const json = await listRes.json();
      if (!listRes.ok) throw new Error(json.error || "No se pudieron cargar los servicios.");
      setServices(json.data ?? []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error cargando servicios.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const canCreate = role ? hasPermission(role, "services:create") : false;
  const canUpdate = role ? hasPermission(role, "services:update") : false;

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
      const res = await fetch("/api/services", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          provider: provider.trim(),
          cutoffDate,
          paymentDate: paymentDate || null,
          amountCRC: Math.round(amount * 100) / 100,
          status,
          note: note.trim() || undefined,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "No se pudo guardar el servicio.");
      setName("");
      setProvider("");
      setPaymentDate("");
      setAmountCRC("");
      setNote("");
      setShowForm(false);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error guardando servicio.");
    } finally {
      setSubmitting(false);
    }
  };

  const markPaid = async (id: string) => {
    try {
      const res = await fetch(`/api/services/${encodeURIComponent(id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "pagado", paymentDate: todayISO() }),
      });
      if (!res.ok) throw new Error("No se pudo actualizar el servicio.");
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error actualizando servicio.");
    }
  };

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#161D17]">Servicios</h1>
          <p className="mt-1 text-sm text-[#546356]">
            Control de recibos y servicios con fecha de corte y fecha de pago.
          </p>
        </div>
        {canCreate && (
          <button
            type="button"
            onClick={() => setShowForm((v) => !v)}
            className="rounded-lg bg-[#00450D] px-4 py-2 text-sm font-medium text-white hover:bg-[#005B12]"
          >
            {showForm ? "Cerrar formulario" : "Nuevo servicio"}
          </button>
        )}
      </div>

      {showForm && canCreate && (
        <form
          onSubmit={onSubmit}
          className="grid grid-cols-1 gap-4 rounded-xl border border-[#C0C9BB]/70 bg-white p-5 sm:grid-cols-2 lg:grid-cols-3"
        >
          <label className="flex flex-col gap-1 text-sm">
            <span className="font-medium text-[#3B493D]">Servicio *</span>
            <input
              type="text"
              required
              placeholder="Ej: Electricidad, Agua, Gas"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="rounded-md border border-[#C0C9BB] px-3 py-2 text-sm"
            />
          </label>
          <label className="flex flex-col gap-1 text-sm">
            <span className="font-medium text-[#3B493D]">Proveedor *</span>
            <input
              type="text"
              required
              placeholder="Ej: ICE, AyA, Gas Zeta"
              value={provider}
              onChange={(e) => setProvider(e.target.value)}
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
            <span className="font-medium text-[#3B493D]">Fecha de corte *</span>
            <input
              type="date"
              required
              value={cutoffDate}
              onChange={(e) => setCutoffDate(e.target.value)}
              className="rounded-md border border-[#C0C9BB] px-3 py-2 text-sm"
            />
          </label>
          <label className="flex flex-col gap-1 text-sm">
            <span className="font-medium text-[#3B493D]">Fecha de pago (opc.)</span>
            <input
              type="date"
              value={paymentDate}
              onChange={(e) => setPaymentDate(e.target.value)}
              className="rounded-md border border-[#C0C9BB] px-3 py-2 text-sm"
            />
          </label>
          <label className="flex flex-col gap-1 text-sm">
            <span className="font-medium text-[#3B493D]">Estado *</span>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as ServiceStatus)}
              className="rounded-md border border-[#C0C9BB] px-3 py-2 text-sm"
            >
              <option value="pendiente">Pendiente</option>
              <option value="pagado">Pagado</option>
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
              {submitting ? "Guardando…" : "Guardar servicio"}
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
          Cargando servicios…
        </div>
      ) : services.length === 0 ? (
        <div className="rounded-xl border border-[#C0C9BB]/70 bg-white p-8 text-center text-sm text-[#546356]">
          No hay servicios registrados aún.
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-[#C0C9BB]/70 bg-white">
          <table className="min-w-full divide-y divide-[#C0C9BB]/50 text-sm">
            <thead className="bg-[#F2F5EC] text-left text-xs font-semibold uppercase text-[#3B493D]">
              <tr>
                <th className="px-4 py-3">Servicio</th>
                <th className="px-4 py-3">Proveedor</th>
                <th className="px-4 py-3">Fecha corte</th>
                <th className="px-4 py-3">Fecha pago</th>
                <th className="px-4 py-3">Estado</th>
                <th className="px-4 py-3 text-right">Monto</th>
                {canUpdate && <th className="px-4 py-3 text-right">Acción</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#C0C9BB]/40">
              {services.map((s) => (
                <tr key={s.id}>
                  <td className="px-4 py-3 font-medium text-[#161D17]">{s.name}</td>
                  <td className="px-4 py-3 text-[#546356]">{s.provider}</td>
                  <td className="font-mono-num px-4 py-3">{s.cutoffDate}</td>
                  <td className="font-mono-num px-4 py-3">{s.paymentDate ?? "-"}</td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${
                        s.status === "pagado"
                          ? "bg-emerald-50 text-emerald-700"
                          : "bg-amber-50 text-amber-800"
                      }`}
                    >
                      {s.status}
                    </span>
                  </td>
                  <td className="font-mono-num px-4 py-3 text-right font-semibold">
                    {formatCRC(s.amountCRC)}
                  </td>
                  {canUpdate && (
                    <td className="px-4 py-3 text-right">
                      {s.status === "pendiente" && (
                        <button
                          type="button"
                          onClick={() => markPaid(s.id)}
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

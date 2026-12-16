"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { CreateSaleInput, PaymentMethod } from "@/features/sales/types/sales.types";
import { apiRequest, friendlyErrorMessage } from "@/features/sales/utils/api";

type FormState = {
  fecha: string;
  hora: string;
  totalCRC: string;
  metodoPago: PaymentMethod | "";
  nota: string;
};

function todayYYYYMMDD(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

const initialState: FormState = {
  fecha: todayYYYYMMDD(),
  hora: "",
  totalCRC: "",
  metodoPago: "",
  nota: "",
};

function isValidDateYYYYMMDD(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [y, m, d] = value.split("-").map(Number);
  const date = new Date(y, m - 1, d);
  return date.getFullYear() === y && date.getMonth() === m - 1 && date.getDate() === d;
}

function isValidTimeHHMM(value: string): boolean {
  if (!/^\d{2}:\d{2}$/.test(value)) return false;
  const [hh, mm] = value.split(":").map(Number);
  return hh >= 0 && hh <= 23 && mm >= 0 && mm <= 59;
}

function validate(values: FormState): string | null {
  if (!values.fecha) return "La fecha es obligatoria.";
  if (!isValidDateYYYYMMDD(values.fecha)) return "La fecha debe ser válida y tener formato YYYY-MM-DD.";
  if (values.hora && !isValidTimeHHMM(values.hora)) return "La hora debe ser válida (HH:mm, 00-23:00-59).";
  if (!values.totalCRC.trim()) return "El total es obligatorio.";
  const normalizedTotal = values.totalCRC.trim().replace(",", ".");
  if (!/^\d+(\.\d{1,2})?$/.test(normalizedTotal)) {
    return "El total debe ser un monto válido en colones (hasta 2 decimales).";
  }
  const total = Number(normalizedTotal);
  if (!Number.isFinite(total) || total <= 0) return "El total debe ser mayor a 0.";
  if (!values.metodoPago) return "Selecciona un método de pago.";
  return null;
}

export function SaleForm() {
  const router = useRouter();
  const [values, setValues] = useState<FormState>(initialState);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const onChange = <K extends keyof FormState>(key: K, value: FormState[K]) => {
    setValues((prev) => ({ ...prev, [key]: value }));
  };

  const onSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);

    const validationError = validate(values);
    if (validationError) {
      setError(validationError);
      return;
    }

    const payload: CreateSaleInput = {
      fecha: values.fecha,
      totalCRC: Math.round(Number(values.totalCRC.trim().replace(",", ".")) * 100) / 100,
      metodoPago: values.metodoPago as PaymentMethod,
    };
    if (values.hora) payload.hora = values.hora;
    if (values.nota.trim()) payload.nota = values.nota.trim();

    setSubmitting(true);
    try {
      await apiRequest<unknown>("/api/sales", {
        method: "POST",
        body: JSON.stringify(payload),
      });
      router.push("/admin/ventas");
    } catch (err) {
      setError(friendlyErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={onSubmit} className="rounded-lg border border-slate-200 bg-white p-6">
      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        <label className="flex flex-col gap-1 text-sm">
          <span className="font-medium text-slate-700">
            Fecha <span className="text-rose-600">*</span>
          </span>
          <input
            type="date"
            required
            value={values.fecha}
            onChange={(e) => onChange("fecha", e.target.value)}
            className="rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-900 shadow-sm focus:border-slate-500 focus:outline-none focus:ring-1 focus:ring-slate-500"
          />
        </label>

        <label className="flex flex-col gap-1 text-sm">
          <span className="font-medium text-slate-700">Hora (opcional)</span>
          <input
            type="time"
            value={values.hora}
            onChange={(e) => onChange("hora", e.target.value)}
            className="rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-900 shadow-sm focus:border-slate-500 focus:outline-none focus:ring-1 focus:ring-slate-500"
          />
        </label>

        <label className="flex flex-col gap-1 text-sm">
          <span className="font-medium text-slate-700">
            Total (CRC) <span className="text-rose-600">*</span>
          </span>
          <input
            type="number"
            inputMode="decimal"
            min="0.01"
            step="0.01"
            required
            placeholder="Ej: 3500"
            value={values.totalCRC}
            onChange={(e) => onChange("totalCRC", e.target.value)}
            className="rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-900 shadow-sm placeholder:text-slate-400 focus:border-slate-500 focus:outline-none focus:ring-1 focus:ring-slate-500"
          />
          <span className="text-xs text-slate-500">Monto en colones (CRC), acepta decimales.</span>
        </label>

        <label className="flex flex-col gap-1 text-sm">
          <span className="font-medium text-slate-700">
            Método de pago <span className="text-rose-600">*</span>
          </span>
          <select
            required
            value={values.metodoPago}
            onChange={(e) => onChange("metodoPago", e.target.value as PaymentMethod | "")}
            className="rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-900 shadow-sm focus:border-slate-500 focus:outline-none focus:ring-1 focus:ring-slate-500"
          >
            <option value="">Selecciona…</option>
            <option value="efectivo">Efectivo</option>
            <option value="sinpe">SINPE</option>
            <option value="tarjeta">Tarjeta</option>
            <option value="otro">Otro</option>
          </select>
        </label>

        <label className="flex flex-col gap-1 text-sm md:col-span-2">
          <span className="font-medium text-slate-700">Nota (opcional)</span>
          <textarea
            rows={3}
            value={values.nota}
            onChange={(e) => onChange("nota", e.target.value)}
            placeholder="Observaciones de la venta"
            className="rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-900 shadow-sm placeholder:text-slate-400 focus:border-slate-500 focus:outline-none focus:ring-1 focus:ring-slate-500"
          />
        </label>
      </div>

      {error && (
        <div
          className="mt-4 rounded-md border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
          role="alert"
        >
          {error}
        </div>
      )}

      <div className="mt-6 flex flex-wrap items-center gap-3">
        <button
          type="submit"
          disabled={submitting}
          className="inline-flex items-center rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {submitting ? "Guardando…" : "Guardar venta"}
        </button>
        <button
          type="button"
          onClick={() => router.push("/admin/ventas")}
          disabled={submitting}
          className="inline-flex items-center rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
        >
          Cancelar
        </button>
      </div>
    </form>
  );
}

"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import type { CreateSaleInput, PaymentMethod, SaleItem } from "@/features/sales/types/sales.types";
import { apiRequest, friendlyErrorMessage } from "@/features/sales/utils/api";

type FormState = {
  fecha: string;
  hora: string;
  totalCRC: string;
  metodoPago: PaymentMethod | "";
  nota: string;
  clienteSimbolico: string;
};

type ItemRow = {
  id: string;
  productName: string;
  quantity: string;
  unitPriceCRC: string;
  lineTotalCRC: string;
};

type MenuProductOption = {
  id: string;
  name: string;
  category: "Desayunos y Comidas" | "Bebidas Calientes" | "Bebidas Frías";
  priceCRC: number | null;
  active: boolean;
  sortOrder: number;
};

function todayYYYYMMDD(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function createEmptyItem(): ItemRow {
  const id =
    typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
      ? crypto.randomUUID()
      : `item-${Date.now()}-${Math.random().toString(16).slice(2)}`;
  return { id, productName: "", quantity: "", unitPriceCRC: "", lineTotalCRC: "" };
}

const initialState: FormState = {
  fecha: todayYYYYMMDD(),
  hora: "",
  totalCRC: "",
  metodoPago: "",
  nota: "",
  clienteSimbolico: "",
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

function parsePositiveDecimal(raw: string): number | null {
  const normalized = raw.trim().replace(",", ".");
  if (!normalized) return null;
  if (!/^\d+(\.\d{1,2})?$/.test(normalized)) return NaN;
  const n = Number(normalized);
  return Number.isFinite(n) ? n : NaN;
}

function validate(values: FormState, items: ItemRow[]): string | null {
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
  if (values.clienteSimbolico.trim().length > 80) return "El cliente simbólico no debe exceder 80 caracteres.";

  const filledItems = items.filter((it) => it.productName.trim() || it.quantity.trim() || it.unitPriceCRC.trim() || it.lineTotalCRC.trim());
  for (let i = 0; i < filledItems.length; i += 1) {
    const item = filledItems[i];
    const label = "Producto " + (i + 1);
    if (!item.productName.trim()) return label + ": el nombre es obligatorio.";
    if (item.productName.trim().length > 120) return label + ": el nombre no debe exceder 120 caracteres.";
    if (item.quantity.trim()) {
      const q = parsePositiveDecimal(item.quantity);
      if (q === null || !Number.isFinite(q) || q <= 0) return label + ": la cantidad debe ser mayor a 0.";
    }
    if (item.unitPriceCRC.trim()) {
      const u = parsePositiveDecimal(item.unitPriceCRC);
      if (u === null || !Number.isFinite(u) || u < 0) return label + ": el precio unitario debe ser mayor o igual a 0.";
    }
    if (item.lineTotalCRC.trim()) {
      const l = parsePositiveDecimal(item.lineTotalCRC);
      if (l === null || !Number.isFinite(l) || l < 0) return label + ": el total de línea debe ser mayor o igual a 0.";
    }
  }
  return null;
}
const PRODUCT_OPTIONS_DATALIST_ID = "sale-product-options";

function normalizeProductName(value: string): string {
  return value.trim().toLocaleLowerCase();
}

function toDecimalInput(value: number): string {
  if (!Number.isFinite(value)) return "";
  return Number.isInteger(value) ? String(value) : String(Number(value.toFixed(2)));
}

function computeLineTotal(quantityRaw: string, unitPriceRaw: string): string {
  const quantity = parsePositiveDecimal(quantityRaw);
  const unitPrice = parsePositiveDecimal(unitPriceRaw);
  if (quantity === null || unitPrice === null) return "";
  if (!Number.isFinite(quantity) || !Number.isFinite(unitPrice)) return "";
  if (quantity <= 0 || unitPrice < 0) return "";
  return toDecimalInput(quantity * unitPrice);
}

export function SaleForm() {
  const router = useRouter();
  const [values, setValues] = useState<FormState>(initialState);
  const [items, setItems] = useState<ItemRow[]>([]);
  const [menuProducts, setMenuProducts] = useState<MenuProductOption[]>([]);
  const [customerSuggestions, setCustomerSuggestions] = useState<string[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const latestCustomerQueryRef = useRef("");

  const onChange = <K extends keyof FormState>(key: K, value: FormState[K]) => {
    setValues((prev) => ({ ...prev, [key]: value }));
  };

  const onFechaChange = (e: React.ChangeEvent<HTMLInputElement>) => onChange("fecha", e.target.value);
  const onHoraChange = (e: React.ChangeEvent<HTMLInputElement>) => onChange("hora", e.target.value);
  const onTotalChange = (e: React.ChangeEvent<HTMLInputElement>) => onChange("totalCRC", e.target.value);
  const onMetodoPagoChange = (e: React.ChangeEvent<HTMLSelectElement>) =>
    onChange("metodoPago", e.target.value as PaymentMethod | "");
  const onNotaChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => onChange("nota", e.target.value);
  const onClienteChange = (e: React.ChangeEvent<HTMLInputElement>) =>
    onChange("clienteSimbolico", e.target.value);

  useEffect(() => {
    const q = values.clienteSimbolico.trim();
    latestCustomerQueryRef.current = q;
    if (!q) {
      setCustomerSuggestions([]);
      return;
    }

    const controller = new AbortController();
    const timeoutId = window.setTimeout(async () => {
      try {
        const res = await apiRequest<string[]>(
          `/api/sales/customer-suggestions?q=${encodeURIComponent(q)}&limit=8`,
          { signal: controller.signal },
        );
        if (!controller.signal.aborted && latestCustomerQueryRef.current === q) {
          setCustomerSuggestions(Array.isArray(res) ? res : []);
        }
      } catch (err) {
        if (controller.signal.aborted) return;
        // Sugerencias son best-effort: no bloquean el formulario.
        setCustomerSuggestions([]);
      }
    }, 250);

    return () => {
      window.clearTimeout(timeoutId);
      controller.abort();
    };
  }, [values.clienteSimbolico]);

  useEffect(() => {
    const controller = new AbortController();

    const loadMenuProducts = async () => {
      try {
        const res = await apiRequest<MenuProductOption[]>("/api/menu?scope=admin", {
          signal: controller.signal,
        });
        if (controller.signal.aborted) return;
        setMenuProducts(Array.isArray(res) ? res : []);
      } catch {
        if (controller.signal.aborted) return;
        // Catálogo best-effort: el formulario sigue permitiendo captura manual.
        setMenuProducts([]);
      }
    };

    void loadMenuProducts();

    return () => {
      controller.abort();
    };
  }, []);

  const addItem = () => {
    setItems((prev) => [...prev, createEmptyItem()]);
  };

  const onRemoveItemClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    const id = e.currentTarget.dataset.itemId;
    if (!id) return;
    setItems((prev) => prev.filter((it) => it.id !== id));
  };

  const onItemInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { itemId, field } = e.currentTarget.dataset;
    if (!itemId || !field) return;
    const value = e.currentTarget.value;
    const key = field as keyof Omit<ItemRow, "id">;

    setItems((prev) =>
      prev.map((it) => {
        if (it.id !== itemId) return it;

        const next: ItemRow = { ...it, [key]: value };

        if (key === "productName") {
          const normalized = normalizeProductName(value);
          const matchedProduct = normalized
            ? menuProducts.find(
                (product) => product.active && normalizeProductName(product.name) === normalized,
              )
            : undefined;

          if (matchedProduct && typeof matchedProduct.priceCRC === "number" && Number.isFinite(matchedProduct.priceCRC)) {
            next.unitPriceCRC = toDecimalInput(matchedProduct.priceCRC);
            if (!next.quantity.trim()) {
              next.quantity = "1";
            }
          }

          const computedLineTotal = computeLineTotal(next.quantity, next.unitPriceCRC);
          if (computedLineTotal) {
            next.lineTotalCRC = computedLineTotal;
          }
          return next;
        }

        if (key === "quantity" || key === "unitPriceCRC") {
          const computedLineTotal = computeLineTotal(next.quantity, next.unitPriceCRC);
          if (computedLineTotal) {
            next.lineTotalCRC = computedLineTotal;
          }
          return next;
        }

        // lineTotalCRC manual: no forzar recálculo inverso.
        return next;
      }),
    );
  };

  const activeMenuProducts = menuProducts
    .filter((product) => product.active)
    .slice()
    .sort((a, b) => {
      if (a.sortOrder !== b.sortOrder) return a.sortOrder - b.sortOrder;
      return a.name.localeCompare(b.name, "es");
    });

  const onSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);

    const validationError = validate(values, items);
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
    if (values.clienteSimbolico.trim()) payload.clienteSimbolico = values.clienteSimbolico.trim();

    const payloadItems: SaleItem[] = items
      .filter((it) => it.productName.trim())
      .map((it) => {
        const item: SaleItem = { productName: it.productName.trim() };
        const quantity = parsePositiveDecimal(it.quantity);
        const unitPrice = parsePositiveDecimal(it.unitPriceCRC);
        const lineTotal = parsePositiveDecimal(it.lineTotalCRC);
        if (quantity !== null && Number.isFinite(quantity)) item.quantity = quantity;
        if (unitPrice !== null && Number.isFinite(unitPrice)) {
          item.unitPriceCRC = Math.round(unitPrice * 100) / 100;
        }
        if (lineTotal !== null && Number.isFinite(lineTotal)) {
          item.lineTotalCRC = Math.round(lineTotal * 100) / 100;
        }
        return item;
      });
    if (payloadItems.length > 0) payload.items = payloadItems;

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
            onChange={onFechaChange}
            className="rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-900 shadow-sm focus:border-slate-500 focus:outline-none focus:ring-1 focus:ring-slate-500"
          />
        </label>

        <label className="flex flex-col gap-1 text-sm">
          <span className="font-medium text-slate-700">Hora (opcional)</span>
          <input
            type="time"
            value={values.hora}
            onChange={onHoraChange}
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
            onChange={onTotalChange}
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
            onChange={onMetodoPagoChange}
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
          <span className="font-medium text-slate-700">Cliente simbólico (opcional)</span>
          <input
            type="text"
            list="sale-customer-suggestions"
            maxLength={80}
            value={values.clienteSimbolico}
            onChange={onClienteChange}
            placeholder="Ej: Cliente mesa 2 / Maria"
            autoComplete="off"
            className="rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-900 shadow-sm placeholder:text-slate-400 focus:border-slate-500 focus:outline-none focus:ring-1 focus:ring-slate-500"
          />
          <datalist id="sale-customer-suggestions">
            {customerSuggestions.map((name) => (
              <option key={name} value={name} />
            ))}
          </datalist>
          <span className="text-xs text-slate-500">Texto libre. Se muestran sugerencias de clientes usados antes.</span>
        </label>

        <div className="md:col-span-2 rounded-md border border-slate-200 bg-slate-50 p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-sm font-medium text-slate-700">Productos vendidos (opcional)</p>
              <p className="mt-1 text-xs text-slate-500">Detalle manual. El total de la venta se digita arriba y no se recalcula automáticamente.</p>
            </div>
            <button
              type="button"
              onClick={addItem}
              className="inline-flex items-center rounded-md border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
            >
              Agregar producto
            </button>
          </div>

          <datalist id={PRODUCT_OPTIONS_DATALIST_ID}>
            {activeMenuProducts.map((product) => (
              <option key={product.id} value={product.name} />
            ))}
          </datalist>

          {items.length === 0 ? (
            <p className="mt-3 text-sm text-slate-500">Sin detalle de productos. Puedes registrar la venta solo con el total.</p>
          ) : (
            <div className="mt-4 space-y-3">
              {items.map((item, index) => (
                <div key={item.id} className="grid grid-cols-1 gap-3 rounded-md border border-slate-200 bg-white p-3 md:grid-cols-12">
                  <label className="flex flex-col gap-1 text-sm md:col-span-4">
                    <span className="font-medium text-slate-700">Producto <span className="text-rose-600">*</span></span>
                    <input
                      type="text"
                      required
                      maxLength={120}
                      value={item.productName}
                      onChange={onItemInputChange}
                      data-item-id={item.id}
                      data-field="productName"
                      list={PRODUCT_OPTIONS_DATALIST_ID}
                      placeholder={`Producto ${index + 1}`}
                      className="rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-900 shadow-sm placeholder:text-slate-400 focus:border-slate-500 focus:outline-none focus:ring-1 focus:ring-slate-500"
                    />
                  </label>

                  <label className="flex flex-col gap-1 text-sm md:col-span-2">
                    <span className="font-medium text-slate-700">Cantidad</span>
                    <input
                      type="number"
                      inputMode="decimal"
                      min="0.01"
                      step="0.01"
                      value={item.quantity}
                      onChange={onItemInputChange}
                      data-item-id={item.id}
                      data-field="quantity"
                      placeholder="Ej: 1"
                      className="rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-900 shadow-sm placeholder:text-slate-400 focus:border-slate-500 focus:outline-none focus:ring-1 focus:ring-slate-500"
                    />
                  </label>

                  <label className="flex flex-col gap-1 text-sm md:col-span-2">
                    <span className="font-medium text-slate-700">Precio unit. (CRC)</span>
                    <input
                      type="number"
                      inputMode="decimal"
                      min="0"
                      step="0.01"
                      value={item.unitPriceCRC}
                      onChange={onItemInputChange}
                      data-item-id={item.id}
                      data-field="unitPriceCRC"
                      placeholder="Ej: 1500"
                      className="rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-900 shadow-sm placeholder:text-slate-400 focus:border-slate-500 focus:outline-none focus:ring-1 focus:ring-slate-500"
                    />
                  </label>

                  <label className="flex flex-col gap-1 text-sm md:col-span-2">
                    <span className="font-medium text-slate-700">Total línea (CRC)</span>
                    <input
                      type="number"
                      inputMode="decimal"
                      min="0"
                      step="0.01"
                      value={item.lineTotalCRC}
                      onChange={onItemInputChange}
                      data-item-id={item.id}
                      data-field="lineTotalCRC"
                      placeholder="Ej: 1500"
                      className="rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-900 shadow-sm placeholder:text-slate-400 focus:border-slate-500 focus:outline-none focus:ring-1 focus:ring-slate-500"
                    />
                  </label>

                  <div className="flex items-end md:col-span-2">
                    <button
                      type="button"
                      data-item-id={item.id}
                      onClick={onRemoveItemClick}
                      className="inline-flex w-full items-center justify-center rounded-md border border-rose-200 bg-white px-3 py-2 text-sm font-medium text-rose-700 hover:bg-rose-50"
                      aria-label={`Quitar producto ${index + 1}`}
                    >
                      Quitar
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <label className="flex flex-col gap-1 text-sm md:col-span-2">
          <span className="font-medium text-slate-700">Nota (opcional)</span>
          <textarea
            rows={3}
            value={values.nota}
            onChange={onNotaChange}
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

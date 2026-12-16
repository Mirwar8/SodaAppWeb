"use client";

import { useCallback, useEffect, useState } from "react";
import type { MenuCategory, MenuProduct } from "@/features/menu/types/menu.types";
import { formatCRC } from "@/features/sales/utils/format";

const CATEGORIES: MenuCategory[] = [
  "Desayunos y Comidas",
  "Bebidas Calientes",
  "Bebidas Frías",
];

export default function AdminMenuPage() {
  const [items, setItems] = useState<MenuProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [priceDrafts, setPriceDrafts] = useState<Record<string, string>>({});

  // Nuevo producto
  const [newName, setNewName] = useState("");
  const [newCategory, setNewCategory] = useState<MenuCategory>("Desayunos y Comidas");
  const [newPrice, setNewPrice] = useState("");
  const [creating, setCreating] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/menu?scope=admin", { cache: "no-store" });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "No se pudo cargar el menú.");
      const list = (json.data ?? []) as MenuProduct[];
      setItems(list);
      const drafts: Record<string, string> = {};
      for (const p of list) {
        drafts[p.id] = p.priceCRC !== null ? String(p.priceCRC) : "";
      }
      setPriceDrafts(drafts);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error cargando menú.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const savePrice = async (item: MenuProduct) => {
    const raw = (priceDrafts[item.id] ?? "").trim().replace(",", ".");
    let priceCRC: number | null = null;
    if (raw !== "") {
      const parsed = Number(raw);
      if (!Number.isFinite(parsed) || parsed < 0) {
        setError("El precio debe ser un número mayor o igual a 0.");
        return;
      }
      priceCRC = Math.round(parsed * 100) / 100;
    }

    setSavingId(item.id);
    setError(null);
    try {
      const res = await fetch(`/api/menu/${encodeURIComponent(item.id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ priceCRC }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "No se pudo actualizar el precio.");
      setItems((prev) => prev.map((p) => (p.id === item.id ? json.data : p)));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error guardando precio.");
    } finally {
      setSavingId(null);
    }
  };

  const toggleActive = async (item: MenuProduct) => {
    setSavingId(item.id);
    setError(null);
    try {
      const res = await fetch(`/api/menu/${encodeURIComponent(item.id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ active: !item.active }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "No se pudo actualizar estado.");
      setItems((prev) => prev.map((p) => (p.id === item.id ? json.data : p)));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error actualizando producto.");
    } finally {
      setSavingId(null);
    }
  };

  const onCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    setCreating(true);
    setError(null);
    try {
      const rawPrice = newPrice.trim().replace(",", ".");
      const priceCRC = rawPrice ? Math.round(Number(rawPrice) * 100) / 100 : null;
      const res = await fetch("/api/menu", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: newName.trim(),
          category: newCategory,
          priceCRC,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "No se pudo crear el producto.");
      setNewName("");
      setNewPrice("");
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error creando producto.");
    } finally {
      setCreating(false);
    }
  };

  return (
    <section className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-[#161D17]">Menú Admin</h1>
        <p className="mt-1 text-sm text-[#546356]">
          Edita precios y disponibilidad del menú público sin tocar la base de datos.
        </p>
      </div>

      <form
        onSubmit={onCreate}
        className="grid grid-cols-1 gap-4 rounded-xl border border-[#C0C9BB]/70 bg-white p-4 md:grid-cols-4"
      >
        <input
          type="text"
          required
          placeholder="Nombre del producto"
          value={newName}
          onChange={(e) => setNewName(e.target.value)}
          className="rounded-md border border-[#C0C9BB] px-3 py-2 text-sm"
        />
        <select
          value={newCategory}
          onChange={(e) => setNewCategory(e.target.value as MenuCategory)}
          className="rounded-md border border-[#C0C9BB] px-3 py-2 text-sm"
        >
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
        <input
          type="number"
          step="0.01"
          min="0"
          placeholder="Precio CRC (opcional)"
          value={newPrice}
          onChange={(e) => setNewPrice(e.target.value)}
          className="rounded-md border border-[#C0C9BB] px-3 py-2 text-sm"
        />
        <button
          type="submit"
          disabled={creating}
          className="rounded-md bg-[#00450D] px-4 py-2 text-sm font-medium text-white hover:bg-[#005B12] disabled:opacity-60"
        >
          {creating ? "Agregando…" : "Agregar producto"}
        </button>
      </form>

      {error && (
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
          {error}
        </div>
      )}

      {loading ? (
        <div className="rounded-xl border border-[#C0C9BB]/70 bg-white p-8 text-center text-sm text-[#546356]">
          Cargando catálogo…
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-[#C0C9BB]/70 bg-white">
          <table className="min-w-full divide-y divide-[#C0C9BB]/50 text-sm">
            <thead className="bg-[#F2F5EC] text-left text-xs font-semibold uppercase text-[#3B493D]">
              <tr>
                <th className="px-4 py-3">Producto</th>
                <th className="px-4 py-3">Categoría</th>
                <th className="px-4 py-3">Precio actual</th>
                <th className="px-4 py-3">Nuevo precio (CRC)</th>
                <th className="px-4 py-3">Estado</th>
                <th className="px-4 py-3 text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#C0C9BB]/40">
              {items.map((item) => (
                <tr key={item.id}>
                  <td className="px-4 py-3 font-medium text-[#161D17]">{item.name}</td>
                  <td className="px-4 py-3 text-[#546356]">{item.category}</td>
                  <td className="font-mono-num px-4 py-3 text-[#00450D]">
                    {item.priceCRC !== null ? formatCRC(item.priceCRC) : "Por definir"}
                  </td>
                  <td className="px-4 py-3">
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      placeholder="Vacío = por definir"
                      value={priceDrafts[item.id] ?? ""}
                      onChange={(e) =>
                        setPriceDrafts((prev) => ({ ...prev, [item.id]: e.target.value }))
                      }
                      className="w-36 rounded border border-[#C0C9BB] px-2.5 py-1 text-sm font-mono-num"
                    />
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${
                        item.active
                          ? "bg-emerald-50 text-emerald-700"
                          : "bg-slate-100 text-slate-600"
                      }`}
                    >
                      {item.active ? "Visible" : "Oculto"}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right space-x-2">
                    <button
                      type="button"
                      disabled={savingId === item.id}
                      onClick={() => savePrice(item)}
                      className="rounded border border-[#00450D] px-3 py-1 text-xs font-medium text-[#00450D] hover:bg-[#ECF3E4] disabled:opacity-50"
                    >
                      Guardar precio
                    </button>
                    <button
                      type="button"
                      disabled={savingId === item.id}
                      onClick={() => toggleActive(item)}
                      className="rounded border border-[#C0C9BB] px-3 py-1 text-xs font-medium text-[#3B493D] hover:bg-[#F2F5EC] disabled:opacity-50"
                    >
                      {item.active ? "Ocultar" : "Mostrar"}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

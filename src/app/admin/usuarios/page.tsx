"use client";

import { useCallback, useEffect, useState } from "react";
import type { UserAccount } from "@/features/users/types/users.types";
import type { UserRole } from "@/lib/auth/types";

export default function UsuariosPage() {
  const [users, setUsers] = useState<UserAccount[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [username, setUsername] = useState("");
  const [name, setName] = useState("");
  const [role, setRole] = useState<UserRole>("vendedor");
  const [password, setPassword] = useState("");
  const [creating, setCreating] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/users", { cache: "no-store" });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "No se pudieron cargar los usuarios.");
      setUsers(json.data ?? []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error cargando usuarios.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const onCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setCreating(true);
    try {
      const res = await fetch("/api/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, name, role, password }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "No se pudo crear el usuario.");
      setUsername("");
      setName("");
      setPassword("");
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error creando usuario.");
    } finally {
      setCreating(false);
    }
  };

  const toggleActive = async (u: UserAccount) => {
    try {
      const res = await fetch(`/api/users/${encodeURIComponent(u.id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ active: !u.active }),
      });
      if (!res.ok) throw new Error("No se pudo actualizar estado.");
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error actualizando usuario.");
    }
  };

  const resetPassword = async (u: UserAccount) => {
    const newPass = window.prompt(`Nueva contraseña para ${u.username} (mín. 6 caracteres):`);
    if (!newPass) return;
    try {
      const res = await fetch(`/api/users/${encodeURIComponent(u.id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password: newPass }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "No se pudo cambiar la contraseña.");
      window.alert("Contraseña actualizada correctamente.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error cambiando contraseña.");
    }
  };

  return (
    <section className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-[#161D17]">Usuarios y Roles</h1>
        <p className="mt-1 text-sm text-[#546356]">
          Gestión de cuentas individuales en MongoDB Atlas (Admin, Vendedor, Economista).
        </p>
      </div>

      <form
        onSubmit={onCreate}
        className="grid grid-cols-1 gap-4 rounded-xl border border-[#C0C9BB]/70 bg-white p-4 sm:grid-cols-2 lg:grid-cols-5"
      >
        <input
          type="text"
          required
          placeholder="Usuario (ej: cajero1)"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          className="rounded-md border border-[#C0C9BB] px-3 py-2 text-sm"
        />
        <input
          type="text"
          required
          placeholder="Nombre visible"
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="rounded-md border border-[#C0C9BB] px-3 py-2 text-sm"
        />
        <select
          value={role}
          onChange={(e) => setRole(e.target.value as UserRole)}
          className="rounded-md border border-[#C0C9BB] px-3 py-2 text-sm"
        >
          <option value="admin">Admin</option>
          <option value="vendedor">Vendedor</option>
          <option value="economista">Economista</option>
        </select>
        <input
          type="password"
          required
          minLength={6}
          placeholder="Contraseña (mín. 6)"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="rounded-md border border-[#C0C9BB] px-3 py-2 text-sm"
        />
        <button
          type="submit"
          disabled={creating}
          className="rounded-md bg-[#00450D] px-4 py-2 text-sm font-medium text-white hover:bg-[#005B12] disabled:opacity-60"
        >
          {creating ? "Creando…" : "Crear usuario"}
        </button>
      </form>

      {error && (
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
          {error}
        </div>
      )}

      {loading ? (
        <div className="rounded-xl border border-[#C0C9BB]/70 bg-white p-8 text-center text-sm text-[#546356]">
          Cargando usuarios…
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-[#C0C9BB]/70 bg-white">
          <table className="min-w-full divide-y divide-[#C0C9BB]/50 text-sm">
            <thead className="bg-[#F2F5EC] text-left text-xs font-semibold uppercase text-[#3B493D]">
              <tr>
                <th className="px-4 py-3">Usuario</th>
                <th className="px-4 py-3">Nombre</th>
                <th className="px-4 py-3">Rol</th>
                <th className="px-4 py-3">Estado</th>
                <th className="px-4 py-3 text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#C0C9BB]/40">
              {users.map((u) => (
                <tr key={u.id}>
                  <td className="font-mono-num px-4 py-3 font-medium">{u.username}</td>
                  <td className="px-4 py-3">{u.name}</td>
                  <td className="px-4 py-3 capitalize">{u.role}</td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${
                        u.active
                          ? "bg-emerald-50 text-emerald-700"
                          : "bg-slate-100 text-slate-600"
                      }`}
                    >
                      {u.active ? "Activo" : "Inactivo"}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right space-x-2">
                    <button
                      type="button"
                      onClick={() => resetPassword(u)}
                      className="rounded border border-[#C0C9BB] px-2.5 py-1 text-xs font-medium text-[#3B493D] hover:bg-[#F2F5EC]"
                    >
                      Cambiar clave
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleActive(u)}
                      className="rounded border border-[#00450D] px-2.5 py-1 text-xs font-medium text-[#00450D] hover:bg-[#ECF3E4]"
                    >
                      {u.active ? "Desactivar" : "Activar"}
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

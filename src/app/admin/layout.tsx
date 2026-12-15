import type { ReactNode } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth/session";
import { LogoutButton } from "@/features/auth/components/LogoutButton";

export default async function AdminLayout({ children }: { children: ReactNode }) {
  const session = await getSession();
  if (!session) {
    redirect("/login");
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="border-b bg-white px-6 py-4">
        <div className="flex items-center justify-between gap-4">
          <div>
            <p className="text-sm font-medium text-slate-500">Soda App</p>
            <h2 className="text-lg font-semibold">Panel Admin</h2>
            <nav className="mt-2 flex gap-4 text-sm text-slate-600">
              <Link href="/admin/ventas" className="hover:text-slate-900">Ventas</Link>
              <Link href="/admin/reportes" className="hover:text-slate-900">Reportes</Link>
            </nav>
          </div>
          <div className="flex items-center gap-3 text-sm">
            <span className="text-slate-600">
              {session.user.name ?? session.user.id}{" "}
              <span className="text-slate-400">({session.user.role})</span>
            </span>
            <LogoutButton />
          </div>
        </div>
      </header>
      <main className="p-6">{children}</main>
    </div>
  );
}

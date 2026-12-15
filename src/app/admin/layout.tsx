import type { ReactNode } from "react";

export default function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen">
      <header className="border-b bg-white px-6 py-4">
        <p className="text-sm font-medium text-slate-500">Soda App</p>
        <h2 className="text-lg font-semibold">Panel Admin</h2>
      </header>
      <main className="p-6">{children}</main>
    </div>
  );
}

"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";
import { LogoutButton } from "@/features/auth/components/LogoutButton";
import { hasPermission, type Permission } from "@/lib/auth/permissions";
import type { SessionUser } from "@/lib/auth/types";

type NavItem = {
  href: string;
  label: string;
  permission?: Permission;
  exact?: boolean;
};

const NAV_ITEMS: NavItem[] = [
  { href: "/admin", label: "Dashboard", exact: true },
  { href: "/admin/ventas", label: "Ventas", permission: "sales:read" },
  { href: "/admin/compras", label: "Compras", permission: "purchases:read" },
  { href: "/admin/gastos", label: "Gastos", permission: "expenses:read" },
  { href: "/admin/servicios", label: "Servicios", permission: "services:read" },
  { href: "/admin/reportes", label: "Reportes", permission: "reports:read" },
  { href: "/admin/menu", label: "Menú Admin", permission: "menu:manage" },
  { href: "/admin/usuarios", label: "Usuarios", permission: "users:manage" },
];

export function AdminShell({
  user,
  children,
}: {
  user: SessionUser;
  children: ReactNode;
}) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  const visibleNav = NAV_ITEMS.filter(
    (item) => !item.permission || hasPermission(user.role, item.permission),
  );

  const isActive = (item: NavItem) => {
    if (item.exact) return pathname === item.href;
    return pathname === item.href || pathname.startsWith(`${item.href}/`);
  };

  const navContent = (
    <div className="flex h-full flex-col justify-between bg-[#FFFFFF] border-r border-[#C0C9BB]/60 p-4">
      <div>
        <div className="mb-6 px-2">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#00450D]">
            SodaOps · v1
          </p>
          <h2 className="font-display text-lg font-bold text-[#161D17]">
            Antojitos Tribilín
          </h2>
        </div>

        <nav className="space-y-1">
          {visibleNav.map((item) => {
            const active = isActive(item);
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className={`flex items-center rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                  active
                    ? "bg-[#00450D] text-white"
                    : "text-[#3B493D] hover:bg-[#F2F5EC] hover:text-[#161D17]"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="mt-6 border-t border-[#C0C9BB]/50 pt-4">
          <Link
            href="/menu"
            target="_blank"
            className="flex items-center justify-between rounded-lg border border-[#C0C9BB] bg-[#F7FBF1] px-3 py-2 text-xs font-medium text-[#00450D] hover:bg-[#ECF3E4]"
          >
            <span>Ver menú público</span>
            <span>↗</span>
          </Link>
        </div>
      </div>

      <div className="mt-6 border-t border-[#C0C9BB]/50 pt-4">
        <div className="mb-3 px-2">
          <p className="text-sm font-semibold text-[#161D17]">
            {user.name ?? user.id}
          </p>
          <p className="text-xs capitalize text-[#546356]">{user.role}</p>
        </div>
        <LogoutButton />
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F7FBF1] md:flex">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 md:block">{navContent}</aside>

      {/* Mobile Header & Drawer */}
      <div className="flex flex-1 flex-col min-w-0">
        <header className="flex items-center justify-between border-b border-[#C0C9BB]/60 bg-white px-4 py-3 md:hidden">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#00450D]">
              SodaOps
            </p>
            <h1 className="font-display text-base font-bold text-[#161D17]">
              Antojitos Tribilín
            </h1>
          </div>
          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            className="rounded-md border border-[#C0C9BB] bg-[#F7FBF1] px-3 py-1.5 text-sm font-medium text-[#161D17]"
          >
            {mobileOpen ? "Cerrar" : "Menú"}
          </button>
        </header>

        {mobileOpen && (
          <div className="border-b border-[#C0C9BB] bg-white md:hidden">
            {navContent}
          </div>
        )}

        <main className="mx-auto w-full max-w-[1440px] flex-1 p-4 sm:p-6">
          {children}
        </main>
      </div>
    </div>
  );
}

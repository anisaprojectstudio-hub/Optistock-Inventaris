"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  BarChart3, BookOpen, ChefHat, ClipboardCheck, LayoutDashboard, LogOut, Package, Receipt, ShoppingCart, Users,
} from "lucide-react";
import { NAV, ROLE_LABEL, type SessionUser } from "@/lib/session-core";

const ICONS = {
  dashboard: LayoutDashboard, inventory: Package, pos: ShoppingCart, opname: ClipboardCheck,
  transactions: Receipt, recipes: BookOpen, reports: BarChart3, users: Users, dapur: ChefHat,
} as const;

export function AppShell({ user, children }: { user: SessionUser; children: React.ReactNode }) {
  const path = usePathname();
  const router = useRouter();
  const links = NAV.filter((n) => (n.roles as readonly string[]).includes(user.role));
  const isActive = (href: string) => (href === "/dashboard" ? path === href : path.startsWith(href));

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  return (
    <div className="min-h-screen">
      {/* Desktop: sidebar kiri */}
      <aside className="fixed inset-y-0 left-0 hidden w-64 flex-col border-r border-gray-200 bg-white p-4 lg:flex">
        <div className="px-2 pb-4">
          <p className="text-xl font-bold text-brand">Optistock</p>
          <p className="text-xs text-gray-500">Smart Inventory & Expiry</p>
        </div>
        <ul className="flex-1 space-y-1">
          {links.map(({ href, label, icon }) => {
            const Icon = ICONS[icon];
            const on = isActive(href);
            return (
              <li key={href}>
                <Link
                  href={href}
                  className={`flex min-h-[44px] items-center gap-3 rounded-xl px-3 text-sm font-semibold ${
                    on ? "bg-brand text-white" : "text-gray-700 hover:bg-gray-100"
                  }`}
                >
                  <Icon size={18} /> {label}
                </Link>
              </li>
            );
          })}
        </ul>
        <div className="rounded-xl bg-gray-50 p-3">
          <p className="truncate text-sm font-semibold">{user.name}</p>
          <p className="mb-2 text-xs text-gray-500">{ROLE_LABEL[user.role]}</p>
          <button onClick={logout} className="btn-ghost w-full"><LogOut size={16} /> Keluar</button>
        </div>
      </aside>

      <div className="lg:pl-64">
        {/* Mobile: header ringkas */}
        <header className="sticky top-0 z-30 flex items-center justify-between border-b border-gray-200 bg-white px-4 py-1.5 lg:hidden">
          <div>
            <p className="font-bold text-brand">Optistock</p>
            <p className="text-[11px] text-gray-500">{user.name} · {ROLE_LABEL[user.role]}</p>
          </div>
          <button onClick={logout} aria-label="Keluar" className="icon-btn text-gray-600 hover:bg-gray-100"><LogOut size={20} /></button>
        </header>

        <main className="mx-auto w-full max-w-screen-xl px-4 pb-28 pt-6 lg:px-8 lg:pb-10">{children}</main>
      </div>

      {/* Mobile: bottom tab bar */}
      <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-gray-200 bg-white lg:hidden">
        <ul className="flex overflow-x-auto">
          {links.map(({ href, label, icon }) => {
            const Icon = ICONS[icon];
            const on = isActive(href);
            return (
              <li key={href} className="min-w-[76px] flex-1">
                <Link
                  href={href}
                  className={`flex min-h-[56px] flex-col items-center justify-center gap-0.5 text-[11px] font-semibold ${
                    on ? "text-brand" : "text-gray-500"
                  }`}
                >
                  <Icon size={22} strokeWidth={on ? 2.4 : 1.8} />
                  <span className="whitespace-nowrap">{label}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </div>
  );
}

"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { ThemeToggle } from "@/components/theme-toggle";
import { NotificationBell } from "@/components/notification-bell";
import { SignOutButton } from "@/components/auth/sign-out-button";

export type NavModule = { key: string; label: string; href: string; group: string };

export function AdminShell({
  modules,
  groups,
  user,
  brand,
  children,
}: {
  modules: NavModule[];
  groups: string[];
  user: { name?: string | null; role: string };
  brand: string;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  const byGroup = groups
    .map((g) => ({ group: g, items: modules.filter((m) => m.group === g) }))
    .filter((g) => g.items.length > 0);

  function isActive(href: string) {
    if (href === "/admin") return pathname === "/admin";
    return pathname.startsWith(href);
  }

  return (
    <div className="flex min-h-screen bg-page">
      {/* Sidebar */}
      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-40 w-64 transform overflow-y-auto border-r border-line bg-surface transition-transform lg:static lg:translate-x-0",
          open ? "translate-x-0" : "-translate-x-full"
        )}
      >
        <div className="flex items-center justify-between border-b border-line px-5 py-4">
          <Link href="/admin" className="flex items-center gap-2 font-bold text-brand-700">
            <span className="text-xl">🏏</span>
            <span className="truncate">{brand}</span>
          </Link>
          <button className="lg:hidden" onClick={() => setOpen(false)}>
            <X size={20} />
          </button>
        </div>

        <nav className="space-y-5 p-3">
          {byGroup.map(({ group, items }) => (
            <div key={group}>
              <p className="px-3 pb-1 text-[10px] font-bold uppercase tracking-wider text-muted">{group}</p>
              <div className="space-y-0.5">
                {items.map((m) => (
                  <Link
                    key={m.key}
                    href={m.href}
                    onClick={() => setOpen(false)}
                    className={cn(
                      "block rounded-lg px-3 py-2 text-sm transition",
                      isActive(m.href)
                        ? "bg-primary font-medium text-primary-fg"
                        : "text-muted hover:bg-surface-2 hover:text-[var(--text)]"
                    )}
                  >
                    {m.label}
                  </Link>
                ))}
              </div>
            </div>
          ))}
        </nav>
      </aside>

      {open && <div className="fixed inset-0 z-30 bg-black/40 lg:hidden" onClick={() => setOpen(false)} />}

      {/* Main */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex items-center justify-between border-b border-line bg-surface/80 px-4 py-3 backdrop-blur">
          <button className="lg:hidden" onClick={() => setOpen(true)}>
            <Menu size={22} />
          </button>
          <div className="hidden lg:block" />
          <div className="flex items-center gap-3">
            <NotificationBell />
            <ThemeToggle />
            <div className="text-right">
              <p className="text-sm font-medium leading-tight">{user.name}</p>
              <p className="text-xs text-muted">{user.role.replace(/_/g, " ")}</p>
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6">{children}</main>

        <footer className="border-t border-line px-6 py-3">
          <SignOutButton />
        </footer>
      </div>
    </div>
  );
}

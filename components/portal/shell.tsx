"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { ThemeToggle } from "@/components/theme-toggle";
import { NotificationBell } from "@/components/notification-bell";
import { SignOutButton } from "@/components/auth/sign-out-button";

export type PortalNav = { label: string; href: string };

export function PortalShell({
  nav,
  user,
  brand,
  accent,
  children,
}: {
  nav: PortalNav[];
  user: { name?: string | null; role: string };
  brand: string;
  accent: string;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  function isActive(href: string) {
    const base = nav[0]?.href;
    if (href === base) return pathname === href;
    return pathname.startsWith(href);
  }

  return (
    <div className="min-h-screen bg-page">
      <header className="sticky top-0 z-30 border-b border-line bg-surface/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
          <div className="flex items-center gap-2">
            <Link href={nav[0]?.href ?? "/"} className="flex items-center gap-2 font-bold text-brand-700">
              <span className="text-xl">🏏</span>
              <span className="hidden sm:inline">{brand}</span>
            </Link>
            <span className="ml-2 rounded-full px-2 py-0.5 text-xs font-semibold text-white" style={{ background: accent }}>
              {user.role.replace(/_/g, " ")}
            </span>
          </div>

          <nav className="hidden items-center gap-1 md:flex">
            {nav.map((n) => (
              <Link
                key={n.href}
                href={n.href}
                className={cn(
                  "rounded-lg px-3 py-1.5 text-sm transition",
                  isActive(n.href) ? "bg-primary text-primary-fg" : "text-muted hover:bg-surface-2"
                )}
              >
                {n.label}
              </Link>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            <NotificationBell />
            <ThemeToggle />
            <span className="hidden text-sm font-medium sm:inline">{user.name}</span>
            <div className="hidden sm:block">
              <SignOutButton collapsed />
            </div>
            <button className="md:hidden" onClick={() => setOpen(!open)}>
              {open ? <X size={22} /> : <Menu size={22} />}
            </button>
          </div>
        </div>

        {open && (
          <nav className="space-y-1 border-t border-line px-4 py-3 md:hidden">
            {nav.map((n) => (
              <Link
                key={n.href}
                href={n.href}
                onClick={() => setOpen(false)}
                className={cn(
                  "block rounded-lg px-3 py-2 text-sm",
                  isActive(n.href) ? "bg-primary text-primary-fg" : "hover:bg-surface-2"
                )}
              >
                {n.label}
              </Link>
            ))}
            <SignOutButton />
          </nav>
        )}
      </header>

      <main className="mx-auto max-w-6xl px-4 py-6">{children}</main>
    </div>
  );
}

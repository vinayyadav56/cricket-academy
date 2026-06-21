"use client";

import { LogOut } from "lucide-react";
import { signOutAction } from "@/lib/actions/auth";

export function SignOutButton({ collapsed }: { collapsed?: boolean }) {
  return (
    <form action={signOutAction}>
      <button
        type="submit"
        className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm text-muted transition hover:bg-surface-2 hover:text-red-600"
        title="Sign out"
      >
        <LogOut size={18} />
        {!collapsed && "Sign out"}
      </button>
    </form>
  );
}

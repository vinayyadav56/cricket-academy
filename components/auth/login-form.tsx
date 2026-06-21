"use client";

import { useActionState } from "react";
import Link from "next/link";
import { loginAction } from "@/app/(auth)/login/actions";
import { Button } from "@/components/ui";

const DEMO = [
  { role: "Super Admin", email: "superadmin@academy.test" },
  { role: "Coach", email: "coach@academy.test" },
  { role: "Parent", email: "parent@academy.test" },
  { role: "Player", email: "player@academy.test" },
  { role: "Employee", email: "employee@academy.test" },
];

export function LoginForm() {
  const [state, formAction, pending] = useActionState(loginAction, {} as { error?: string });

  return (
    <div className="w-full max-w-sm">
      <form action={formAction} className="space-y-4">
        <div>
          <label className="lbl" htmlFor="email">
            Email
          </label>
          <input id="email" name="email" type="email" autoComplete="email" required className="field" placeholder="you@academy.test" defaultValue="superadmin@academy.test" />
        </div>
        <div>
          <label className="lbl" htmlFor="password">
            Password
          </label>
          <input id="password" name="password" type="password" autoComplete="current-password" required className="field" placeholder="••••••••" defaultValue="Demo@1234" />
        </div>
        {state?.error && <p className="text-sm text-red-600">{state.error}</p>}
        <Button type="submit" className="w-full" disabled={pending}>
          {pending ? "Signing in…" : "Sign in"}
        </Button>
      </form>

      <p className="mt-4 text-center text-sm text-muted">
        New parent? <Link href="/register" className="font-medium text-primary">Create an account</Link>
      </p>

      <div className="mt-6 rounded-lg border border-line bg-surface-2 p-3 text-xs text-muted">
        <p className="mb-1 font-semibold">Demo accounts · password <code>Demo@1234</code></p>
        <ul className="space-y-0.5">
          {DEMO.map((d) => (
            <li key={d.email}>
              <span className="font-medium text-[var(--text)]">{d.role}:</span> {d.email}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

"use client";

import { setUserStatus } from "@/lib/actions/users";

export function UserStatusSelect({ userId, status }: { userId: string; status: string }) {
  return (
    <select value={status} onChange={(e) => setUserStatus(userId, e.target.value)} className="field w-auto py-1 text-xs">
      {["ACTIVE", "INVITED", "SUSPENDED"].map((s) => <option key={s} value={s}>{s}</option>)}
    </select>
  );
}

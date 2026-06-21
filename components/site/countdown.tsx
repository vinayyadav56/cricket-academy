"use client";

import { useEffect, useState } from "react";

export function Countdown({ to }: { to: string }) {
  const target = new Date(to).getTime();
  const [now, setNow] = useState<number | null>(null);

  useEffect(() => {
    setNow(Date.now());
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  if (now == null) return null;
  const diff = Math.max(0, target - now);
  const d = Math.floor(diff / 86400000);
  const h = Math.floor((diff % 86400000) / 3600000);
  const m = Math.floor((diff % 3600000) / 60000);
  const s = Math.floor((diff % 60000) / 1000);

  if (diff === 0) return <span className="text-sm font-medium text-emerald-600">Happening now</span>;

  return (
    <div className="flex gap-2 text-center">
      {[["Days", d], ["Hrs", h], ["Min", m], ["Sec", s]].map(([label, val]) => (
        <div key={label as string} className="rounded-lg bg-surface-2 px-2 py-1">
          <p className="text-lg font-bold tabular-nums">{String(val).padStart(2, "0")}</p>
          <p className="text-[10px] uppercase text-muted">{label}</p>
        </div>
      ))}
    </div>
  );
}

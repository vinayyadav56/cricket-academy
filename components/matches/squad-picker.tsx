"use client";

import { useState } from "react";
import { setMatchSquad } from "@/lib/actions/matches";
import { Button } from "@/components/ui";

type Player = { id: string; firstName: string; lastName: string };

export function SquadPicker({
  matchId,
  side,
  players,
  selected,
}: {
  matchId: string;
  side: "HOME" | "AWAY";
  players: Player[];
  selected: string[];
}) {
  const [picked, setPicked] = useState<Set<string>>(new Set(selected));
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);

  function toggle(id: string) {
    const next = new Set(picked);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setPicked(next);
    setSaved(false);
  }

  async function save() {
    setBusy(true);
    await setMatchSquad(matchId, side, [...picked]);
    setBusy(false);
    setSaved(true);
  }

  return (
    <div>
      <div className="grid max-h-64 grid-cols-2 gap-1 overflow-y-auto sm:grid-cols-3">
        {players.map((p) => (
          <label key={p.id} className="flex cursor-pointer items-center gap-2 rounded-lg px-2 py-1 text-sm hover:bg-surface-2">
            <input type="checkbox" checked={picked.has(p.id)} onChange={() => toggle(p.id)} />
            {p.firstName} {p.lastName}
          </label>
        ))}
        {players.length === 0 && <p className="text-sm text-muted">No players available. Add players to the team first.</p>}
      </div>
      <div className="mt-3 flex items-center gap-2">
        <Button onClick={save} size="sm" disabled={busy}>{busy ? "Saving…" : `Save XI (${picked.size})`}</Button>
        {saved && <span className="text-xs text-emerald-600">Saved ✓</span>}
      </div>
    </div>
  );
}

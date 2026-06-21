"use client";

import { useState } from "react";
import { X } from "lucide-react";
import { linkChild, unlinkChild } from "@/lib/actions/parents";
import { Avatar, Button } from "@/components/ui";

const RELATIONS = ["FATHER", "MOTHER", "GUARDIAN"];

type Link = { id: string; relation: string; player: { firstName: string; lastName: string; photoUrl: string | null; registrationNo: string } };
type Player = { id: string; firstName: string; lastName: string; registrationNo: string };

export function ChildLinker({
  parentId,
  links,
  available,
}: {
  parentId: string;
  links: Link[];
  available: Player[];
}) {
  const [pick, setPick] = useState("");
  const [relation, setRelation] = useState("FATHER");
  const [busy, setBusy] = useState(false);

  async function add() {
    if (!pick) return;
    setBusy(true);
    await linkChild(parentId, pick, relation);
    setPick("");
    setBusy(false);
  }

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-end gap-2">
        <div className="flex-1">
          <label className="lbl">Link a child</label>
          <select value={pick} onChange={(e) => setPick(e.target.value)} className="field">
            <option value="">Select a player…</option>
            {available.map((p) => (
              <option key={p.id} value={p.id}>{p.firstName} {p.lastName} ({p.registrationNo})</option>
            ))}
          </select>
        </div>
        <select value={relation} onChange={(e) => setRelation(e.target.value)} className="field w-auto">
          {RELATIONS.map((r) => <option key={r} value={r}>{r}</option>)}
        </select>
        <Button onClick={add} disabled={!pick || busy}>{busy ? "Linking…" : "Link"}</Button>
      </div>

      {links.length === 0 ? (
        <p className="text-sm text-muted">No children linked.</p>
      ) : (
        <ul className="divide-y divide-[var(--border)]">
          {links.map((l) => (
            <li key={l.id} className="flex items-center gap-3 py-2">
              <Avatar name={`${l.player.firstName} ${l.player.lastName}`} src={l.player.photoUrl} size={32} />
              <div className="flex-1">
                <p className="text-sm font-medium">{l.player.firstName} {l.player.lastName}</p>
                <p className="text-xs text-muted">{l.relation} · {l.player.registrationNo}</p>
              </div>
              <button onClick={() => unlinkChild(parentId, l.id)} className="rounded p-1 text-muted hover:text-red-600" title="Unlink">
                <X size={16} />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

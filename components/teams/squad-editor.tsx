"use client";

import { useState } from "react";
import { X } from "lucide-react";
import { addTeamMember, removeTeamMember, setMemberRole } from "@/lib/actions/teams";
import { Avatar, Button } from "@/components/ui";

const ROLES = ["PLAYER", "CAPTAIN", "VICE_CAPTAIN", "KEEPER"];

type Member = { id: string; roleInTeam: string; player: { id: string; firstName: string; lastName: string; photoUrl: string | null; category: string | null } };
type Available = { id: string; firstName: string; lastName: string; category: string | null };

export function SquadEditor({
  teamId,
  members,
  available,
}: {
  teamId: string;
  members: Member[];
  available: Available[];
}) {
  const [pick, setPick] = useState("");
  const [busy, setBusy] = useState(false);

  async function add() {
    if (!pick) return;
    setBusy(true);
    await addTeamMember(teamId, pick);
    setPick("");
    setBusy(false);
  }

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-end gap-2">
        <div className="flex-1">
          <label className="lbl">Add player to squad</label>
          <select value={pick} onChange={(e) => setPick(e.target.value)} className="field">
            <option value="">Select a player…</option>
            {available.map((p) => (
              <option key={p.id} value={p.id}>{p.firstName} {p.lastName} {p.category ? `(${p.category})` : ""}</option>
            ))}
          </select>
        </div>
        <Button onClick={add} disabled={!pick || busy}>{busy ? "Adding…" : "Add"}</Button>
      </div>

      {members.length === 0 ? (
        <p className="text-sm text-muted">No players in this squad yet.</p>
      ) : (
        <ul className="divide-y divide-[var(--border)]">
          {members.map((m) => (
            <li key={m.id} className="flex items-center gap-3 py-2">
              <Avatar name={`${m.player.firstName} ${m.player.lastName}`} src={m.player.photoUrl} size={32} />
              <span className="flex-1 text-sm font-medium">{m.player.firstName} {m.player.lastName}</span>
              <select
                value={m.roleInTeam}
                onChange={(e) => setMemberRole(teamId, m.id, e.target.value)}
                className="field w-auto py-1 text-xs"
              >
                {ROLES.map((r) => (
                  <option key={r} value={r}>{r.replace(/_/g, " ")}</option>
                ))}
              </select>
              <button onClick={() => removeTeamMember(teamId, m.id)} className="rounded p-1 text-muted hover:text-red-600" title="Remove">
                <X size={16} />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

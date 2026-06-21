"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { saveAttendance } from "@/lib/actions/attendance";
import { Button, Avatar } from "@/components/ui";
import { cn } from "@/lib/utils";

type Member = { playerId: string; name: string; photoUrl: string | null };
type Team = { id: string; name: string; members: Member[] };

const STATUSES = [
  { v: "PRESENT", label: "P", tone: "bg-emerald-600" },
  { v: "ABSENT", label: "A", tone: "bg-red-600" },
  { v: "LATE", label: "L", tone: "bg-amber-500" },
];

export function TakeAttendanceGrid({ teams, redirectTo = "/admin/attendance" }: { teams: Team[]; redirectTo?: string }) {
  const router = useRouter();
  const [teamId, setTeamId] = useState(teams[0]?.id ?? "");
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [statuses, setStatuses] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);

  const team = teams.find((t) => t.id === teamId);
  const members = team?.members ?? [];

  function setAll(v: string) {
    const next: Record<string, string> = {};
    members.forEach((m) => (next[m.playerId] = v));
    setStatuses(next);
  }

  async function submit() {
    if (!teamId) return;
    setBusy(true);
    const records = members.map((m) => ({ playerId: m.playerId, status: statuses[m.playerId] ?? "PRESENT" }));
    await saveAttendance({ teamId, date, records });
    setBusy(false);
    router.push(redirectTo);
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end gap-3">
        <div>
          <label className="lbl">Team</label>
          <select value={teamId} onChange={(e) => { setTeamId(e.target.value); setStatuses({}); }} className="field">
            {teams.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
          </select>
        </div>
        <div>
          <label className="lbl">Date</label>
          <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="field" />
        </div>
        <Button variant="outline" size="sm" onClick={() => setAll("PRESENT")}>Mark all present</Button>
      </div>

      {members.length === 0 ? (
        <p className="text-sm text-muted">No players in this team. Add players to the team first.</p>
      ) : (
        <div className="divide-y divide-[var(--border)] rounded-xl border border-line bg-surface">
          {members.map((m) => {
            const cur = statuses[m.playerId] ?? "PRESENT";
            return (
              <div key={m.playerId} className="flex items-center gap-3 p-3">
                <Avatar name={m.name} src={m.photoUrl} size={32} />
                <span className="flex-1 text-sm font-medium">{m.name}</span>
                <div className="flex gap-1">
                  {STATUSES.map((s) => (
                    <button
                      key={s.v}
                      onClick={() => setStatuses({ ...statuses, [m.playerId]: s.v })}
                      className={cn("h-8 w-8 rounded-lg text-xs font-bold text-white transition", cur === s.v ? s.tone : "bg-surface-2 text-muted")}
                    >
                      {s.label}
                    </button>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Button onClick={submit} disabled={busy || members.length === 0}>{busy ? "Saving…" : "Save Attendance"}</Button>
    </div>
  );
}

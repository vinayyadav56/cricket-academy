"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { recordBall, undoLastBall } from "@/lib/actions/scoring";
import { setInningsPlayers, endInnings } from "@/lib/actions/matches";
import { oversFromBalls } from "@/lib/utils";
import { Button } from "@/components/ui";
import type { BallInput } from "@/lib/scoring/engine";

type Opt = { id: string; name: string };
const DISMISSALS = ["BOWLED", "CAUGHT", "LBW", "RUN_OUT", "STUMPED", "HIT_WICKET"];

export function ScoringConsole({
  matchId,
  score,
  battingOptions,
  bowlingOptions,
  current,
  recent,
}: {
  matchId: string;
  score: { totalRuns: number; wickets: number; legalBalls: number; target: number | null };
  battingOptions: Opt[];
  bowlingOptions: Opt[];
  current: { strikerId: string | null; nonStrikerId: string | null; bowlerId: string | null };
  recent: { commentary: string | null; overNo: number; ballNo: number }[];
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [wicketMode, setWicketMode] = useState(false);
  const [dismissal, setDismissal] = useState("BOWLED");
  const [fielderId, setFielderId] = useState("");

  // Bowler is required only when the bowling side has registered players
  // (external opponents have none — we still track academy batting).
  const ready = !!current.strikerId && (!!current.bowlerId || bowlingOptions.length === 0);

  function run(input: BallInput) {
    start(async () => {
      await recordBall(matchId, input);
      router.refresh();
    });
  }

  function setPlayer(field: "strikerId" | "nonStrikerId" | "bowlerId", value: string) {
    start(async () => {
      await setInningsPlayers(matchId, "", { [field]: value });
      router.refresh();
    });
  }

  function doWicket() {
    run({ runs: 0, isWicket: true, dismissalType: dismissal, outPlayerId: current.strikerId, fielderId: fielderId || null });
    setWicketMode(false);
    setFielderId("");
  }

  const RUN_BTNS = [0, 1, 2, 3, 4, 6];

  return (
    <div className="grid gap-6 lg:grid-cols-3">
      {/* Scoreboard + controls */}
      <div className="lg:col-span-2 space-y-4">
        <div className="rounded-xl bg-brand-700 p-6 text-white">
          <div className="flex items-end justify-between">
            <div>
              <p className="text-sm text-brand-100">Score</p>
              <p className="text-5xl font-bold">{score.totalRuns}/{score.wickets}</p>
              <p className="text-brand-100">{oversFromBalls(score.legalBalls)} overs</p>
            </div>
            {score.target && (
              <div className="text-right">
                <p className="text-sm text-brand-100">Target {score.target}</p>
                <p className="text-lg font-semibold">Need {Math.max(0, score.target - score.totalRuns)} runs</p>
              </div>
            )}
          </div>
        </div>

        {/* Player selectors */}
        <div className="grid gap-3 sm:grid-cols-3">
          <Selector label="Striker *" value={current.strikerId ?? ""} options={battingOptions} onChange={(v) => setPlayer("strikerId", v)} />
          <Selector label="Non-striker" value={current.nonStrikerId ?? ""} options={battingOptions} onChange={(v) => setPlayer("nonStrikerId", v)} />
          <Selector label="Bowler *" value={current.bowlerId ?? ""} options={bowlingOptions} onChange={(v) => setPlayer("bowlerId", v)} />
        </div>

        {!ready && <p className="text-sm text-amber-600">Select a striker and bowler to start recording balls.</p>}

        {/* Run buttons */}
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
          {RUN_BTNS.map((r) => (
            <button
              key={r}
              disabled={!ready || pending}
              onClick={() => run({ strikerId: current.strikerId, bowlerId: current.bowlerId, runs: r, isFour: r === 4, isSix: r === 6 })}
              className="rounded-xl border border-line bg-surface py-4 text-xl font-bold transition hover:bg-surface-2 disabled:opacity-40"
            >
              {r}
            </button>
          ))}
        </div>

        {/* Extras + wicket */}
        <div className="flex flex-wrap gap-2">
          <ExtraBtn label="Wide" disabled={!ready || pending} onClick={() => run({ runs: 0, extraType: "WIDE", extraRuns: 1, bowlerId: current.bowlerId, strikerId: current.strikerId })} />
          <ExtraBtn label="No Ball" disabled={!ready || pending} onClick={() => run({ runs: 0, extraType: "NOBALL", extraRuns: 1, bowlerId: current.bowlerId, strikerId: current.strikerId })} />
          <ExtraBtn label="Bye" disabled={!ready || pending} onClick={() => run({ runs: 0, extraType: "BYE", extraRuns: 1, bowlerId: current.bowlerId, strikerId: current.strikerId })} />
          <ExtraBtn label="Leg Bye" disabled={!ready || pending} onClick={() => run({ runs: 0, extraType: "LEGBYE", extraRuns: 1, bowlerId: current.bowlerId, strikerId: current.strikerId })} />
          <button disabled={!ready || pending} onClick={() => setWicketMode(!wicketMode)} className="rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-40">
            Wicket
          </button>
        </div>

        {wicketMode && (
          <div className="rounded-xl border border-red-200 bg-red-50 p-4 dark:bg-red-900/20">
            <div className="grid gap-3 sm:grid-cols-2">
              <Selector label="Dismissal" value={dismissal} options={DISMISSALS.map((d) => ({ id: d, name: d.replace(/_/g, " ") }))} onChange={setDismissal} plain />
              <Selector label="Fielder (if any)" value={fielderId} options={bowlingOptions} onChange={setFielderId} />
            </div>
            <div className="mt-3 flex gap-2">
              <Button variant="danger" size="sm" onClick={doWicket} disabled={pending}>Confirm Wicket</Button>
              <Button variant="ghost" size="sm" onClick={() => setWicketMode(false)}>Cancel</Button>
            </div>
          </div>
        )}

        <div className="flex gap-2 border-t border-line pt-4">
          <Button variant="outline" size="sm" onClick={() => start(async () => { await undoLastBall(matchId); router.refresh(); })} disabled={pending}>↶ Undo last ball</Button>
          <form action={async () => { await endInnings(matchId); router.refresh(); }}>
            <Button variant="outline" size="sm" type="submit">End Innings</Button>
          </form>
        </div>
      </div>

      {/* Commentary feed */}
      <div>
        <p className="mb-2 text-sm font-semibold">Commentary</p>
        <div className="space-y-2">
          {recent.length === 0 ? (
            <p className="text-sm text-muted">No balls recorded yet.</p>
          ) : (
            recent.map((b, i) => (
              <div key={i} className="rounded-lg border border-line bg-surface p-2 text-sm">
                <span className="mr-2 font-mono text-xs text-muted">{b.overNo}.{b.ballNo}</span>
                {b.commentary}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

function Selector({ label, value, options, onChange, plain }: { label: string; value: string; options: Opt[]; onChange: (v: string) => void; plain?: boolean }) {
  return (
    <div>
      <label className="lbl">{label}</label>
      <select value={value} onChange={(e) => onChange(e.target.value)} className="field">
        {!plain && <option value="">—</option>}
        {options.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
      </select>
    </div>
  );
}

function ExtraBtn({ label, onClick, disabled }: { label: string; onClick: () => void; disabled?: boolean }) {
  return (
    <button onClick={onClick} disabled={disabled} className="rounded-lg border border-line bg-surface px-3 py-2 text-sm font-medium hover:bg-surface-2 disabled:opacity-40">
      {label}
    </button>
  );
}

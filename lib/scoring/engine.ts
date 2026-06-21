// Pure scoring helpers — no DB. Used by the scoring console + actions.

export type BallInput = {
  strikerId?: string | null;
  bowlerId?: string | null;
  runs: number;
  extraType?: "WIDE" | "NOBALL" | "BYE" | "LEGBYE" | null;
  extraRuns?: number;
  isFour?: boolean;
  isSix?: boolean;
  isWicket?: boolean;
  dismissalType?: string | null;
  outPlayerId?: string | null;
  fielderId?: string | null;
};

export function isLegalDelivery(extraType?: string | null): boolean {
  return extraType !== "WIDE" && extraType !== "NOBALL";
}

/** Total runs added to the team by a delivery (off bat + extras). */
export function ballTeamRuns(input: BallInput): number {
  return input.runs + (input.extraRuns ?? 0);
}

/** Strike rotates on odd runs off the bat; also at the end of an over. */
export function shouldRotateStrike(input: BallInput, willCompleteOver: boolean): boolean {
  const oddRuns = input.runs % 2 === 1;
  return oddRuns !== willCompleteOver; // XOR: both → no net swap
}

export function formatOvers(legalBalls: number): string {
  return `${Math.floor(legalBalls / 6)}.${legalBalls % 6}`;
}

export function autoCommentary(input: BallInput, names: { striker?: string; bowler?: string; out?: string }): string {
  const bowler = names.bowler ?? "Bowler";
  const striker = names.striker ?? "Batsman";
  if (input.isWicket) {
    return `OUT! ${names.out ?? striker} departs (${(input.dismissalType ?? "").toLowerCase().replace(/_/g, " ")}) off ${bowler}.`;
  }
  if (input.extraType === "WIDE") return `Wide down the leg side by ${bowler}.`;
  if (input.extraType === "NOBALL") return `No ball! Free hit coming up.`;
  if (input.isSix) return `SIX! ${striker} smashes ${bowler} over the rope!`;
  if (input.isFour) return `FOUR! ${striker} finds the gap off ${bowler}.`;
  if (input.runs === 0) return `Dot ball. ${bowler} keeps it tight.`;
  return `${input.runs} run${input.runs > 1 ? "s" : ""} to ${striker}.`;
}

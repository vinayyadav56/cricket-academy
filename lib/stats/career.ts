import { prisma } from "@/lib/db";

/** Dismissals credited to the bowler. */
const BOWLER_WICKETS = new Set(["BOWLED", "CAUGHT", "LBW", "STUMPED", "HIT_WICKET"]);

/**
 * Rebuild PlayerMatchStats for a match from its BallEvents (source of truth),
 * then refresh career stats for every involved player. Idempotent.
 */
export async function recomputeMatchStats(matchId: string): Promise<void> {
  const match = await prisma.match.findUnique({
    where: { id: matchId },
    select: { academyId: true },
  });
  if (!match) return;
  const academyId = match.academyId;

  const balls = await prisma.ballEvent.findMany({ where: { matchId } });

  type Acc = {
    runs: number; ballsFaced: number; fours: number; sixes: number; isOut: boolean;
    ballsBowled: number; runsConceded: number; wickets: number; maidens: number;
    catches: number; runOuts: number; stumpings: number;
  };
  const blank = (): Acc => ({ runs: 0, ballsFaced: 0, fours: 0, sixes: 0, isOut: false, ballsBowled: 0, runsConceded: 0, wickets: 0, maidens: 0, catches: 0, runOuts: 0, stumpings: 0 });
  const stats = new Map<string, Acc>();
  const get = (id: string) => {
    let a = stats.get(id);
    if (!a) { a = blank(); stats.set(id, a); }
    return a;
  };

  // Per-over running concession to compute maidens.
  const overRuns = new Map<string, number>(); // key bowlerId:overNo

  for (const b of balls) {
    const bowlerCharged = b.extraType === "BYE" || b.extraType === "LEGBYE" ? 0 : b.runs + b.extraRuns;

    if (b.strikerId) {
      const s = get(b.strikerId);
      s.runs += b.runs;
      if (b.isLegal && b.extraType !== "WIDE") s.ballsFaced += 1;
      if (b.isFour) s.fours += 1;
      if (b.isSix) s.sixes += 1;
    }
    if (b.bowlerId) {
      const bw = get(b.bowlerId);
      if (b.isLegal) bw.ballsBowled += 1;
      bw.runsConceded += bowlerCharged;
      if (b.isWicket && b.dismissalType && BOWLER_WICKETS.has(b.dismissalType)) bw.wickets += 1;
      const k = `${b.bowlerId}:${b.overNo}`;
      overRuns.set(k, (overRuns.get(k) ?? 0) + bowlerCharged);
    }
    if (b.isWicket) {
      if (b.outPlayerId) get(b.outPlayerId).isOut = true;
      if (b.fielderId && b.dismissalType) {
        const f = get(b.fielderId);
        if (b.dismissalType === "CAUGHT") f.catches += 1;
        else if (b.dismissalType === "RUN_OUT") f.runOuts += 1;
        else if (b.dismissalType === "STUMPED") f.stumpings += 1;
      }
    }
  }

  // Maidens: completed overs (6 legal balls) with 0 runs charged.
  const legalPerOver = new Map<string, number>();
  for (const b of balls) {
    if (b.bowlerId && b.isLegal) {
      const k = `${b.bowlerId}:${b.overNo}`;
      legalPerOver.set(k, (legalPerOver.get(k) ?? 0) + 1);
    }
  }
  for (const [k, legal] of legalPerOver) {
    if (legal >= 6 && (overRuns.get(k) ?? 0) === 0) {
      const bowlerId = k.split(":")[0];
      get(bowlerId).maidens += 1;
    }
  }

  // Persist: wipe + recreate for this match.
  await prisma.playerMatchStats.deleteMany({ where: { matchId } });
  const rows = [...stats.entries()].map(([playerId, a]) => ({
    academyId, matchId, playerId,
    runs: a.runs, ballsFaced: a.ballsFaced, fours: a.fours, sixes: a.sixes, isOut: a.isOut,
    ballsBowled: a.ballsBowled, runsConceded: a.runsConceded, wickets: a.wickets, maidens: a.maidens,
    catches: a.catches, runOuts: a.runOuts, stumpings: a.stumpings,
  }));
  if (rows.length) await prisma.playerMatchStats.createMany({ data: rows });

  // Refresh career stats for involved players.
  for (const playerId of stats.keys()) {
    await recomputeCareerStats(playerId);
  }
}

/** Recompute a player's career aggregates from all their PlayerMatchStats. */
export async function recomputeCareerStats(playerId: string): Promise<void> {
  const all = await prisma.playerMatchStats.findMany({ where: { playerId } });

  const career = {
    matches: all.length,
    innings: all.filter((s) => s.ballsFaced > 0 || s.isOut).length,
    runs: 0, ballsFaced: 0, fours: 0, sixes: 0, fifties: 0, hundreds: 0, highScore: 0, notOuts: 0,
    ballsBowled: 0, runsConceded: 0, wickets: 0, bestBowlingWkts: 0, bestBowlingRuns: 0,
    catches: 0, runOuts: 0, stumpings: 0,
  };

  for (const s of all) {
    career.runs += s.runs;
    career.ballsFaced += s.ballsFaced;
    career.fours += s.fours;
    career.sixes += s.sixes;
    if (s.runs >= 100) career.hundreds += 1;
    else if (s.runs >= 50) career.fifties += 1;
    if (s.runs > career.highScore) career.highScore = s.runs;
    if ((s.ballsFaced > 0 || s.isOut) && !s.isOut) career.notOuts += 1;
    career.ballsBowled += s.ballsBowled;
    career.runsConceded += s.runsConceded;
    career.wickets += s.wickets;
    if (s.wickets > career.bestBowlingWkts || (s.wickets === career.bestBowlingWkts && s.runsConceded < career.bestBowlingRuns)) {
      if (s.wickets > 0) { career.bestBowlingWkts = s.wickets; career.bestBowlingRuns = s.runsConceded; }
    }
    career.catches += s.catches;
    career.runOuts += s.runOuts;
    career.stumpings += s.stumpings;
  }

  await prisma.playerCareerStats.upsert({
    where: { playerId },
    update: career,
    create: { playerId, ...career },
  });
}

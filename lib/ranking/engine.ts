import { prisma } from "@/lib/db";
import { economy, strikeRate } from "@/lib/utils";

function monthRange(periodKey: string): { start: Date; end: Date } {
  const [y, m] = periodKey.split("-").map(Number);
  return { start: new Date(y, m - 1, 1), end: new Date(y, m, 1) };
}

type Agg = {
  runs: number; ballsFaced: number; wickets: number; ballsBowled: number; runsConceded: number;
  catches: number; runOuts: number; stumpings: number; matches: number;
};

/**
 * Recompute monthly rankings for an academy. Aggregates PlayerMatchStats from
 * matches completed in the month, blends in fitness + attendance %, applies the
 * active formula's weights, and writes ranked RankingScore rows per category.
 * Idempotent: wipes + rebuilds the period's rows.
 */
export async function recomputeRankings(academyId: string, periodKey: string): Promise<number> {
  const formula =
    (await prisma.rankingFormula.findFirst({ where: { academyId, isActive: true } })) ??
    (await prisma.rankingFormula.create({ data: { academyId } }));

  const { start, end } = monthRange(periodKey);

  // Matches completed in the period.
  const matches = await prisma.match.findMany({
    where: { academyId, status: "COMPLETED", OR: [{ endedAt: { gte: start, lt: end } }, { endedAt: null, scheduledAt: { gte: start, lt: end } }] },
    select: { id: true },
  });
  const matchIds = matches.map((m) => m.id);

  const aggs = new Map<string, Agg>();
  const blank = (): Agg => ({ runs: 0, ballsFaced: 0, wickets: 0, ballsBowled: 0, runsConceded: 0, catches: 0, runOuts: 0, stumpings: 0, matches: 0 });

  if (matchIds.length) {
    const pms = await prisma.playerMatchStats.findMany({ where: { matchId: { in: matchIds } } });
    for (const s of pms) {
      let a = aggs.get(s.playerId);
      if (!a) { a = blank(); aggs.set(s.playerId, a); }
      a.runs += s.runs; a.ballsFaced += s.ballsFaced; a.wickets += s.wickets;
      a.ballsBowled += s.ballsBowled; a.runsConceded += s.runsConceded;
      a.catches += s.catches; a.runOuts += s.runOuts; a.stumpings += s.stumpings;
      a.matches += 1;
    }
  }

  // Ensure all active players appear (with fitness + attendance even if no match).
  const players = await prisma.player.findMany({ where: { academyId, status: "ACTIVE" }, select: { id: true, fitnessScore: true } });

  // Attendance % per player in the period.
  const attRecords = await prisma.attendanceRecord.findMany({
    where: { playerId: { not: null }, session: { academyId, date: { gte: start, lt: end } } },
    select: { playerId: true, status: true },
  });
  const attTotals = new Map<string, { present: number; total: number }>();
  for (const r of attRecords) {
    if (!r.playerId) continue;
    const t = attTotals.get(r.playerId) ?? { present: 0, total: 0 };
    t.total += 1;
    if (r.status === "PRESENT" || r.status === "LATE") t.present += 1;
    attTotals.set(r.playerId, t);
  }

  const w = formula;
  type Row = { playerId: string; overall: number; batting: number; bowling: number; fielding: number; fitness: number; matches: number };
  const rows: Row[] = [];

  for (const p of players) {
    const a = aggs.get(p.id) ?? blank();
    const att = attTotals.get(p.id);
    const attPct = att && att.total > 0 ? (att.present / att.total) * 100 : 0;

    const sr = strikeRate(a.runs, a.ballsFaced);
    const econ = economy(a.runsConceded, a.ballsBowled);

    const batting = a.runs * w.weightRuns + sr * w.weightStrikeRate;
    const bowling = a.wickets * w.weightWickets + (a.ballsBowled > 0 ? Math.max(0, 8 - econ) * w.weightEconomy : 0);
    const fielding = a.catches * w.weightCatches + a.runOuts * w.weightRunOuts + a.stumpings * w.weightStumpings;
    const fitness = p.fitnessScore * w.weightFitness;
    const overall = batting + bowling + fielding + fitness + attPct * w.weightAttendance;

    rows.push({ playerId: p.id, overall, batting, bowling, fielding: fielding + p.fitnessScore * 0, fitness: p.fitnessScore, matches: a.matches });
  }

  // Wipe period rows.
  await prisma.rankingScore.deleteMany({ where: { academyId, period: "MONTHLY", periodKey } });

  const categories: { category: "OVERALL" | "BATTING" | "BOWLING" | "FIELDING" | "FITNESS"; pick: (r: Row) => number }[] = [
    { category: "OVERALL", pick: (r) => r.overall },
    { category: "BATTING", pick: (r) => r.batting },
    { category: "BOWLING", pick: (r) => r.bowling },
    { category: "FIELDING", pick: (r) => r.fielding },
    { category: "FITNESS", pick: (r) => r.fitness },
  ];

  let written = 0;
  for (const c of categories) {
    const sorted = [...rows].sort((x, y) => c.pick(y) - c.pick(x));
    const data = sorted.map((r, i) => ({
      academyId, playerId: r.playerId, period: "MONTHLY" as const, periodKey, category: c.category,
      score: Math.round(c.pick(r) * 100) / 100,
      rank: r.matches >= w.minMatches ? i + 1 : null,
      formulaId: formula.id,
    }));
    if (data.length) {
      await prisma.rankingScore.createMany({ data });
      written += data.length;
    }
  }
  return written;
}

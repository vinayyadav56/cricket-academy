import { prisma } from "@/lib/db";
import { recomputeRankings } from "@/lib/ranking/engine";
import { prevMonthKey, monthLabel } from "@/lib/utils";
import { dispatch } from "@/lib/notify";
import { AWARD_LABELS } from "@/lib/enums";

function monthRange(periodKey: string) {
  const [y, m] = periodKey.split("-").map(Number);
  return { start: new Date(y, m - 1, 1), end: new Date(y, m, 1) };
}

/**
 * Generate the monthly awards for a period. Ensures rankings are computed first,
 * then derives each award from the ranking tables + attendance. Idempotent via
 * the unique (academy, period, category) constraint. Notifies winners.
 */
export async function generateMonthlyAwards(academyId: string, periodKey: string): Promise<number> {
  await recomputeRankings(academyId, periodKey);

  const scores = await prisma.rankingScore.findMany({ where: { academyId, period: "MONTHLY", periodKey } });
  if (scores.length === 0) return 0;

  const byCat = (cat: string) => scores.filter((s) => s.category === cat).sort((a, b) => b.score - a.score);
  const top = (cat: string) => byCat(cat)[0];

  // All-rounder: best batting+bowling combined (both > 0).
  const batting = new Map(byCat("BATTING").map((s) => [s.playerId, s.score]));
  const bowling = new Map(byCat("BOWLING").map((s) => [s.playerId, s.score]));
  let allRounder: { playerId: string; score: number } | null = null;
  for (const [pid, bat] of batting) {
    const bowl = bowling.get(pid) ?? 0;
    if (bat > 0 && bowl > 0) {
      const combined = bat + bowl;
      if (!allRounder || combined > allRounder.score) allRounder = { playerId: pid, score: combined };
    }
  }

  // Most improved: biggest OVERALL gain vs previous month.
  const prev = prevMonthKey(monthRange(periodKey).start);
  const prevScores = await prisma.rankingScore.findMany({ where: { academyId, period: "MONTHLY", periodKey: prev, category: "OVERALL" } });
  const prevMap = new Map(prevScores.map((s) => [s.playerId, s.score]));
  let mostImproved: { playerId: string; score: number } | null = null;
  for (const s of byCat("OVERALL")) {
    const delta = s.score - (prevMap.get(s.playerId) ?? 0);
    if (delta > 0 && (!mostImproved || delta > mostImproved.score)) mostImproved = { playerId: s.playerId, score: delta };
  }

  // Best attendance in the period.
  const { start, end } = monthRange(periodKey);
  const att = await prisma.attendanceRecord.findMany({
    where: { playerId: { not: null }, session: { academyId, date: { gte: start, lt: end } } },
    select: { playerId: true, status: true },
  });
  const attMap = new Map<string, { present: number; total: number }>();
  for (const r of att) {
    if (!r.playerId) continue;
    const t = attMap.get(r.playerId) ?? { present: 0, total: 0 };
    t.total += 1;
    if (r.status === "PRESENT" || r.status === "LATE") t.present += 1;
    attMap.set(r.playerId, t);
  }
  let bestAtt: { playerId: string; score: number } | null = null;
  for (const [pid, t] of attMap) {
    if (t.total >= 3) {
      const pct = (t.present / t.total) * 100;
      if (!bestAtt || pct > bestAtt.score) bestAtt = { playerId: pid, score: pct };
    }
  }

  const winners: { category: string; playerId?: string; score: number }[] = [
    { category: "PLAYER_OF_MONTH", playerId: top("OVERALL")?.playerId, score: top("OVERALL")?.score ?? 0 },
    { category: "BEST_BATSMAN", playerId: top("BATTING")?.playerId, score: top("BATTING")?.score ?? 0 },
    { category: "BEST_BOWLER", playerId: top("BOWLING")?.playerId, score: top("BOWLING")?.score ?? 0 },
    { category: "BEST_FIELDER", playerId: top("FIELDING")?.playerId, score: top("FIELDING")?.score ?? 0 },
    { category: "BEST_ALL_ROUNDER", playerId: allRounder?.playerId, score: allRounder?.score ?? 0 },
    { category: "MOST_IMPROVED", playerId: mostImproved?.playerId, score: mostImproved?.score ?? 0 },
    { category: "BEST_ATTENDANCE", playerId: bestAtt?.playerId, score: bestAtt?.score ?? 0 },
  ];

  let count = 0;
  for (const w of winners) {
    if (!w.playerId || w.score <= 0) continue;
    await prisma.monthlyAward.upsert({
      where: { academyId_periodKey_category: { academyId, periodKey, category: w.category as never } },
      update: { playerId: w.playerId, score: Math.round(w.score * 100) / 100 },
      create: { academyId, periodKey, category: w.category as never, playerId: w.playerId, score: Math.round(w.score * 100) / 100, citation: `${AWARD_LABELS[w.category]} — ${monthLabel(periodKey)}` },
    });
    count += 1;

    // Notify the winner (if they have a login).
    const player = await prisma.player.findUnique({ where: { id: w.playerId }, select: { userId: true, firstName: true } });
    if (player?.userId) {
      await dispatch({
        academyId, userId: player.userId, kind: "AWARD",
        title: `🏆 You won ${AWARD_LABELS[w.category]}!`,
        body: `Congratulations ${player.firstName}! You earned the ${AWARD_LABELS[w.category]} award for ${monthLabel(periodKey)}.`,
      });
    }
  }
  return count;
}

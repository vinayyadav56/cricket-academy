import { prisma, getAcademyId } from "@/lib/db";
import { monthKey } from "@/lib/utils";

export type RankSlot = { rank: number; total: number; label: string } | null;
export type RankingBreakdown = { academy: RankSlot; ageGroup: RankSlot; team: RankSlot };

/**
 * Compute a player's current-month OVERALL rank within: the whole academy,
 * their age-group (category), and each of their teams. Derived from existing
 * RankingScore rows — no new storage.
 */
export async function getRankingBreakdown(playerId: string): Promise<RankingBreakdown> {
  const academyId = await getAcademyId();
  const periodKey = monthKey();

  const [scores, player] = await Promise.all([
    prisma.rankingScore.findMany({
      where: { academyId, period: "MONTHLY", periodKey, category: "OVERALL" },
      orderBy: { score: "desc" },
      include: { player: { select: { category: true } } },
    }),
    prisma.player.findUnique({
      where: { id: playerId },
      select: { category: true, teamMembers: { include: { team: { select: { id: true, name: true } } } } },
    }),
  ]);
  if (!player) return { academy: null, ageGroup: null, team: null };

  const idx = scores.findIndex((s) => s.playerId === playerId);
  const academy: RankSlot = idx >= 0 ? { rank: idx + 1, total: scores.length, label: "Academy" } : null;

  let ageGroup: RankSlot = null;
  if (player.category) {
    const sameAge = scores.filter((s) => s.player.category === player.category);
    const ai = sameAge.findIndex((s) => s.playerId === playerId);
    if (ai >= 0) ageGroup = { rank: ai + 1, total: sameAge.length, label: player.category };
  }

  let team: RankSlot = null;
  const firstTeam = player.teamMembers[0]?.team;
  if (firstTeam) {
    const memberIds = new Set(
      (await prisma.teamMember.findMany({ where: { teamId: firstTeam.id }, select: { playerId: true } })).map((m) => m.playerId)
    );
    const teamScores = scores.filter((s) => memberIds.has(s.playerId));
    const ti = teamScores.findIndex((s) => s.playerId === playerId);
    if (ti >= 0) team = { rank: ti + 1, total: teamScores.length, label: firstTeam.name };
  }

  return { academy, ageGroup, team };
}

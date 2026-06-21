import { prisma } from "@/lib/db";
import { getCoachId } from "@/lib/rbac";

/** Resolve a coach's scope: their coachId, team ids and the player ids in those teams. */
export async function getCoachScope(userId: string): Promise<{ coachId: string | null; teamIds: string[]; playerIds: string[] }> {
  const coachId = await getCoachId(userId);
  if (!coachId) return { coachId: null, teamIds: [], playerIds: [] };
  const teams = await prisma.team.findMany({ where: { coachId }, select: { id: true, members: { select: { playerId: true } } } });
  const teamIds = teams.map((t) => t.id);
  const playerIds = [...new Set(teams.flatMap((t) => t.members.map((m) => m.playerId)))];
  return { coachId, teamIds, playerIds };
}

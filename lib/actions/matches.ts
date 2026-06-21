"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma, getAcademyId } from "@/lib/db";
import { requirePermission, requireScorer } from "@/lib/rbac";
import { audit } from "@/lib/audit";
import { recomputeMatchStats } from "@/lib/stats/career";
import { recomputeRankings } from "@/lib/ranking/engine";
import { monthKey } from "@/lib/utils";
import { formError, type FormState } from "@/lib/form";

export async function createMatch(_prev: FormState, formData: FormData): Promise<FormState> {
  const actor = await requirePermission("matches", "create");
  const academyId = await getAcademyId();
  const get = (k: string) => String(formData.get(k) ?? "").trim();

  const title = get("title");
  const homeTeamId = get("homeTeamId");
  if (!title) return formError("Match title is required");
  if (!homeTeamId) return formError("Select the academy (home) team");

  const awayTeamId = get("awayTeamId") || null;
  const opponentName = get("opponentName") || null;
  const scheduledRaw = get("scheduledAt");

  const match = await prisma.match.create({
    data: {
      academyId, title,
      matchType: (get("matchType") || "PRACTICE") as never,
      venue: get("venue") || null,
      oversPerSide: Number(get("oversPerSide")) || 20,
      scheduledAt: scheduledRaw ? new Date(scheduledRaw) : null,
      homeTeamId,
      awayTeamId,
      opponentName: awayTeamId ? null : opponentName,
    },
  });
  await audit({ academyId, actorId: actor.id, action: "create", entity: "Match", entityId: match.id, detail: title });
  revalidatePath("/admin/matches");
  redirect(`/admin/matches/${match.id}`);
}

/** Set the playing XI for a side from selected player ids. */
export async function setMatchSquad(matchId: string, side: "HOME" | "AWAY", playerIds: string[]) {
  await requireScorer();
  await prisma.matchPlayer.deleteMany({ where: { matchId, side } });
  if (playerIds.length) {
    await prisma.matchPlayer.createMany({
      data: playerIds.map((playerId, i) => ({ matchId, playerId, side, battingOrder: i + 1 })),
      skipDuplicates: true,
    });
  }
  revalidatePath(`/admin/matches/${matchId}`);
}

export async function startMatch(matchId: string) {
  await requireScorer();
  const match = await prisma.match.findUnique({ where: { id: matchId }, select: { status: true } });
  if (!match || match.status !== "SCHEDULED") return;
  const innings = await prisma.innings.create({
    data: { matchId, inningsNo: 1, battingSide: "HOME" },
  });
  await prisma.match.update({ where: { id: matchId }, data: { status: "LIVE", startedAt: new Date(), currentInningsId: innings.id } });
  revalidatePath(`/admin/matches/${matchId}/score`);
  revalidatePath(`/admin/matches/${matchId}`);
}

export async function setInningsPlayers(matchId: string, inningsId: string, data: { strikerId?: string; nonStrikerId?: string; bowlerId?: string }) {
  await requireScorer();
  await prisma.innings.update({
    where: { id: inningsId },
    data: {
      strikerId: data.strikerId ?? undefined,
      nonStrikerId: data.nonStrikerId ?? undefined,
      bowlerId: data.bowlerId ?? undefined,
    },
  });
  revalidatePath(`/admin/matches/${matchId}/score`);
}

export async function endInnings(matchId: string) {
  await requireScorer();
  const match = await prisma.match.findUnique({
    where: { id: matchId },
    include: { innings: { orderBy: { inningsNo: "asc" } } },
  });
  if (!match?.currentInningsId) return;
  const current = match.innings.find((i) => i.id === match.currentInningsId);
  if (!current) return;

  await prisma.innings.update({ where: { id: current.id }, data: { status: "COMPLETED" } });

  if (current.inningsNo === 1) {
    // Start the chase.
    const second = await prisma.innings.create({
      data: { matchId, inningsNo: 2, battingSide: current.battingSide === "HOME" ? "AWAY" : "HOME", target: current.totalRuns + 1 },
    });
    await prisma.match.update({ where: { id: matchId }, data: { status: "INNINGS_BREAK", currentInningsId: second.id } });
  } else {
    await prisma.match.update({ where: { id: matchId }, data: { status: "INNINGS_BREAK" } });
  }
  revalidatePath(`/admin/matches/${matchId}/score`);
}

export async function completeMatch(matchId: string, formData: FormData) {
  const actor = await requireScorer();
  const academyId = await getAcademyId();
  const winnerTeam = String(formData.get("winnerTeam") ?? "") || null;
  const resultText = String(formData.get("resultText") ?? "") || null;
  const manOfMatchId = String(formData.get("manOfMatchId") ?? "") || null;

  await prisma.match.update({
    where: { id: matchId },
    data: { status: "COMPLETED", endedAt: new Date(), winnerTeam, resultText, manOfMatchId },
  });

  // Rebuild stats from ball events, then refresh this month's rankings.
  await recomputeMatchStats(matchId);
  if (manOfMatchId) {
    await prisma.playerCareerStats.updateMany({ where: { playerId: manOfMatchId }, data: { manOfMatch: { increment: 1 } } });
  }
  await recomputeRankings(academyId, monthKey(new Date()));

  await audit({ academyId, actorId: actor.id, action: "complete", entity: "Match", entityId: matchId, detail: resultText ?? "" });
  revalidatePath(`/admin/matches/${matchId}`);
  revalidatePath("/admin/matches");
  revalidatePath(`/coach/matches/${matchId}/score`);
  revalidatePath("/coach/matches");
  // No redirect — the calling page (admin or coach) re-renders in place showing
  // the completed scorecard.
}

export async function deleteMatch(matchId: string) {
  const actor = await requirePermission("matches", "delete");
  const academyId = await getAcademyId();
  await prisma.match.delete({ where: { id: matchId } });
  await audit({ academyId, actorId: actor.id, action: "delete", entity: "Match", entityId: matchId });
  revalidatePath("/admin/matches");
  redirect("/admin/matches");
}

"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { requireScorer } from "@/lib/rbac";
import { isLegalDelivery, ballTeamRuns, shouldRotateStrike, autoCommentary, type BallInput } from "@/lib/scoring/engine";

async function recomputeInningsTotals(inningsId: string) {
  const balls = await prisma.ballEvent.findMany({ where: { inningsId } });
  let totalRuns = 0, extras = 0, legalBalls = 0, wickets = 0;
  for (const b of balls) {
    totalRuns += b.runs + b.extraRuns;
    extras += b.extraRuns;
    if (b.isLegal) legalBalls += 1;
    if (b.isWicket) wickets += 1;
  }
  await prisma.innings.update({ where: { id: inningsId }, data: { totalRuns, extras, legalBalls, wickets } });
  return { totalRuns, legalBalls };
}

export async function recordBall(matchId: string, input: BallInput) {
  await requireScorer();
  const match = await prisma.match.findUnique({ where: { id: matchId }, select: { currentInningsId: true } });
  if (!match?.currentInningsId) return;
  const innings = await prisma.innings.findUnique({ where: { id: match.currentInningsId } });
  if (!innings) return;

  const strikerId = input.strikerId ?? innings.strikerId ?? null;
  const bowlerId = input.bowlerId ?? innings.bowlerId ?? null;
  const legal = isLegalDelivery(input.extraType);
  const overNo = Math.floor(innings.legalBalls / 6);
  const ballNo = (innings.legalBalls % 6) + 1;

  const maxSeq = await prisma.ballEvent.aggregate({ where: { inningsId: innings.id }, _max: { sequence: true } });
  const sequence = (maxSeq._max.sequence ?? 0) + 1;

  // Names for commentary.
  const ids = [strikerId, bowlerId, input.outPlayerId].filter(Boolean) as string[];
  const players = ids.length ? await prisma.player.findMany({ where: { id: { in: ids } }, select: { id: true, firstName: true, lastName: true } }) : [];
  const nameOf = (id?: string | null) => {
    const p = players.find((x) => x.id === id);
    return p ? `${p.firstName} ${p.lastName}` : undefined;
  };
  const commentary = autoCommentary(input, { striker: nameOf(strikerId), bowler: nameOf(bowlerId), out: nameOf(input.outPlayerId) });

  await prisma.ballEvent.create({
    data: {
      matchId, inningsId: innings.id, sequence, overNo, ballNo, isLegal: legal,
      strikerId, bowlerId,
      runs: input.runs, extraType: input.extraType ?? null, extraRuns: input.extraRuns ?? 0,
      isFour: !!input.isFour, isSix: !!input.isSix,
      isWicket: !!input.isWicket, dismissalType: (input.dismissalType ?? null) as never,
      outPlayerId: input.outPlayerId ?? null, fielderId: input.fielderId ?? null,
      commentary,
    },
  });

  const { legalBalls } = await recomputeInningsTotals(innings.id);

  // Strike rotation.
  let newStriker = strikerId;
  let newNonStriker = innings.nonStrikerId;
  const willCompleteOver = legal && legalBalls % 6 === 0;
  if (input.isWicket && input.outPlayerId === strikerId) {
    newStriker = null; // scorer selects the next batsman
  } else if (shouldRotateStrike(input, willCompleteOver)) {
    newStriker = innings.nonStrikerId;
    newNonStriker = strikerId;
  }

  await prisma.innings.update({ where: { id: innings.id }, data: { strikerId: newStriker, nonStrikerId: newNonStriker, bowlerId } });
  await prisma.match.update({ where: { id: matchId }, data: { updatedAt: new Date() } });
  revalidatePath(`/admin/matches/${matchId}/score`);
}

export async function undoLastBall(matchId: string) {
  await requireScorer();
  const match = await prisma.match.findUnique({ where: { id: matchId }, select: { currentInningsId: true } });
  if (!match?.currentInningsId) return;
  const last = await prisma.ballEvent.findFirst({ where: { inningsId: match.currentInningsId }, orderBy: { sequence: "desc" } });
  if (!last) return;
  await prisma.ballEvent.delete({ where: { id: last.id } });
  await recomputeInningsTotals(match.currentInningsId);
  await prisma.match.update({ where: { id: matchId }, data: { updatedAt: new Date() } });
  revalidatePath(`/admin/matches/${matchId}/score`);
}

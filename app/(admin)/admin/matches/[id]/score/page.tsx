import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { prisma, getAcademyId } from "@/lib/db";
import { requireScorer } from "@/lib/rbac";
import { PageHeader } from "@/components/ui";
import { ScoringConsole } from "@/components/scoring/console";

export const metadata = { title: "Live Scoring" };

export default async function ScorePage({ params }: { params: Promise<{ id: string }> }) {
  await requireScorer();
  const academyId = await getAcademyId();
  const { id } = await params;

  const match = await prisma.match.findFirst({
    where: { id, academyId },
    include: {
      homeTeam: { select: { name: true } },
      awayTeam: { select: { name: true } },
      players: { include: { player: { select: { id: true, firstName: true, lastName: true } } } },
      innings: { orderBy: { inningsNo: "asc" } },
    },
  });
  if (!match) notFound();
  if (match.status === "SCHEDULED" || match.status === "COMPLETED") redirect(`/admin/matches/${id}`);

  const innings = match.innings.find((i) => i.id === match.currentInningsId);
  if (!innings) redirect(`/admin/matches/${id}`);

  const opt = (side: string) =>
    match.players.filter((p) => p.side === side).map((p) => ({ id: p.player.id, name: `${p.player.firstName} ${p.player.lastName}` }));
  const battingOptions = opt(innings.battingSide);
  const bowlingOptions = opt(innings.battingSide === "HOME" ? "AWAY" : "HOME");

  const recent = await prisma.ballEvent.findMany({
    where: { inningsId: innings.id },
    orderBy: { sequence: "desc" },
    take: 12,
    select: { commentary: true, overNo: true, ballNo: true },
  });

  return (
    <div>
      <PageHeader
        title={`Live Scoring · Innings ${innings.inningsNo}`}
        subtitle={`${match.title} — ${innings.battingSide === "HOME" ? match.homeTeam.name : match.awayTeam?.name ?? match.opponentName} batting`}
        action={<Link href={`/admin/matches/${id}`} className="text-sm text-primary">← Match</Link>}
      />
      <ScoringConsole
        matchId={id}
        score={{ totalRuns: innings.totalRuns, wickets: innings.wickets, legalBalls: innings.legalBalls, target: innings.target }}
        battingOptions={battingOptions}
        bowlingOptions={bowlingOptions}
        current={{ strikerId: innings.strikerId, nonStrikerId: innings.nonStrikerId, bowlerId: innings.bowlerId }}
        recent={recent}
      />
    </div>
  );
}

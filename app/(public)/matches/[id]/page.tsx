import { notFound } from "next/navigation";
import { prisma, getAcademyId } from "@/lib/db";
import { PageHero } from "@/components/site/page-hero";
import { Card } from "@/components/ui";
import { Scorecard } from "@/components/matches/scorecard";
import { buildMetadata } from "@/lib/seo";
import { oversFromBalls, formatDate } from "@/lib/utils";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  try {
    const academyId = await getAcademyId();
    const m = await prisma.match.findFirst({ where: { id, academyId }, select: { title: true, resultText: true } });
    if (m) return buildMetadata({ title: m.title, description: m.resultText ?? undefined, path: `/matches/${id}` });
  } catch {}
  return buildMetadata({ title: "Match", path: `/matches/${id}` });
}

export default async function PublicMatchPage({ params }: { params: Promise<{ id: string }> }) {
  const academyId = await getAcademyId();
  const { id } = await params;
  const match = await prisma.match.findFirst({
    where: { id, academyId, status: { in: ["COMPLETED", "LIVE", "INNINGS_BREAK"] } },
    include: {
      homeTeam: { select: { name: true } },
      awayTeam: { select: { name: true } },
      innings: { orderBy: { inningsNo: "asc" } },
      stats: { include: { player: { select: { firstName: true, lastName: true } } } },
    },
  });
  if (!match) notFound();

  return (
    <>
      <PageHero title={match.title} subtitle={match.resultText ?? formatDate(match.scheduledAt)} />
      <section className="mx-auto max-w-4xl px-4 py-12">
        {match.innings.length > 0 && (
          <div className="mb-6 grid gap-3 sm:grid-cols-2">
            {match.innings.map((inn) => (
              <Card key={inn.id}>
                <p className="text-xs uppercase text-muted">Innings {inn.inningsNo} · {inn.battingSide === "HOME" ? match.homeTeam.name : match.awayTeam?.name ?? match.opponentName}</p>
                <p className="text-2xl font-bold">{inn.totalRuns}/{inn.wickets} <span className="text-sm font-normal text-muted">({oversFromBalls(inn.legalBalls)} ov)</span></p>
              </Card>
            ))}
          </div>
        )}
        {match.stats.length > 0 ? <Scorecard stats={match.stats} /> : <p className="text-muted">Scorecard will appear once the match is scored.</p>}
      </section>
    </>
  );
}

import Link from "next/link";
import { prisma, getAcademyId } from "@/lib/db";
import { PageHero } from "@/components/site/page-hero";
import { Card, EmptyState, Badge } from "@/components/ui";
import { buildMetadata } from "@/lib/seo";
import { formatDate } from "@/lib/utils";
import { MATCH_STATUS_LABELS } from "@/lib/enums";

export const dynamic = "force-dynamic";
export async function generateMetadata() {
  return buildMetadata({ title: "Matches & Results", description: "Fixtures, live matches and recent results.", path: "/matches" });
}

export default async function PublicMatchesPage() {
  let upcoming: any[] = [], results: any[] = [];
  try {
    const academyId = await getAcademyId();
    [upcoming, results] = await Promise.all([
      prisma.match.findMany({ where: { academyId, status: { in: ["SCHEDULED", "LIVE", "INNINGS_BREAK"] } }, orderBy: { scheduledAt: "asc" }, include: { homeTeam: { select: { name: true } }, awayTeam: { select: { name: true } } } }),
      prisma.match.findMany({ where: { academyId, status: "COMPLETED" }, orderBy: { endedAt: "desc" }, take: 20, include: { homeTeam: { select: { name: true } }, awayTeam: { select: { name: true } } } }),
    ]);
  } catch {}

  const opponent = (m: any) => m.awayTeam?.name ?? m.opponentName ?? "Opponent";

  return (
    <>
      <PageHero title="Matches & Results" subtitle="Fixtures, live games and recent scorecards." />
      <section className="mx-auto max-w-5xl px-4 py-12 space-y-10">
        <div>
          <h2 className="mb-4 text-2xl font-bold">Upcoming &amp; Live</h2>
          {upcoming.length === 0 ? <EmptyState title="No upcoming matches" /> : (
            <div className="space-y-3">
              {upcoming.map((m) => (
                <Card key={m.id}>
                  <div className="flex items-center justify-between">
                    <div><p className="font-semibold">{m.homeTeam.name} vs {opponent(m)}</p><p className="text-sm text-muted">{formatDate(m.scheduledAt)} · {m.venue ?? "TBA"}</p></div>
                    <Badge tone={m.status === "LIVE" ? "red" : "blue"}>{MATCH_STATUS_LABELS[m.status]}</Badge>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </div>
        <div>
          <h2 className="mb-4 text-2xl font-bold">Recent Results</h2>
          {results.length === 0 ? <EmptyState title="No results yet" /> : (
            <div className="space-y-3">
              {results.map((m) => (
                <Card key={m.id}>
                  <div className="flex items-center justify-between">
                    <div>
                      <Link href={`/matches/${m.id}`} className="font-semibold hover:text-primary">{m.homeTeam.name} vs {opponent(m)}</Link>
                      <p className="text-sm text-muted">{m.resultText ?? "Completed"} · {formatDate(m.endedAt)}</p>
                    </div>
                    <Link href={`/matches/${m.id}`} className="text-sm font-medium text-primary">Scorecard →</Link>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </div>
      </section>
    </>
  );
}

import { prisma, getAcademyId } from "@/lib/db";
import { PageHero } from "@/components/site/page-hero";
import { Table, THead, TH, TR, TD, EmptyState, Avatar, Badge } from "@/components/ui";
import { monthKey, monthLabel } from "@/lib/utils";

export const metadata = { title: "Rankings" };

export default async function PublicRankingsPage() {
  let scores: any[] = [];
  const pk = monthKey();
  try {
    const academyId = await getAcademyId();
    scores = await prisma.rankingScore.findMany({
      where: { academyId, period: "MONTHLY", periodKey: pk, category: "OVERALL", rank: { not: null } },
      orderBy: { rank: "asc" }, take: 25,
      include: { player: { select: { firstName: true, lastName: true, photoUrl: true, category: true } } },
    });
  } catch {}

  return (
    <>
      <PageHero title="Player Rankings" subtitle={`BCCI-style overall rankings · ${monthLabel(pk)}`} />
      <section className="mx-auto max-w-4xl px-4 py-12">
        {scores.length === 0 ? (
          <EmptyState title="Rankings not published yet" />
        ) : (
          <Table>
            <THead><TR><TH>Rank</TH><TH>Player</TH><TH>Category</TH><TH>Points</TH></TR></THead>
            <tbody>
              {scores.map((s) => (
                <TR key={s.id}>
                  <TD className="text-lg font-bold">{s.rank}</TD>
                  <TD><span className="flex items-center gap-2"><Avatar name={`${s.player.firstName} ${s.player.lastName}`} src={s.player.photoUrl} size={32} />{s.player.firstName} {s.player.lastName}</span></TD>
                  <TD>{s.player.category ? <Badge tone="blue">{s.player.category}</Badge> : "—"}</TD>
                  <TD className="font-semibold text-primary">{Math.round(s.score)}</TD>
                </TR>
              ))}
            </tbody>
          </Table>
        )}
      </section>
    </>
  );
}

export const dynamic = "force-dynamic";

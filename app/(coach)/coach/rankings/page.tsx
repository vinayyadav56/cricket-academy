import { prisma, getAcademyId } from "@/lib/db";
import { requireRole } from "@/lib/rbac";
import { getCoachScope } from "@/lib/coach";
import { PageHeader, Table, THead, TH, TR, TD, EmptyState, Avatar, Badge } from "@/components/ui";
import { monthKey, monthLabel } from "@/lib/utils";

export const metadata = { title: "Rankings" };

export default async function CoachRankingsPage() {
  const user = await requireRole("COACH", "SUPER_ADMIN");
  const academyId = await getAcademyId();
  const pk = monthKey();
  const { playerIds } = await getCoachScope(user.id);
  const mine = new Set(playerIds);

  const scores = await prisma.rankingScore.findMany({
    where: { academyId, period: "MONTHLY", periodKey: pk, category: "OVERALL", rank: { not: null } },
    orderBy: { rank: "asc" }, take: 50,
    include: { player: { select: { id: true, firstName: true, lastName: true, photoUrl: true, category: true } } },
  });

  return (
    <div>
      <PageHeader title="Player Rankings" subtitle={`Academy leaderboard · ${monthLabel(pk)} · your players highlighted`} />
      {scores.length === 0 ? (
        <EmptyState title="No rankings yet" />
      ) : (
        <Table>
          <THead><TR><TH>Rank</TH><TH>Player</TH><TH>Category</TH><TH>Points</TH></TR></THead>
          <tbody>
            {scores.map((s) => (
              <TR key={s.id} className={mine.has(s.player.id) ? "bg-brand-50 dark:bg-brand-900/20" : ""}>
                <TD className="font-bold">#{s.rank}</TD>
                <TD><span className="flex items-center gap-2"><Avatar name={`${s.player.firstName} ${s.player.lastName}`} src={s.player.photoUrl} size={28} />{s.player.firstName} {s.player.lastName}{mine.has(s.player.id) && <Badge tone="green">my player</Badge>}</span></TD>
                <TD>{s.player.category ?? "—"}</TD>
                <TD className="font-semibold text-primary">{Math.round(s.score)}</TD>
              </TR>
            ))}
          </tbody>
        </Table>
      )}
    </div>
  );
}

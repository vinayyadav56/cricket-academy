import Link from "next/link";
import { prisma, getAcademyId } from "@/lib/db";
import { requirePermission } from "@/lib/rbac";
import { PageHeader, Table, THead, TH, TR, TD, EmptyState, LinkButton, StatusBadge } from "@/components/ui";
import { formatDate } from "@/lib/utils";
import { MATCH_STATUS_LABELS, MATCH_TYPE_LABELS } from "@/lib/enums";

export const metadata = { title: "Matches" };

export default async function MatchesPage() {
  await requirePermission("matches", "view");
  const academyId = await getAcademyId();
  const matches = await prisma.match.findMany({
    where: { academyId },
    include: { homeTeam: { select: { name: true } }, awayTeam: { select: { name: true } } },
    orderBy: [{ scheduledAt: "desc" }, { createdAt: "desc" }],
    take: 100,
  });

  return (
    <div>
      <PageHeader title="Matches" subtitle={`${matches.length} matches`} action={<LinkButton href="/admin/matches/new">+ New Match</LinkButton>} />
      {matches.length === 0 ? (
        <EmptyState title="No matches yet" action={<LinkButton href="/admin/matches/new" size="sm">+ New Match</LinkButton>} />
      ) : (
        <Table>
          <THead><TR><TH>Match</TH><TH>Type</TH><TH>Opponent</TH><TH>Date</TH><TH>Status</TH><TH></TH></TR></THead>
          <tbody>
            {matches.map((m) => (
              <TR key={m.id}>
                <TD><Link href={`/admin/matches/${m.id}`} className="font-medium hover:text-primary">{m.title}</Link></TD>
                <TD>{MATCH_TYPE_LABELS[m.matchType]}</TD>
                <TD>{m.awayTeam?.name ?? m.opponentName ?? "—"}</TD>
                <TD>{formatDate(m.scheduledAt)}</TD>
                <TD><StatusBadge status={m.status} map={MATCH_STATUS_LABELS} /></TD>
                <TD>
                  {(m.status === "LIVE" || m.status === "SCHEDULED" || m.status === "INNINGS_BREAK") && (
                    <Link href={`/admin/matches/${m.id}/score`} className="text-sm font-medium text-primary">Score →</Link>
                  )}
                </TD>
              </TR>
            ))}
          </tbody>
        </Table>
      )}
    </div>
  );
}

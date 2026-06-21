import Link from "next/link";
import { prisma } from "@/lib/db";
import { requireRole, getCoachId } from "@/lib/rbac";
import { PageHeader, Table, THead, TH, TR, TD, EmptyState, StatusBadge, LinkButton } from "@/components/ui";
import { formatDate } from "@/lib/utils";
import { MATCH_STATUS_LABELS } from "@/lib/enums";

export const metadata = { title: "Matches" };

export default async function CoachMatchesPage() {
  const user = await requireRole("COACH", "SUPER_ADMIN");
  const coachId = await getCoachId(user.id);
  const teams = coachId ? await prisma.team.findMany({ where: { coachId }, select: { id: true } }) : [];
  const teamIds = teams.map((t) => t.id);

  const matches = teamIds.length
    ? await prisma.match.findMany({
        where: { OR: [{ homeTeamId: { in: teamIds } }, { awayTeamId: { in: teamIds } }] },
        orderBy: [{ scheduledAt: "desc" }],
        include: { homeTeam: { select: { name: true } }, awayTeam: { select: { name: true } } },
      })
    : [];

  return (
    <div>
      <PageHeader title="Matches" subtitle="Score live matches and review results" />
      {matches.length === 0 ? (
        <EmptyState title="No matches for your teams" hint="An admin schedules matches." />
      ) : (
        <Table>
          <THead><TR><TH>Match</TH><TH>Opponent</TH><TH>Date</TH><TH>Status</TH><TH></TH></TR></THead>
          <tbody>
            {matches.map((m) => (
              <TR key={m.id}>
                <TD className="font-medium">{m.title}</TD>
                <TD>{m.awayTeam?.name ?? m.opponentName ?? "—"}</TD>
                <TD>{formatDate(m.scheduledAt)}</TD>
                <TD><StatusBadge status={m.status} map={MATCH_STATUS_LABELS} /></TD>
                <TD>
                  {m.status === "COMPLETED"
                    ? <Link href={`/matches/${m.id}`} className="text-sm text-primary">Scorecard →</Link>
                    : <LinkButton href={`/coach/matches/${m.id}/score`} size="sm">Score</LinkButton>}
                </TD>
              </TR>
            ))}
          </tbody>
        </Table>
      )}
    </div>
  );
}

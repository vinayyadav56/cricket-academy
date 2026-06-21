import { prisma } from "@/lib/db";
import { requireRole, getPlayerId } from "@/lib/rbac";
import { PageHeader, Table, THead, TH, TR, TD, EmptyState } from "@/components/ui";
import { strikeRate, oversFromBalls, formatDate } from "@/lib/utils";

export const metadata = { title: "My Matches" };

export default async function PlayerMatchesPage() {
  const user = await requireRole("PLAYER", "SUPER_ADMIN");
  const playerId = await getPlayerId(user.id);
  const stats = playerId
    ? await prisma.playerMatchStats.findMany({ where: { playerId }, include: { match: { select: { title: true, endedAt: true, resultText: true } } }, orderBy: { id: "desc" } })
    : [];

  return (
    <div>
      <PageHeader title="My Matches" subtitle={`${stats.length} matches`} />
      {stats.length === 0 ? (
        <EmptyState title="No match history yet" />
      ) : (
        <Table>
          <THead><TR><TH>Match</TH><TH>Date</TH><TH>Bat</TH><TH>SR</TH><TH>Bowl</TH><TH>Wkts</TH><TH>Field</TH></TR></THead>
          <tbody>
            {stats.map((s) => (
              <TR key={s.id}>
                <TD className="text-sm font-medium">{s.match.title}</TD>
                <TD>{formatDate(s.match.endedAt)}</TD>
                <TD>{s.runs} ({s.ballsFaced})</TD>
                <TD>{strikeRate(s.runs, s.ballsFaced)}</TD>
                <TD>{oversFromBalls(s.ballsBowled)}-{s.runsConceded}</TD>
                <TD>{s.wickets}</TD>
                <TD>{s.catches + s.runOuts + s.stumpings}</TD>
              </TR>
            ))}
          </tbody>
        </Table>
      )}
    </div>
  );
}

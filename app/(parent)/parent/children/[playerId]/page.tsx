import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { requireRole, requireOwnChild } from "@/lib/rbac";
import { PageHeader, Card, StatCard, SectionTitle, Avatar, Table, THead, TH, TR, TD, EmptyState } from "@/components/ui";
import { battingAverage, strikeRate, formatDate } from "@/lib/utils";
import { PLAYING_ROLE_LABELS } from "@/lib/enums";

export default async function ChildDetailPage({ params }: { params: Promise<{ playerId: string }> }) {
  const user = await requireRole("PARENT", "SUPER_ADMIN");
  const { playerId } = await params;
  await requireOwnChild(user, playerId);

  const player = await prisma.player.findUnique({
    where: { id: playerId },
    include: {
      careerStats: true,
      matchStats: { include: { match: { select: { title: true, endedAt: true } } }, orderBy: { id: "desc" }, take: 10 },
      attendance: { select: { status: true } },
      awards: { orderBy: { createdAt: "desc" } },
    },
  });
  if (!player) notFound();

  const cs = player.careerStats;
  const present = player.attendance.filter((a) => a.status === "PRESENT" || a.status === "LATE").length;
  const attPct = player.attendance.length ? Math.round((present / player.attendance.length) * 100) : 0;

  return (
    <div>
      <div className="mb-6 flex items-center gap-4">
        <Avatar name={`${player.firstName} ${player.lastName}`} src={player.photoUrl} size={64} />
        <div>
          <h1 className="text-2xl font-bold">{player.firstName} {player.lastName}</h1>
          <p className="text-sm text-muted">{PLAYING_ROLE_LABELS[player.playingRole]} · {player.category ?? "—"} · {player.registrationNo}</p>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
        <StatCard label="Matches" value={cs?.matches ?? 0} />
        <StatCard label="Runs" value={cs?.runs ?? 0} hint={`Avg ${battingAverage(cs?.runs ?? 0, (cs?.innings ?? 0) - (cs?.notOuts ?? 0))}`} />
        <StatCard label="Wickets" value={cs?.wickets ?? 0} />
        <StatCard label="Fitness" value={player.fitnessScore} />
        <StatCard label="Attendance" value={`${attPct}%`} />
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-2">
        <div>
          <SectionTitle>Recent Match Performances</SectionTitle>
          {player.matchStats.length === 0 ? (
            <EmptyState title="No match data yet" />
          ) : (
            <Table>
              <THead><TR><TH>Match</TH><TH>Runs</TH><TH>Wkts</TH><TH>SR</TH></TR></THead>
              <tbody>
                {player.matchStats.map((s) => (
                  <TR key={s.id}>
                    <TD className="text-sm">{s.match.title}</TD>
                    <TD>{s.runs} ({s.ballsFaced})</TD>
                    <TD>{s.wickets}</TD>
                    <TD>{strikeRate(s.runs, s.ballsFaced)}</TD>
                  </TR>
                ))}
              </tbody>
            </Table>
          )}
        </div>
        <div>
          <SectionTitle>Achievements</SectionTitle>
          {player.awards.length === 0 ? (
            <EmptyState title="No awards yet" />
          ) : (
            <div className="space-y-2">
              {player.awards.map((a) => (
                <Card key={a.id}>
                  <p className="font-medium">🏆 {a.category.replace(/_/g, " ")}</p>
                  <p className="text-xs text-muted">{a.periodKey} · {formatDate(a.createdAt)}</p>
                </Card>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

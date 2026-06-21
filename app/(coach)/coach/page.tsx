import Link from "next/link";
import { prisma } from "@/lib/db";
import { requireRole, getCoachId } from "@/lib/rbac";
import { PageHeader, StatCard, Card, SectionTitle, EmptyState, LinkButton } from "@/components/ui";
import { formatDate } from "@/lib/utils";
import { MATCH_STATUS_LABELS } from "@/lib/enums";

export const metadata = { title: "Coach Dashboard" };

export default async function CoachDashboard() {
  const user = await requireRole("COACH", "SUPER_ADMIN");
  const coachId = await getCoachId(user.id);

  const teams = coachId
    ? await prisma.team.findMany({ where: { coachId }, include: { _count: { select: { members: true } } }, orderBy: { createdAt: "desc" } })
    : [];
  const teamIds = teams.map((t) => t.id);
  const [upcomingMatches, playerCount] = await Promise.all([
    prisma.match.findMany({
      where: { OR: [{ homeTeamId: { in: teamIds } }, { awayTeamId: { in: teamIds } }], status: { in: ["SCHEDULED", "LIVE", "INNINGS_BREAK"] } },
      orderBy: { scheduledAt: "asc" }, take: 5,
    }),
    prisma.teamMember.count({ where: { teamId: { in: teamIds } } }),
  ]);

  return (
    <div>
      <PageHeader
        title={`Welcome, ${user.name?.split(" ")[0] ?? "Coach"}`}
        subtitle="Your coaching hub — teams, attendance, matches and feedback"
        action={<LinkButton href="/coach/attendance">Take Attendance</LinkButton>}
      />

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="My Teams" value={teams.length} href="/coach/teams" />
        <StatCard label="My Players" value={playerCount} href="/coach/players" />
        <StatCard label="Matches to Score" value={upcomingMatches.length} href="/coach/matches" />
        <StatCard label="Rankings" value="View" href="/coach/rankings" />
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-2">
        <div>
          <SectionTitle>My Teams</SectionTitle>
          {teams.length === 0 ? (
            <EmptyState title="No teams assigned" hint="An admin assigns teams to you." />
          ) : (
            <div className="space-y-3">
              {teams.map((t) => (
                <Card key={t.id}>
                  <div className="flex items-center justify-between">
                    <div>
                      <Link href={`/coach/teams/${t.id}`} className="font-semibold hover:text-primary">{t.name}</Link>
                      <p className="text-xs text-muted">{t.ageGroup ?? "—"} · {t._count.members} players</p>
                    </div>
                    <LinkButton href={`/coach/teams/${t.id}`} variant="outline" size="sm">Open</LinkButton>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </div>

        <div>
          <SectionTitle>Matches</SectionTitle>
          {upcomingMatches.length === 0 ? (
            <EmptyState title="No upcoming matches" />
          ) : (
            <div className="space-y-3">
              {upcomingMatches.map((m) => (
                <Card key={m.id}>
                  <div className="flex items-center justify-between">
                    <div>
                      <Link href={`/coach/matches`} className="font-semibold hover:text-primary">{m.title}</Link>
                      <p className="text-xs text-muted">{formatDate(m.scheduledAt)} · {m.venue ?? "TBD"}</p>
                    </div>
                    {(m.status === "LIVE" || m.status === "INNINGS_BREAK" || m.status === "SCHEDULED") ? (
                      <LinkButton href={`/coach/matches/${m.id}/score`} size="sm">Score</LinkButton>
                    ) : (
                      <span className="text-xs font-medium text-primary">{MATCH_STATUS_LABELS[m.status]}</span>
                    )}
                  </div>
                </Card>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

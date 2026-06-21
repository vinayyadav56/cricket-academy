import { prisma } from "@/lib/db";
import { requireRole, getCoachId } from "@/lib/rbac";
import { PageHeader, Card, SectionTitle, Table, THead, TH, TR, TD, EmptyState, Badge } from "@/components/ui";
import { TakeAttendanceGrid } from "@/components/attendance/take-grid";
import { formatDate } from "@/lib/utils";

export const metadata = { title: "Attendance" };

export default async function CoachAttendancePage() {
  const user = await requireRole("COACH", "SUPER_ADMIN");
  const coachId = await getCoachId(user.id);

  const teams = coachId
    ? await prisma.team.findMany({ where: { coachId }, include: { members: { include: { player: { select: { id: true, firstName: true, lastName: true, photoUrl: true } } } } }, orderBy: { name: "asc" } })
    : [];
  const teamIds = teams.map((t) => t.id);
  const sessions = await prisma.attendanceSession.findMany({
    where: { teamId: { in: teamIds } }, orderBy: { date: "desc" }, take: 15, include: { records: { select: { status: true } } },
  });

  const data = teams.map((t) => ({ id: t.id, name: t.name, members: t.members.map((m) => ({ playerId: m.player.id, name: `${m.player.firstName} ${m.player.lastName}`, photoUrl: m.player.photoUrl })) }));

  return (
    <div>
      <PageHeader title="Attendance" subtitle="Mark attendance for your teams" />
      {data.length === 0 ? (
        <EmptyState title="No teams assigned" />
      ) : (
        <div className="grid gap-6 lg:grid-cols-2">
          <Card><SectionTitle>Take Attendance</SectionTitle><TakeAttendanceGrid teams={data} redirectTo="/coach/attendance" /></Card>
          <div>
            <SectionTitle>Recent Sessions</SectionTitle>
            {sessions.length === 0 ? <EmptyState title="No sessions yet" /> : (
              <Table>
                <THead><TR><TH>Date</TH><TH>Players</TH><TH>Present</TH><TH>%</TH></TR></THead>
                <tbody>
                  {sessions.map((s) => {
                    const present = s.records.filter((r) => r.status === "PRESENT" || r.status === "LATE").length;
                    const pct = s.records.length ? Math.round((present / s.records.length) * 100) : 0;
                    return <TR key={s.id}><TD>{formatDate(s.date)}</TD><TD>{s.records.length}</TD><TD>{present}</TD><TD><Badge tone={pct >= 80 ? "green" : pct >= 60 ? "amber" : "red"}>{pct}%</Badge></TD></TR>;
                  })}
                </tbody>
              </Table>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

import { prisma, getAcademyId } from "@/lib/db";
import { requirePermission } from "@/lib/rbac";
import { PageHeader, Card, EmptyState, LinkButton } from "@/components/ui";
import { TakeAttendanceGrid } from "@/components/attendance/take-grid";

export const metadata = { title: "Take Attendance" };

export default async function TakeAttendancePage() {
  await requirePermission("attendance", "create");
  const academyId = await getAcademyId();

  const teams = await prisma.team.findMany({
    where: { academyId },
    include: { members: { include: { player: { select: { id: true, firstName: true, lastName: true, photoUrl: true } } } } },
    orderBy: { name: "asc" },
  });

  const data = teams.map((t) => ({
    id: t.id, name: t.name,
    members: t.members.map((m) => ({ playerId: m.player.id, name: `${m.player.firstName} ${m.player.lastName}`, photoUrl: m.player.photoUrl })),
  }));

  return (
    <div className="max-w-2xl">
      <PageHeader title="Take Attendance" subtitle="Mark attendance for a team session" />
      {data.length === 0 ? (
        <EmptyState title="No teams yet" hint="Create a team with players first." action={<LinkButton href="/admin/teams/new" size="sm">+ New Team</LinkButton>} />
      ) : (
        <Card><TakeAttendanceGrid teams={data} /></Card>
      )}
    </div>
  );
}

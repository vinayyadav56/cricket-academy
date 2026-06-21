import { notFound } from "next/navigation";
import { prisma, getAcademyId } from "@/lib/db";
import { requirePermission } from "@/lib/rbac";
import { PageHeader, Card, SectionTitle } from "@/components/ui";
import { DeleteButton } from "@/components/delete-button";
import { TeamForm } from "@/components/teams/team-form";
import { SquadEditor } from "@/components/teams/squad-editor";
import { updateTeam, deleteTeam } from "@/lib/actions/teams";

export default async function TeamDetailPage({ params }: { params: Promise<{ id: string }> }) {
  await requirePermission("teams", "view");
  const academyId = await getAcademyId();
  const { id } = await params;

  const [team, coaches] = await Promise.all([
    prisma.team.findFirst({
      where: { id, academyId },
      include: {
        members: { include: { player: { select: { id: true, firstName: true, lastName: true, photoUrl: true, category: true } } }, orderBy: { roleInTeam: "asc" } },
      },
    }),
    prisma.coach.findMany({ where: { academyId }, include: { user: { select: { name: true } } } }),
  ]);
  if (!team) notFound();

  const memberPlayerIds = new Set(team.members.map((m) => m.playerId));
  const available = await prisma.player.findMany({
    where: { academyId, status: { in: ["ACTIVE", "TRIAL"] }, id: { notIn: [...memberPlayerIds] } },
    select: { id: true, firstName: true, lastName: true, category: true },
    orderBy: { firstName: "asc" },
  });

  return (
    <div className="max-w-3xl">
      <PageHeader title={team.name} subtitle={team.ageGroup ?? "Team"} action={<DeleteButton action={deleteTeam.bind(null, id)} />} />

      <Card>
        <TeamForm action={updateTeam.bind(null, id)} team={team} coaches={coaches.map((c) => ({ id: c.id, name: c.user.name }))} submitLabel="Update Team" />
      </Card>

      <div className="mt-6">
        <Card>
          <SectionTitle>Squad ({team.members.length})</SectionTitle>
          <SquadEditor teamId={id} members={team.members} available={available} />
        </Card>
      </div>
    </div>
  );
}

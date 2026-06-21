import { prisma, getAcademyId } from "@/lib/db";
import { requirePermission } from "@/lib/rbac";
import { PageHeader, Card } from "@/components/ui";
import { TeamForm } from "@/components/teams/team-form";
import { createTeam } from "@/lib/actions/teams";

export const metadata = { title: "New Team" };

export default async function NewTeamPage() {
  await requirePermission("teams", "create");
  const academyId = await getAcademyId();
  const coaches = await prisma.coach.findMany({ where: { academyId }, include: { user: { select: { name: true } } } });

  return (
    <div className="max-w-2xl">
      <PageHeader title="New Team" subtitle="Create a team by age group" />
      <Card>
        <TeamForm action={createTeam} coaches={coaches.map((c) => ({ id: c.id, name: c.user.name }))} submitLabel="Create Team" />
      </Card>
    </div>
  );
}

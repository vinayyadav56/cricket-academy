import { prisma, getAcademyId } from "@/lib/db";
import { requirePermission } from "@/lib/rbac";
import { PageHeader, Card } from "@/components/ui";
import { MatchForm } from "@/components/matches/match-form";
import { createMatch } from "@/lib/actions/matches";

export const metadata = { title: "New Match" };

export default async function NewMatchPage() {
  await requirePermission("matches", "create");
  const academyId = await getAcademyId();
  const teams = await prisma.team.findMany({ where: { academyId }, select: { id: true, name: true }, orderBy: { name: "asc" } });

  return (
    <div className="max-w-3xl">
      <PageHeader title="New Match" subtitle="Schedule a practice, league or tournament match" />
      <Card>
        <MatchForm action={createMatch} teams={teams} />
      </Card>
    </div>
  );
}

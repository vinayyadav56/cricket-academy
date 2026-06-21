import Link from "next/link";
import { prisma } from "@/lib/db";
import { requireRole, getCoachId } from "@/lib/rbac";
import { PageHeader, Card, EmptyState, Badge, LinkButton } from "@/components/ui";

export const metadata = { title: "My Teams" };

export default async function CoachTeamsPage() {
  const user = await requireRole("COACH", "SUPER_ADMIN");
  const coachId = await getCoachId(user.id);
  const teams = coachId
    ? await prisma.team.findMany({ where: { coachId }, include: { _count: { select: { members: true } } }, orderBy: { name: "asc" } })
    : [];

  return (
    <div>
      <PageHeader title="My Teams" subtitle={`${teams.length} teams`} />
      {teams.length === 0 ? (
        <EmptyState title="No teams assigned" hint="An admin assigns teams to you." />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {teams.map((t) => (
            <Card key={t.id}>
              <div className="flex items-start justify-between">
                <div>
                  <Link href={`/coach/teams/${t.id}`} className="font-semibold hover:text-primary">{t.name}</Link>
                  <p className="text-xs text-muted">{t._count.members} players</p>
                </div>
                {t.ageGroup && <Badge tone="blue">{t.ageGroup}</Badge>}
              </div>
              <div className="mt-3"><LinkButton href={`/coach/teams/${t.id}`} variant="outline" size="sm">View Squad</LinkButton></div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

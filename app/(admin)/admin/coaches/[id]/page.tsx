import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma, getAcademyId } from "@/lib/db";
import { requirePermission } from "@/lib/rbac";
import { PageHeader, Card, SectionTitle, EmptyState } from "@/components/ui";
import { DeleteButton } from "@/components/delete-button";
import { CoachForm } from "@/components/staff/coach-form";
import { updateCoach, deleteCoach } from "@/lib/actions/coaches";

export default async function CoachDetailPage({ params }: { params: Promise<{ id: string }> }) {
  await requirePermission("coaches", "view");
  const academyId = await getAcademyId();
  const { id } = await params;

  const coach = await prisma.coach.findFirst({
    where: { id, academyId },
    include: { user: { select: { name: true, email: true } }, teams: { select: { id: true, name: true, ageGroup: true } } },
  });
  if (!coach) notFound();

  return (
    <div className="max-w-3xl">
      <PageHeader title={coach.user.name} subtitle="Coach profile" action={<DeleteButton action={deleteCoach.bind(null, id)} />} />
      <Card>
        <CoachForm action={updateCoach.bind(null, id)} coach={coach} submitLabel="Update Coach" />
      </Card>

      <div className="mt-6">
        <SectionTitle>Teams Coached</SectionTitle>
        {coach.teams.length === 0 ? (
          <EmptyState title="Not assigned to any team" />
        ) : (
          <div className="grid gap-3 sm:grid-cols-2">
            {coach.teams.map((t) => (
              <Card key={t.id}>
                <Link href={`/admin/teams/${t.id}`} className="font-medium hover:text-primary">{t.name}</Link>
                <p className="text-xs text-muted">{t.ageGroup ?? "—"}</p>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

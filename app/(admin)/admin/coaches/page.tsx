import Link from "next/link";
import { prisma, getAcademyId } from "@/lib/db";
import { requirePermission } from "@/lib/rbac";
import { PageHeader, Table, THead, TH, TR, TD, EmptyState, LinkButton, Avatar } from "@/components/ui";

export const metadata = { title: "Coaches" };

export default async function CoachesPage() {
  await requirePermission("coaches", "view");
  const academyId = await getAcademyId();

  const coaches = await prisma.coach.findMany({
    where: { academyId },
    include: { user: { select: { name: true, email: true } }, _count: { select: { teams: true } } },
    orderBy: { joinedAt: "desc" },
  });

  return (
    <div>
      <PageHeader title="Coaches" subtitle={`${coaches.length} coaches`} action={<LinkButton href="/admin/coaches/new">+ New Coach</LinkButton>} />
      {coaches.length === 0 ? (
        <EmptyState title="No coaches yet" action={<LinkButton href="/admin/coaches/new" size="sm">+ New Coach</LinkButton>} />
      ) : (
        <Table>
          <THead>
            <TR><TH>Coach</TH><TH>Email</TH><TH>Specialization</TH><TH>Experience</TH><TH>Teams</TH></TR>
          </THead>
          <tbody>
            {coaches.map((c) => (
              <TR key={c.id}>
                <TD>
                  <Link href={`/admin/coaches/${c.id}`} className="flex items-center gap-2 font-medium hover:text-primary">
                    <Avatar name={c.user.name} src={c.photoUrl} size={32} />
                    {c.user.name}
                  </Link>
                </TD>
                <TD className="text-muted">{c.user.email}</TD>
                <TD>{c.specialization ?? "—"}</TD>
                <TD>{c.experienceYears ? `${c.experienceYears} yrs` : "—"}</TD>
                <TD>{c._count.teams}</TD>
              </TR>
            ))}
          </tbody>
        </Table>
      )}
    </div>
  );
}

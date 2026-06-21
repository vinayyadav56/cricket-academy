import Link from "next/link";
import { prisma, getAcademyId } from "@/lib/db";
import { requirePermission } from "@/lib/rbac";
import { PageHeader, Table, THead, TH, TR, TD, EmptyState, LinkButton, Badge } from "@/components/ui";

export const metadata = { title: "Teams" };

export default async function TeamsPage() {
  await requirePermission("teams", "view");
  const academyId = await getAcademyId();

  const teams = await prisma.team.findMany({
    where: { academyId },
    include: { coach: { include: { user: { select: { name: true } } } }, _count: { select: { members: true } } },
    orderBy: { createdAt: "desc" },
  });

  return (
    <div>
      <PageHeader title="Teams" subtitle={`${teams.length} teams`} action={<LinkButton href="/admin/teams/new">+ New Team</LinkButton>} />
      {teams.length === 0 ? (
        <EmptyState title="No teams yet" action={<LinkButton href="/admin/teams/new" size="sm">+ New Team</LinkButton>} />
      ) : (
        <Table>
          <THead>
            <TR><TH>Team</TH><TH>Age Group</TH><TH>Coach</TH><TH>Players</TH></TR>
          </THead>
          <tbody>
            {teams.map((t) => (
              <TR key={t.id}>
                <TD><Link href={`/admin/teams/${t.id}`} className="font-medium hover:text-primary">{t.name}</Link></TD>
                <TD>{t.ageGroup ? <Badge tone="blue">{t.ageGroup}</Badge> : "—"}</TD>
                <TD>{t.coach?.user.name ?? "—"}</TD>
                <TD>{t._count.members}</TD>
              </TR>
            ))}
          </tbody>
        </Table>
      )}
    </div>
  );
}

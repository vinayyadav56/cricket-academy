import Link from "next/link";
import { prisma, getAcademyId } from "@/lib/db";
import { requirePermission } from "@/lib/rbac";
import { PageHeader, Table, THead, TH, TR, TD, EmptyState, LinkButton } from "@/components/ui";

export const metadata = { title: "Parents" };

export default async function ParentsPage() {
  await requirePermission("parents", "view");
  const academyId = await getAcademyId();
  const parents = await prisma.parent.findMany({
    where: { academyId },
    include: { user: { select: { name: true, email: true } }, _count: { select: { children: true } } },
    orderBy: { createdAt: "desc" },
  });

  return (
    <div>
      <PageHeader title="Parents" subtitle={`${parents.length} parents`} action={<LinkButton href="/admin/parents/new">+ New Parent</LinkButton>} />
      {parents.length === 0 ? (
        <EmptyState title="No parents yet" action={<LinkButton href="/admin/parents/new" size="sm">+ New Parent</LinkButton>} />
      ) : (
        <Table>
          <THead><TR><TH>Name</TH><TH>Email</TH><TH>Phone</TH><TH>Children</TH></TR></THead>
          <tbody>
            {parents.map((p) => (
              <TR key={p.id}>
                <TD><Link href={`/admin/parents/${p.id}`} className="font-medium hover:text-primary">{p.user.name}</Link></TD>
                <TD className="text-muted">{p.user.email}</TD>
                <TD>{p.phone ?? "—"}</TD>
                <TD>{p._count.children}</TD>
              </TR>
            ))}
          </tbody>
        </Table>
      )}
    </div>
  );
}

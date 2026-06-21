import { prisma, getAcademyId } from "@/lib/db";
import { requirePermission } from "@/lib/rbac";
import { PageHeader, Table, THead, TH, TR, TD, EmptyState, Badge } from "@/components/ui";
import { UserStatusSelect } from "@/components/admin/user-status";
import { ROLE_LABELS } from "@/lib/enums";
import { formatDate } from "@/lib/utils";

export const metadata = { title: "Users" };

export default async function UsersPage() {
  await requirePermission("users", "view");
  const academyId = await getAcademyId();
  const users = await prisma.user.findMany({ where: { academyId }, orderBy: { createdAt: "desc" } });

  return (
    <div>
      <PageHeader title="Users" subtitle={`${users.length} accounts`} />
      {users.length === 0 ? (
        <EmptyState title="No users" />
      ) : (
        <Table>
          <THead><TR><TH>Name</TH><TH>Email</TH><TH>Role</TH><TH>Created</TH><TH>Status</TH></TR></THead>
          <tbody>
            {users.map((u) => (
              <TR key={u.id}>
                <TD className="font-medium">{u.name}</TD>
                <TD className="text-muted">{u.email}</TD>
                <TD><Badge tone="blue">{ROLE_LABELS[u.role]}</Badge></TD>
                <TD>{formatDate(u.createdAt)}</TD>
                <TD><UserStatusSelect userId={u.id} status={u.status} /></TD>
              </TR>
            ))}
          </tbody>
        </Table>
      )}
    </div>
  );
}

import { prisma, getAcademyId } from "@/lib/db";
import { requirePermission } from "@/lib/rbac";
import { PageHeader, Table, THead, TH, TR, TD, EmptyState, Badge } from "@/components/ui";
import { formatDateTime } from "@/lib/utils";

export const metadata = { title: "Audit Log" };

export default async function AuditPage() {
  await requirePermission("audit", "view");
  const academyId = await getAcademyId();
  const [logs, actors] = await Promise.all([
    prisma.auditLog.findMany({ where: { academyId }, orderBy: { createdAt: "desc" }, take: 200 }),
    prisma.user.findMany({ where: { academyId }, select: { id: true, name: true } }),
  ]);
  const nameOf = (id: string | null) => (id ? actors.find((a) => a.id === id)?.name ?? "—" : "System");

  return (
    <div>
      <PageHeader title="Audit Log" subtitle={`${logs.length} recent actions`} />
      {logs.length === 0 ? (
        <EmptyState title="No activity logged yet" />
      ) : (
        <Table>
          <THead><TR><TH>When</TH><TH>Actor</TH><TH>Action</TH><TH>Entity</TH><TH>Detail</TH></TR></THead>
          <tbody>
            {logs.map((l) => (
              <TR key={l.id}>
                <TD className="whitespace-nowrap text-xs text-muted">{formatDateTime(l.createdAt)}</TD>
                <TD>{nameOf(l.actorId)}</TD>
                <TD><Badge tone="blue">{l.action}</Badge></TD>
                <TD>{l.entity}</TD>
                <TD className="text-sm text-muted">{l.detail ?? "—"}</TD>
              </TR>
            ))}
          </tbody>
        </Table>
      )}
    </div>
  );
}

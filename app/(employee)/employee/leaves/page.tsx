import { prisma } from "@/lib/db";
import { requireRole, getEmployeeId } from "@/lib/rbac";
import { PageHeader, Card, SectionTitle, EmptyState, StatusBadge, Button } from "@/components/ui";
import { requestLeave } from "@/lib/actions/employees";
import { formatDate } from "@/lib/utils";

export const metadata = { title: "My Leaves" };

export default async function EmployeeLeavesPage() {
  const user = await requireRole("EMPLOYEE", "SUPER_ADMIN");
  const employeeId = await getEmployeeId(user.id);
  const leaves = employeeId
    ? await prisma.leave.findMany({ where: { employeeId }, orderBy: { createdAt: "desc" } })
    : [];

  return (
    <div className="max-w-2xl">
      <PageHeader title="My Leaves" subtitle="Request and track time off" />

      <Card>
        <SectionTitle>Request Leave</SectionTitle>
        <form action={requestLeave} className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <div><label className="lbl">From</label><input type="date" name="fromDate" required className="field" /></div>
            <div><label className="lbl">To</label><input type="date" name="toDate" required className="field" /></div>
          </div>
          <div><label className="lbl">Reason</label><textarea name="reason" rows={2} className="field" /></div>
          <Button type="submit" size="sm">Submit Request</Button>
        </form>
      </Card>

      <div className="mt-6">
        <SectionTitle>History</SectionTitle>
        {leaves.length === 0 ? (
          <EmptyState title="No leave requests yet" />
        ) : (
          <div className="space-y-2">
            {leaves.map((l) => (
              <Card key={l.id}>
                <div className="flex items-center justify-between">
                  <span className="text-sm">{formatDate(l.fromDate)} → {formatDate(l.toDate)}</span>
                  <StatusBadge status={l.status} />
                </div>
                {l.reason && <p className="mt-1 text-xs text-muted">{l.reason}</p>}
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

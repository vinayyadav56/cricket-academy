import { prisma } from "@/lib/db";
import { requireRole, getEmployeeId } from "@/lib/rbac";
import { PageHeader, Table, THead, TH, TR, TD, EmptyState, StatusBadge } from "@/components/ui";
import { formatDate } from "@/lib/utils";

export const metadata = { title: "My Attendance" };

export default async function EmployeeAttendancePage() {
  const user = await requireRole("EMPLOYEE", "SUPER_ADMIN");
  const employeeId = await getEmployeeId(user.id);
  const records = employeeId
    ? await prisma.attendanceRecord.findMany({
        where: { employeeId },
        include: { session: { select: { date: true } } },
        orderBy: { session: { date: "desc" } },
        take: 60,
      })
    : [];

  const present = records.filter((r) => r.status === "PRESENT" || r.status === "LATE").length;
  const pct = records.length ? Math.round((present / records.length) * 100) : 0;

  return (
    <div>
      <PageHeader title="My Attendance" subtitle={records.length ? `${pct}% present (${records.length} days)` : "No records yet"} />
      {records.length === 0 ? (
        <EmptyState title="No attendance recorded yet" />
      ) : (
        <Table>
          <THead><TR><TH>Date</TH><TH>Status</TH></TR></THead>
          <tbody>
            {records.map((r) => (
              <TR key={r.id}><TD>{formatDate(r.session.date)}</TD><TD><StatusBadge status={r.status} /></TD></TR>
            ))}
          </tbody>
        </Table>
      )}
    </div>
  );
}

import { prisma } from "@/lib/db";
import { requireRole, getEmployeeId } from "@/lib/rbac";
import { PageHeader, StatCard, Card, SectionTitle, EmptyState, StatusBadge } from "@/components/ui";
import { formatMoney, formatDate } from "@/lib/utils";

export const metadata = { title: "Employee Dashboard" };

export default async function EmployeeDashboard() {
  const user = await requireRole("EMPLOYEE", "SUPER_ADMIN");
  const employeeId = await getEmployeeId(user.id);

  if (!employeeId) {
    return (
      <div>
        <PageHeader title={`Hi, ${user.name?.split(" ")[0] ?? ""}`} />
        <EmptyState title="No employee profile linked" />
      </div>
    );
  }

  const [employee, openTasks, pendingLeaves, recentTasks] = await Promise.all([
    prisma.employee.findUnique({ where: { id: employeeId } }),
    prisma.task.count({ where: { employeeId, status: { not: "DONE" } } }),
    prisma.leave.count({ where: { employeeId, status: "PENDING" } }),
    prisma.task.findMany({ where: { employeeId }, orderBy: { createdAt: "desc" }, take: 6 }),
  ]);

  return (
    <div>
      <PageHeader title={`Hi, ${user.name?.split(" ")[0] ?? ""}`} subtitle={employee?.designation} />

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="Open Tasks" value={openTasks} href="/employee/tasks" />
        <StatCard label="Pending Leaves" value={pendingLeaves} href="/employee/leaves" />
        <StatCard label="Department" value={employee?.department ?? "—"} />
        <StatCard label="Monthly Salary" value={formatMoney(employee?.salaryMinor ?? 0)} />
      </div>

      <div className="mt-8">
        <SectionTitle>My Tasks</SectionTitle>
        {recentTasks.length === 0 ? (
          <EmptyState title="No tasks assigned" />
        ) : (
          <div className="space-y-2">
            {recentTasks.map((t) => (
              <Card key={t.id}>
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium">{t.title}</p>
                    {t.dueDate && <p className="text-xs text-muted">Due {formatDate(t.dueDate)}</p>}
                  </div>
                  <StatusBadge status={t.status} />
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

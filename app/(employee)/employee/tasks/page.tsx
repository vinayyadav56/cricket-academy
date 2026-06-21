import { prisma } from "@/lib/db";
import { requireRole, getEmployeeId } from "@/lib/rbac";
import { PageHeader, Card, EmptyState } from "@/components/ui";
import { TaskStatusToggle } from "@/components/employee/task-toggle";
import { formatDate } from "@/lib/utils";

export const metadata = { title: "My Tasks" };

export default async function EmployeeTasksPage() {
  const user = await requireRole("EMPLOYEE", "SUPER_ADMIN");
  const employeeId = await getEmployeeId(user.id);
  const tasks = employeeId
    ? await prisma.task.findMany({ where: { employeeId }, orderBy: [{ status: "asc" }, { createdAt: "desc" }] })
    : [];

  return (
    <div>
      <PageHeader title="My Tasks" subtitle="Update progress on your assigned tasks" />
      {tasks.length === 0 ? (
        <EmptyState title="No tasks assigned" />
      ) : (
        <div className="space-y-2">
          {tasks.map((t) => (
            <Card key={t.id}>
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="font-medium">{t.title}</p>
                  <p className="text-xs text-muted">{t.priority} priority{t.dueDate ? ` · due ${formatDate(t.dueDate)}` : ""}</p>
                </div>
                <TaskStatusToggle taskId={t.id} status={t.status} />
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

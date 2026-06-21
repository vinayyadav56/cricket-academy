import { notFound } from "next/navigation";
import { prisma, getAcademyId } from "@/lib/db";
import { requirePermission } from "@/lib/rbac";
import { PageHeader, Card, SectionTitle, EmptyState, StatusBadge, Button } from "@/components/ui";
import { DeleteButton } from "@/components/delete-button";
import { EmployeeForm } from "@/components/staff/employee-form";
import { updateEmployee, deleteEmployee, createTask, setLeaveStatus } from "@/lib/actions/employees";
import { formatDate } from "@/lib/utils";

export default async function EmployeeDetailPage({ params }: { params: Promise<{ id: string }> }) {
  await requirePermission("employees", "view");
  const academyId = await getAcademyId();
  const { id } = await params;

  const employee = await prisma.employee.findFirst({
    where: { id, academyId },
    include: {
      user: { select: { name: true, email: true } },
      tasks: { orderBy: { createdAt: "desc" }, take: 20 },
      leaves: { orderBy: { createdAt: "desc" }, take: 20 },
    },
  });
  if (!employee) notFound();

  return (
    <div className="max-w-3xl">
      <PageHeader title={employee.user.name} subtitle={employee.designation} action={<DeleteButton action={deleteEmployee.bind(null, id)} />} />

      <Card>
        <EmployeeForm action={updateEmployee.bind(null, id)} employee={employee} submitLabel="Update Employee" />
      </Card>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Card>
          <SectionTitle>Assign Task</SectionTitle>
          <form action={createTask.bind(null, id)} className="space-y-3">
            <input name="title" placeholder="Task title" required className="field" />
            <div className="flex gap-2">
              <select name="priority" className="field"><option>MEDIUM</option><option>HIGH</option><option>LOW</option></select>
              <input type="date" name="dueDate" className="field" />
            </div>
            <Button type="submit" size="sm">Add Task</Button>
          </form>
          <div className="mt-4 space-y-2">
            {employee.tasks.length === 0 ? <p className="text-sm text-muted">No tasks.</p> : employee.tasks.map((t) => (
              <div key={t.id} className="flex items-center justify-between rounded-lg border border-line p-2 text-sm">
                <span>{t.title}</span>
                <StatusBadge status={t.status} />
              </div>
            ))}
          </div>
        </Card>

        <Card>
          <SectionTitle>Leave Requests</SectionTitle>
          {employee.leaves.length === 0 ? (
            <EmptyState title="No leave requests" />
          ) : (
            <div className="space-y-2">
              {employee.leaves.map((l) => (
                <div key={l.id} className="rounded-lg border border-line p-3 text-sm">
                  <div className="flex items-center justify-between">
                    <span>{formatDate(l.fromDate)} → {formatDate(l.toDate)}</span>
                    <StatusBadge status={l.status} />
                  </div>
                  {l.reason && <p className="mt-1 text-xs text-muted">{l.reason}</p>}
                  {l.status === "PENDING" && (
                    <div className="mt-2 flex gap-2">
                      <form action={setLeaveStatus.bind(null, l.id, "APPROVED")}><Button type="submit" size="sm">Approve</Button></form>
                      <form action={setLeaveStatus.bind(null, l.id, "REJECTED")}><Button type="submit" size="sm" variant="danger">Reject</Button></form>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}

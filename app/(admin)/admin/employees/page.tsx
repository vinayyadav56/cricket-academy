import Link from "next/link";
import { prisma, getAcademyId } from "@/lib/db";
import { requirePermission } from "@/lib/rbac";
import { PageHeader, Table, THead, TH, TR, TD, EmptyState, LinkButton } from "@/components/ui";
import { formatMoney } from "@/lib/utils";

export const metadata = { title: "Employees" };

export default async function EmployeesPage() {
  await requirePermission("employees", "view");
  const academyId = await getAcademyId();
  const employees = await prisma.employee.findMany({
    where: { academyId },
    include: { user: { select: { name: true, email: true } } },
    orderBy: { joinedAt: "desc" },
  });

  return (
    <div>
      <PageHeader title="Employees" subtitle={`${employees.length} staff members`} action={<LinkButton href="/admin/employees/new">+ New Employee</LinkButton>} />
      {employees.length === 0 ? (
        <EmptyState title="No employees yet" action={<LinkButton href="/admin/employees/new" size="sm">+ New Employee</LinkButton>} />
      ) : (
        <Table>
          <THead><TR><TH>Name</TH><TH>Designation</TH><TH>Department</TH><TH>Salary</TH></TR></THead>
          <tbody>
            {employees.map((e) => (
              <TR key={e.id}>
                <TD><Link href={`/admin/employees/${e.id}`} className="font-medium hover:text-primary">{e.user.name}</Link></TD>
                <TD>{e.designation}</TD>
                <TD>{e.department ?? "—"}</TD>
                <TD>{formatMoney(e.salaryMinor)}</TD>
              </TR>
            ))}
          </tbody>
        </Table>
      )}
    </div>
  );
}

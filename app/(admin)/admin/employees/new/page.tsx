import { requirePermission } from "@/lib/rbac";
import { PageHeader, Card } from "@/components/ui";
import { EmployeeForm } from "@/components/staff/employee-form";
import { createEmployee } from "@/lib/actions/employees";

export const metadata = { title: "New Employee" };

export default async function NewEmployeePage() {
  await requirePermission("employees", "create");
  return (
    <div className="max-w-2xl">
      <PageHeader title="New Employee" subtitle="Add a staff member and create their login" />
      <Card>
        <EmployeeForm action={createEmployee} submitLabel="Create Employee" />
      </Card>
    </div>
  );
}

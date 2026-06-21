import { requirePermission } from "@/lib/rbac";
import { PageHeader, Card } from "@/components/ui";
import { ParentForm } from "@/components/staff/parent-form";
import { createParent } from "@/lib/actions/parents";

export const metadata = { title: "New Parent" };

export default async function NewParentPage() {
  await requirePermission("parents", "create");
  return (
    <div className="max-w-2xl">
      <PageHeader title="New Parent" subtitle="Create a parent login; link children after saving" />
      <Card>
        <ParentForm action={createParent} submitLabel="Create Parent" />
      </Card>
    </div>
  );
}

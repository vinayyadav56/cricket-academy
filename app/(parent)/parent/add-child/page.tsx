import { requireRole } from "@/lib/rbac";
import { PageHeader } from "@/components/ui";
import { AddChildWizard } from "@/components/parents/add-child-wizard";

export const metadata = { title: "Add Child" };

export default async function AddChildPage() {
  await requireRole("PARENT", "SUPER_ADMIN");
  return (
    <div>
      <PageHeader title="Add a Child" subtitle="Securely link your child's profile with OTP verification" />
      <AddChildWizard />
    </div>
  );
}

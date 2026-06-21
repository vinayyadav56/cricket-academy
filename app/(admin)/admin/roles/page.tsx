import { getAcademyId } from "@/lib/db";
import { requirePermission } from "@/lib/rbac";
import { getFullMatrix } from "@/lib/permissions-store";
import { PageHeader } from "@/components/ui";
import { RolesEditor } from "@/components/admin/roles-editor";

export const metadata = { title: "Roles & Permissions" };

export default async function RolesPage() {
  await requirePermission("roles", "view");
  const academyId = await getAcademyId();
  const matrix = await getFullMatrix(academyId);

  return (
    <div>
      <PageHeader title="Roles & Permissions" subtitle="Fine-tune what each role can do across modules" />
      <RolesEditor matrix={matrix} />
    </div>
  );
}

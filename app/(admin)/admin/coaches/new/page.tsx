import { requirePermission } from "@/lib/rbac";
import { PageHeader, Card } from "@/components/ui";
import { CoachForm } from "@/components/staff/coach-form";
import { createCoach } from "@/lib/actions/coaches";

export const metadata = { title: "New Coach" };

export default async function NewCoachPage() {
  await requirePermission("coaches", "create");
  return (
    <div className="max-w-3xl">
      <PageHeader title="New Coach" subtitle="Add a coach and create their login" />
      <Card>
        <CoachForm action={createCoach} submitLabel="Create Coach" />
      </Card>
    </div>
  );
}

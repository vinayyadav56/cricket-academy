import { requirePermission } from "@/lib/rbac";
import { PageHeader, Card } from "@/components/ui";
import { EventForm } from "@/components/content/event-form";
import { createEvent } from "@/lib/actions/events";

export const metadata = { title: "New Event" };

export default async function NewEventPage() {
  await requirePermission("events", "create");
  return (
    <div className="max-w-2xl">
      <PageHeader title="New Event" />
      <Card><EventForm action={createEvent} submitLabel="Create Event" /></Card>
    </div>
  );
}

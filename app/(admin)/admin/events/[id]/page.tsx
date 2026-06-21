import { notFound } from "next/navigation";
import { prisma, getAcademyId } from "@/lib/db";
import { requirePermission } from "@/lib/rbac";
import { PageHeader, Card, SectionTitle, Table, THead, TH, TR, TD, EmptyState, StatusBadge, Button } from "@/components/ui";
import { DeleteButton } from "@/components/delete-button";
import { EventForm } from "@/components/content/event-form";
import { updateEvent, deleteEvent, setRegistrationStatus } from "@/lib/actions/events";
import { formatDate } from "@/lib/utils";

export default async function EditEventPage({ params }: { params: Promise<{ id: string }> }) {
  await requirePermission("events", "view");
  const academyId = await getAcademyId();
  const { id } = await params;
  const event = await prisma.event.findFirst({ where: { id, academyId }, include: { registrations: { orderBy: { createdAt: "desc" } } } });
  if (!event) notFound();

  return (
    <div className="max-w-3xl">
      <PageHeader title={event.title} subtitle="Edit event & manage registrations" action={<DeleteButton action={deleteEvent.bind(null, id)} />} />
      <Card><EventForm action={updateEvent.bind(null, id)} event={event} submitLabel="Update Event" /></Card>

      <div className="mt-6">
        <SectionTitle>Registrations ({event.registrations.length})</SectionTitle>
        {event.registrations.length === 0 ? (
          <EmptyState title="No registrations yet" />
        ) : (
          <Table>
            <THead><TR><TH>Name</TH><TH>Phone</TH><TH>Age</TH><TH>Date</TH><TH>Status</TH><TH></TH></TR></THead>
            <tbody>
              {event.registrations.map((r) => (
                <TR key={r.id}>
                  <TD className="font-medium">{r.name}</TD>
                  <TD>{r.phone}</TD>
                  <TD>{r.age ?? "—"}</TD>
                  <TD>{formatDate(r.createdAt)}</TD>
                  <TD><StatusBadge status={r.status} /></TD>
                  <TD>
                    {r.status === "PENDING" && (
                      <form action={setRegistrationStatus.bind(null, id, r.id, "CONFIRMED")}><Button type="submit" size="sm">Confirm</Button></form>
                    )}
                  </TD>
                </TR>
              ))}
            </tbody>
          </Table>
        )}
      </div>
    </div>
  );
}

import Link from "next/link";
import { prisma, getAcademyId } from "@/lib/db";
import { requirePermission } from "@/lib/rbac";
import { PageHeader, Table, THead, TH, TR, TD, EmptyState, LinkButton, StatusBadge } from "@/components/ui";
import { formatDate } from "@/lib/utils";
import { EVENT_TYPE_LABELS, EVENT_STATUS_LABELS } from "@/lib/enums";

export const metadata = { title: "Events" };

export default async function AdminEventsPage() {
  await requirePermission("events", "view");
  const academyId = await getAcademyId();
  const events = await prisma.event.findMany({ where: { academyId }, orderBy: { startDate: "desc" }, include: { _count: { select: { registrations: true } } } });

  return (
    <div>
      <PageHeader title="Events" subtitle={`${events.length} events`} action={<LinkButton href="/admin/events/new">+ New Event</LinkButton>} />
      {events.length === 0 ? (
        <EmptyState title="No events yet" action={<LinkButton href="/admin/events/new" size="sm">+ New Event</LinkButton>} />
      ) : (
        <Table>
          <THead><TR><TH>Event</TH><TH>Type</TH><TH>Date</TH><TH>Registrations</TH><TH>Status</TH></TR></THead>
          <tbody>
            {events.map((e) => (
              <TR key={e.id}>
                <TD><Link href={`/admin/events/${e.id}`} className="font-medium hover:text-primary">{e.title}</Link></TD>
                <TD>{EVENT_TYPE_LABELS[e.type]}</TD>
                <TD>{formatDate(e.startDate)}</TD>
                <TD>{e._count.registrations}</TD>
                <TD><StatusBadge status={e.status} map={EVENT_STATUS_LABELS} /></TD>
              </TR>
            ))}
          </tbody>
        </Table>
      )}
    </div>
  );
}

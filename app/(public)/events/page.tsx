import Link from "next/link";
import { prisma, getAcademyId } from "@/lib/db";
import { PageHero } from "@/components/site/page-hero";
import { Card, EmptyState, Badge } from "@/components/ui";
import { formatDate, formatMoney } from "@/lib/utils";
import { EVENT_TYPE_LABELS, EVENT_STATUS_LABELS } from "@/lib/enums";

export const metadata = { title: "Events" };

export default async function EventsPage() {
  let events: any[] = [];
  try {
    const academyId = await getAcademyId();
    events = await prisma.event.findMany({ where: { academyId, status: { notIn: ["CANCELLED"] } }, orderBy: { startDate: "asc" } });
  } catch {}

  return (
    <>
      <PageHero title="Events" subtitle="Camps, trials, tournaments and workshops at our academy." />
      <section className="mx-auto max-w-6xl px-4 py-12">
        {events.length === 0 ? (
          <EmptyState title="No events scheduled" hint="Check back soon for upcoming camps and trials." />
        ) : (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {events.map((e) => (
              <Card key={e.id}>
                <div className="flex items-center justify-between">
                  <Badge tone="blue">{EVENT_TYPE_LABELS[e.type]}</Badge>
                  <Badge tone={e.status === "OPEN" ? "green" : "gray"}>{EVENT_STATUS_LABELS[e.status]}</Badge>
                </div>
                <Link href={`/events/${e.slug}`} className="mt-3 block text-lg font-semibold hover:text-primary">{e.title}</Link>
                <p className="mt-1 text-sm text-muted">{formatDate(e.startDate)} · {e.venue ?? "TBA"}</p>
                <p className="mt-2 text-sm font-medium">{e.feeMinor > 0 ? formatMoney(e.feeMinor) : "Free"}</p>
              </Card>
            ))}
          </div>
        )}
      </section>
    </>
  );
}

export const dynamic = "force-dynamic";

import { notFound } from "next/navigation";
import { prisma, getAcademyId } from "@/lib/db";
import { PageHero } from "@/components/site/page-hero";
import { Card, Badge } from "@/components/ui";
import { EventRegisterForm } from "@/components/site/event-register-form";
import { EventJsonLd } from "@/components/seo/json-ld";
import { buildMetadata, siteUrl } from "@/lib/seo";
import { formatDate, formatMoney } from "@/lib/utils";
import { EVENT_TYPE_LABELS, EVENT_STATUS_LABELS } from "@/lib/enums";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  try {
    const academyId = await getAcademyId();
    const event = await prisma.event.findFirst({ where: { slug, academyId } });
    if (event) return buildMetadata({ title: event.title, description: event.description ?? undefined, ogImage: event.coverUrl, path: `/events/${slug}` });
  } catch {}
  return buildMetadata({ title: "Event", path: `/events/${slug}` });
}

export default async function EventDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const academyId = await getAcademyId();
  const { slug } = await params;
  const event = await prisma.event.findFirst({ where: { slug, academyId } });
  if (!event) notFound();

  const open = event.status === "OPEN" || event.status === "UPCOMING";

  return (
    <>
      <EventJsonLd name={event.title} description={event.description} startDate={event.startDate.toISOString()} endDate={event.endDate?.toISOString()} location={event.venue} url={`${siteUrl()}/events/${slug}`} />
      <PageHero title={event.title} subtitle={`${EVENT_TYPE_LABELS[event.type]} · ${formatDate(event.startDate)}`} />
      <section className="mx-auto grid max-w-6xl gap-8 px-4 py-12 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <div className="mb-4 flex flex-wrap gap-2">
            <Badge tone="blue">{EVENT_TYPE_LABELS[event.type]}</Badge>
            <Badge tone={open ? "green" : "gray"}>{EVENT_STATUS_LABELS[event.status]}</Badge>
            <Badge tone="amber">{event.feeMinor > 0 ? formatMoney(event.feeMinor) : "Free"}</Badge>
          </div>
          <p className="whitespace-pre-line leading-relaxed text-muted">{event.description}</p>
          <div className="mt-6 grid gap-3 sm:grid-cols-2">
            <Card><p className="text-xs uppercase text-muted">Date</p><p className="font-medium">{formatDate(event.startDate)}{event.endDate ? ` – ${formatDate(event.endDate)}` : ""}</p></Card>
            <Card><p className="text-xs uppercase text-muted">Venue</p><p className="font-medium">{event.venue ?? "TBA"}</p></Card>
            {event.regEnd && <Card><p className="text-xs uppercase text-muted">Register by</p><p className="font-medium">{formatDate(event.regEnd)}</p></Card>}
            {event.capacity && <Card><p className="text-xs uppercase text-muted">Capacity</p><p className="font-medium">{event.capacity} seats</p></Card>}
          </div>
          {event.resultText && <Card className="mt-4"><p className="text-xs uppercase text-muted">Result</p><p className="font-medium">{event.resultText}</p></Card>}
        </div>
        <div>
          <h2 className="mb-3 text-lg font-semibold">Register</h2>
          {open ? <Card><EventRegisterForm eventId={event.id} /></Card> : <Card><p className="text-sm text-muted">Registration is closed for this event.</p></Card>}
        </div>
      </section>
    </>
  );
}

import { prisma, getAcademyId } from "@/lib/db";
import { siteUrl } from "@/lib/seo";

function Script({ data }: { data: unknown }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data) }} />;
}

/** Organization + SportsOrganization — render once on the home page. */
export async function OrganizationJsonLd() {
  let academy: { name: string; tagline: string | null; logoUrl: string | null; phone: string | null; email: string | null; address: string | null; city: string | null; state: string | null } | null = null;
  try {
    const id = await getAcademyId();
    academy = await prisma.academy.findUnique({ where: { id }, select: { name: true, tagline: true, logoUrl: true, phone: true, email: true, address: true, city: true, state: true } });
  } catch {}
  if (!academy) return null;
  const base = siteUrl();

  return (
    <Script
      data={{
        "@context": "https://schema.org",
        "@type": "SportsOrganization",
        name: academy.name,
        description: academy.tagline ?? undefined,
        url: base,
        logo: academy.logoUrl ?? undefined,
        telephone: academy.phone ?? undefined,
        email: academy.email ?? undefined,
        sport: "Cricket",
        address: academy.address ? { "@type": "PostalAddress", streetAddress: academy.address, addressLocality: academy.city ?? undefined, addressRegion: academy.state ?? undefined } : undefined,
      }}
    />
  );
}

export function ArticleJsonLd({ title, description, datePublished, image, url, author }: { title: string; description?: string | null; datePublished?: string | null; image?: string | null; url: string; author?: string | null }) {
  return (
    <Script data={{ "@context": "https://schema.org", "@type": "NewsArticle", headline: title, description: description ?? undefined, datePublished: datePublished ?? undefined, image: image ?? undefined, url, author: author ? { "@type": "Person", name: author } : undefined }} />
  );
}

export function EventJsonLd({ name, description, startDate, endDate, location, url }: { name: string; description?: string | null; startDate: string; endDate?: string | null; location?: string | null; url: string }) {
  return (
    <Script data={{ "@context": "https://schema.org", "@type": "SportsEvent", name, description: description ?? undefined, startDate, endDate: endDate ?? undefined, url, eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode", location: location ? { "@type": "Place", name: location } : undefined }} />
  );
}

export function FaqJsonLd({ items }: { items: { q: string; a: string }[] }) {
  return (
    <Script data={{ "@context": "https://schema.org", "@type": "FAQPage", mainEntity: items.map((it) => ({ "@type": "Question", name: it.q, acceptedAnswer: { "@type": "Answer", text: it.a } })) }} />
  );
}

export function BreadcrumbJsonLd({ items }: { items: { name: string; url: string }[] }) {
  return (
    <Script data={{ "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: items.map((it, i) => ({ "@type": "ListItem", position: i + 1, name: it.name, item: it.url })) }} />
  );
}

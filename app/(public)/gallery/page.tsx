import Link from "next/link";
import { prisma, getAcademyId } from "@/lib/db";
import { PageHero } from "@/components/site/page-hero";
import { EmptyState } from "@/components/ui";

export const metadata = { title: "Gallery" };

export default async function GalleryPage() {
  let albums: any[] = [];
  try {
    const academyId = await getAcademyId();
    albums = await prisma.galleryAlbum.findMany({ where: { academyId }, include: { items: { take: 1 }, _count: { select: { items: true } } }, orderBy: { createdAt: "desc" } });
  } catch {}

  return (
    <>
      <PageHero title="Gallery" subtitle="Moments from matches, practice and events." />
      <section className="mx-auto max-w-6xl px-4 py-12">
        {albums.length === 0 ? (
          <EmptyState title="No albums yet" />
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {albums.map((a) => (
              <Link key={a.id} href={`/gallery/${a.slug}`} className="group overflow-hidden rounded-xl border border-line bg-surface shadow-sm transition hover:shadow-md">
                <div className="aspect-video overflow-hidden bg-surface-2">
                  {(a.coverUrl || a.items[0]?.url) && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={a.coverUrl || a.items[0].url} alt={a.title} className="h-full w-full object-cover transition group-hover:scale-105" />
                  )}
                </div>
                <div className="p-4">
                  <h3 className="font-semibold">{a.title}</h3>
                  <p className="text-xs text-muted">{a._count.items} photos</p>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>
    </>
  );
}

export const dynamic = "force-dynamic";

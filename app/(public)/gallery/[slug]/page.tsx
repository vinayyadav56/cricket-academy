import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma, getAcademyId } from "@/lib/db";
import { PageHero } from "@/components/site/page-hero";

export default async function AlbumPage({ params }: { params: Promise<{ slug: string }> }) {
  const academyId = await getAcademyId();
  const { slug } = await params;
  const album = await prisma.galleryAlbum.findFirst({ where: { slug, academyId }, include: { items: { orderBy: { sortOrder: "asc" } } } });
  if (!album) notFound();

  return (
    <>
      <PageHero title={album.title} subtitle={`${album.items.length} photos`} />
      <section className="mx-auto max-w-6xl px-4 py-12">
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {album.items.map((item) => (
            // eslint-disable-next-line @next/next/no-img-element
            <img key={item.id} src={item.url} alt={item.caption ?? ""} className="aspect-square w-full rounded-lg object-cover" />
          ))}
        </div>
        <Link href="/gallery" className="mt-8 inline-block text-sm text-primary">← All albums</Link>
      </section>
    </>
  );
}

import { notFound } from "next/navigation";
import { prisma, getAcademyId } from "@/lib/db";
import { requirePermission } from "@/lib/rbac";
import { PageHeader, EmptyState } from "@/components/ui";
import { DeleteButton } from "@/components/delete-button";
import { GalleryUploader } from "@/components/content/gallery-uploader";
import { deleteAlbum, deleteGalleryItem } from "@/lib/actions/events";

export default async function AlbumDetailPage({ params }: { params: Promise<{ id: string }> }) {
  await requirePermission("gallery", "view");
  const academyId = await getAcademyId();
  const { id } = await params;
  const album = await prisma.galleryAlbum.findFirst({ where: { id, academyId }, include: { items: { orderBy: { sortOrder: "asc" } } } });
  if (!album) notFound();

  return (
    <div>
      <PageHeader title={album.title} subtitle={`${album.items.length} photos`} action={
        <>
          <GalleryUploader albumId={id} />
          <DeleteButton action={deleteAlbum.bind(null, id)} iconOnly />
        </>
      } />
      {album.items.length === 0 ? (
        <EmptyState title="No photos yet" hint="Upload photos using the button above." />
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {album.items.map((item) => (
            <div key={item.id} className="group relative">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={item.url} alt={item.caption ?? ""} className="aspect-square w-full rounded-lg object-cover" />
              <div className="absolute right-1 top-1 opacity-0 transition group-hover:opacity-100">
                <DeleteButton action={deleteGalleryItem.bind(null, id, item.id)} iconOnly confirmText="Remove this photo?" />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

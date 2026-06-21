import Link from "next/link";
import { prisma, getAcademyId } from "@/lib/db";
import { requirePermission } from "@/lib/rbac";
import { PageHeader, Card, SectionTitle, EmptyState } from "@/components/ui";
import { SubmitButton } from "@/components/form";
import { createAlbum } from "@/lib/actions/events";

export const metadata = { title: "Gallery" };

export default async function AdminGalleryPage() {
  await requirePermission("gallery", "view");
  const academyId = await getAcademyId();
  const albums = await prisma.galleryAlbum.findMany({ where: { academyId }, include: { _count: { select: { items: true } } }, orderBy: { createdAt: "desc" } });

  return (
    <div>
      <PageHeader title="Gallery" subtitle={`${albums.length} albums`} />
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          {albums.length === 0 ? <EmptyState title="No albums yet" /> : (
            <div className="grid gap-4 sm:grid-cols-2">
              {albums.map((a) => (
                <Link key={a.id} href={`/admin/gallery/${a.id}`}>
                  <Card>
                    <div className="aspect-video overflow-hidden rounded-lg bg-surface-2">
                      {a.coverUrl && (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={a.coverUrl} alt="" className="h-full w-full object-cover" />
                      )}
                    </div>
                    <p className="mt-2 font-medium">{a.title}</p>
                    <p className="text-xs text-muted">{a._count.items} photos</p>
                  </Card>
                </Link>
              ))}
            </div>
          )}
        </div>
        <Card>
          <SectionTitle>New Album</SectionTitle>
          <form action={createAlbum} className="space-y-3">
            <div><label className="lbl">Title</label><input name="title" required className="field" /></div>
            <div><label className="lbl">Category</label>
              <select name="category" className="field">{["GENERAL", "MATCH", "PRACTICE", "EVENT", "COACH", "PLAYER"].map((c) => <option key={c}>{c}</option>)}</select>
            </div>
            <SubmitButton>Create Album</SubmitButton>
          </form>
        </Card>
      </div>
    </div>
  );
}

import { prisma, getAcademyId } from "@/lib/db";
import { requirePermission } from "@/lib/rbac";
import { PageHeader, EmptyState } from "@/components/ui";
import { formatDate } from "@/lib/utils";

export const metadata = { title: "Media" };

export default async function MediaPage() {
  await requirePermission("media", "view");
  const academyId = await getAcademyId();
  const media = await prisma.media.findMany({ where: { academyId }, orderBy: { createdAt: "desc" }, take: 100 });

  return (
    <div>
      <PageHeader title="Media Library" subtitle={`${media.length} files`} />
      {media.length === 0 ? (
        <EmptyState title="No media uploaded yet" hint="Files uploaded across the app appear here." />
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-6">
          {media.map((m) => (
            <a key={m.id} href={m.url} target="_blank" rel="noreferrer" className="overflow-hidden rounded-lg border border-line bg-surface">
              {m.kind === "IMAGE" || m.kind === "SVG" ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={m.url} alt={m.alt ?? ""} className="aspect-square w-full object-cover" />
              ) : (
                <div className="flex aspect-square items-center justify-center bg-surface-2 text-xs text-muted">{m.kind}</div>
              )}
              <p className="truncate p-1 text-[10px] text-muted">{formatDate(m.createdAt)}</p>
            </a>
          ))}
        </div>
      )}
    </div>
  );
}

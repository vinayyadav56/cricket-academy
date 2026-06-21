import { prisma, getAcademyId } from "@/lib/db";
import { requirePermission } from "@/lib/rbac";
import { PageHeader, Card, SectionTitle, EmptyState, Badge } from "@/components/ui";
import { DeleteButton } from "@/components/delete-button";
import { BannerForm } from "@/components/content/quick-forms";
import { createBanner, deleteBanner } from "@/lib/actions/content";

export const metadata = { title: "Banners" };

export default async function BannersPage() {
  await requirePermission("banners", "view");
  const academyId = await getAcademyId();
  const banners = await prisma.banner.findMany({ where: { academyId }, orderBy: { sortOrder: "asc" } });

  return (
    <div>
      <PageHeader title="Banners & Sliders" subtitle="Homepage hero and announcement bar" />
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-3">
          {banners.length === 0 ? <EmptyState title="No banners" /> : banners.map((b) => (
            <Card key={b.id}>
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  {b.imageUrl && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={b.imageUrl} alt="" className="h-12 w-20 rounded object-cover" />
                  )}
                  <div>
                    <div className="flex items-center gap-2"><Badge tone="blue">{b.placement}</Badge>{b.active ? <Badge tone="green">Active</Badge> : <Badge tone="gray">Off</Badge>}</div>
                    <p className="mt-1 font-medium">{b.title ?? "(no title)"}</p>
                    <p className="text-xs text-muted">{b.subtitle}</p>
                  </div>
                </div>
                <DeleteButton action={deleteBanner.bind(null, b.id)} iconOnly />
              </div>
            </Card>
          ))}
        </div>
        <Card><SectionTitle>New Banner</SectionTitle><BannerForm action={createBanner} /></Card>
      </div>
    </div>
  );
}

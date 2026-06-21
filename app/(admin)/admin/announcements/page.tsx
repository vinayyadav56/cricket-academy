import { prisma, getAcademyId } from "@/lib/db";
import { requirePermission } from "@/lib/rbac";
import { PageHeader, Card, SectionTitle, EmptyState, Badge } from "@/components/ui";
import { DeleteButton } from "@/components/delete-button";
import { AnnouncementForm } from "@/components/content/quick-forms";
import { deleteAnnouncement } from "@/lib/actions/content";
import { formatDate } from "@/lib/utils";

export const metadata = { title: "Announcements" };

export default async function AnnouncementsPage() {
  await requirePermission("announcements", "view");
  const academyId = await getAcademyId();
  const items = await prisma.announcement.findMany({ where: { academyId }, orderBy: [{ pinned: "desc" }, { createdAt: "desc" }] });

  return (
    <div>
      <PageHeader title="Announcements" subtitle={`${items.length} announcements`} />
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-3">
          {items.length === 0 ? <EmptyState title="No announcements" /> : items.map((a) => (
            <Card key={a.id}>
              <div className="flex items-start justify-between">
                <div>
                  <div className="flex items-center gap-2">
                    {a.pinned && <Badge tone="amber">Pinned</Badge>}
                    <Badge tone="blue">{a.audience}</Badge>
                    <h3 className="font-semibold">{a.title}</h3>
                  </div>
                  <p className="mt-1 text-sm text-muted">{a.body}</p>
                  <p className="mt-2 text-xs text-muted">{formatDate(a.createdAt)}</p>
                </div>
                <DeleteButton action={deleteAnnouncement.bind(null, a.id)} iconOnly />
              </div>
            </Card>
          ))}
        </div>
        <Card><SectionTitle>New Announcement</SectionTitle><AnnouncementForm /></Card>
      </div>
    </div>
  );
}

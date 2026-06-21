import { prisma, getAcademyId } from "@/lib/db";
import { requireRole } from "@/lib/rbac";
import { PageHeader, Card, EmptyState, Badge } from "@/components/ui";
import { formatDate } from "@/lib/utils";

export const metadata = { title: "Announcements" };

export default async function ParentAnnouncementsPage() {
  await requireRole("PARENT", "SUPER_ADMIN");
  const academyId = await getAcademyId();
  const items = await prisma.announcement.findMany({
    where: { academyId, audience: { in: ["ALL", "PARENTS"] } },
    orderBy: [{ pinned: "desc" }, { createdAt: "desc" }],
  });

  return (
    <div className="max-w-2xl">
      <PageHeader title="Announcements" />
      {items.length === 0 ? (
        <EmptyState title="No announcements" />
      ) : (
        <div className="space-y-3">
          {items.map((a) => (
            <Card key={a.id}>
              <div className="flex items-center gap-2">
                {a.pinned && <Badge tone="amber">Pinned</Badge>}
                <h3 className="font-semibold">{a.title}</h3>
              </div>
              <p className="mt-1 text-sm text-muted">{a.body}</p>
              <p className="mt-2 text-xs text-muted">{formatDate(a.createdAt)}</p>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

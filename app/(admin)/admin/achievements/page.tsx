import { prisma, getAcademyId } from "@/lib/db";
import { requirePermission } from "@/lib/rbac";
import { PageHeader, Card, SectionTitle, EmptyState, Badge } from "@/components/ui";
import { SubmitButton } from "@/components/form";
import { DeleteButton } from "@/components/delete-button";
import { createAchievement, deleteAchievement } from "@/lib/actions/marketing";

export const metadata = { title: "Achievements" };

export default async function AchievementsPage() {
  await requirePermission("achievements", "view");
  const academyId = await getAcademyId();
  const items = await prisma.achievement.findMany({ where: { academyId }, orderBy: [{ year: "desc" }, { sortOrder: "asc" }] });

  return (
    <div>
      <PageHeader title="Academy Achievements" subtitle={`${items.length} achievements`} />
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-3">
          {items.length === 0 ? <EmptyState title="No achievements yet" /> : items.map((a) => (
            <Card key={a.id}>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="font-medium">🏆 {a.title}{a.year ? ` (${a.year})` : ""}</p>
                  {a.level && <Badge tone="purple">{a.level}</Badge>}
                  {a.description && <p className="mt-1 text-sm text-muted">{a.description}</p>}
                </div>
                <DeleteButton action={deleteAchievement.bind(null, a.id)} iconOnly />
              </div>
            </Card>
          ))}
        </div>
        <Card>
          <SectionTitle>New Achievement</SectionTitle>
          <form action={createAchievement} className="space-y-3">
            <div><label className="lbl">Title</label><input name="title" required className="field" placeholder="District Champions" /></div>
            <div><label className="lbl">Year</label><input type="number" name="year" className="field" placeholder="2026" /></div>
            <div><label className="lbl">Level</label><select name="level" className="field"><option value="">—</option><option>ACADEMY</option><option>DISTRICT</option><option>STATE</option><option>NATIONAL</option></select></div>
            <div><label className="lbl">Description</label><textarea name="description" rows={2} className="field" /></div>
            <SubmitButton>Add Achievement</SubmitButton>
          </form>
        </Card>
      </div>
    </div>
  );
}

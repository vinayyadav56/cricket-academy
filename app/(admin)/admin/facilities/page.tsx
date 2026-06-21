import { prisma, getAcademyId } from "@/lib/db";
import { requirePermission } from "@/lib/rbac";
import { PageHeader, Card, SectionTitle, EmptyState } from "@/components/ui";
import { SubmitButton } from "@/components/form";
import { DeleteButton } from "@/components/delete-button";
import { createFacility, deleteFacility } from "@/lib/actions/marketing";

export const metadata = { title: "Facilities" };

export default async function FacilitiesPage() {
  await requirePermission("facilities", "view");
  const academyId = await getAcademyId();
  const items = await prisma.facility.findMany({ where: { academyId }, orderBy: { sortOrder: "asc" } });

  return (
    <div>
      <PageHeader title="Facilities" subtitle={`${items.length} facilities`} />
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-3">
          {items.length === 0 ? <EmptyState title="No facilities yet" /> : items.map((f) => (
            <Card key={f.id}>
              <div className="flex items-start justify-between gap-3">
                <div><p className="font-medium">{f.icon} {f.name}</p><p className="text-sm text-muted">{f.description}</p></div>
                <DeleteButton action={deleteFacility.bind(null, f.id)} iconOnly />
              </div>
            </Card>
          ))}
        </div>
        <Card>
          <SectionTitle>New Facility</SectionTitle>
          <form action={createFacility} className="space-y-3">
            <div><label className="lbl">Name</label><input name="name" required className="field" placeholder="Turf Nets" /></div>
            <div><label className="lbl">Icon (emoji)</label><input name="icon" className="field" placeholder="🏟️" /></div>
            <div><label className="lbl">Description</label><textarea name="description" rows={2} className="field" /></div>
            <div><label className="lbl">Image URL</label><input name="imageUrl" className="field" /></div>
            <SubmitButton>Add Facility</SubmitButton>
          </form>
        </Card>
      </div>
    </div>
  );
}

import { prisma, getAcademyId } from "@/lib/db";
import { requirePermission } from "@/lib/rbac";
import { PageHeader, Card, SectionTitle, EmptyState, Badge } from "@/components/ui";
import { SubmitButton } from "@/components/form";
import { DeleteButton } from "@/components/delete-button";
import { createSponsor, deleteSponsor } from "@/lib/actions/marketing";

export const metadata = { title: "Sponsors" };

export default async function SponsorsPage() {
  await requirePermission("sponsors", "view");
  const academyId = await getAcademyId();
  const items = await prisma.sponsor.findMany({ where: { academyId }, orderBy: { sortOrder: "asc" } });

  return (
    <div>
      <PageHeader title="Sponsors & Partners" subtitle={`${items.length} sponsors`} />
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-3">
          {items.length === 0 ? <EmptyState title="No sponsors yet" /> : items.map((s) => (
            <Card key={s.id}>
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  {s.logoUrl && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={s.logoUrl} alt={s.name} className="h-10 w-20 rounded object-contain" />
                  )}
                  <div><p className="font-medium">{s.name}</p>{s.tier && <Badge tone="amber">{s.tier}</Badge>}</div>
                </div>
                <DeleteButton action={deleteSponsor.bind(null, s.id)} iconOnly />
              </div>
            </Card>
          ))}
        </div>
        <Card>
          <SectionTitle>New Sponsor</SectionTitle>
          <form action={createSponsor} className="space-y-3">
            <div><label className="lbl">Name</label><input name="name" required className="field" /></div>
            <div><label className="lbl">Logo URL</label><input name="logoUrl" className="field" /></div>
            <div><label className="lbl">Website</label><input name="websiteUrl" className="field" placeholder="https://" /></div>
            <div><label className="lbl">Tier</label><select name="tier" className="field"><option value="">—</option><option>PLATINUM</option><option>GOLD</option><option>SILVER</option><option>PARTNER</option></select></div>
            <SubmitButton>Add Sponsor</SubmitButton>
          </form>
        </Card>
      </div>
    </div>
  );
}

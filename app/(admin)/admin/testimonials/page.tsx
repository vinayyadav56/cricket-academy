import { prisma, getAcademyId } from "@/lib/db";
import { requirePermission } from "@/lib/rbac";
import { PageHeader, Card, SectionTitle, EmptyState } from "@/components/ui";
import { SubmitButton } from "@/components/form";
import { DeleteButton } from "@/components/delete-button";
import { createTestimonial, deleteTestimonial } from "@/lib/actions/marketing";

export const metadata = { title: "Testimonials" };

export default async function TestimonialsPage() {
  await requirePermission("testimonials", "view");
  const academyId = await getAcademyId();
  const items = await prisma.testimonial.findMany({ where: { academyId }, orderBy: { sortOrder: "asc" } });

  return (
    <div>
      <PageHeader title="Testimonials" subtitle={`${items.length} testimonials`} />
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-3">
          {items.length === 0 ? <EmptyState title="No testimonials yet" /> : items.map((t) => (
            <Card key={t.id}>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-sm italic">“{t.quote}”</p>
                  <p className="mt-1 text-xs font-medium">{t.authorName} · {t.role ?? "—"} · {"★".repeat(t.rating ?? 5)}</p>
                </div>
                <DeleteButton action={deleteTestimonial.bind(null, t.id)} iconOnly />
              </div>
            </Card>
          ))}
        </div>
        <Card>
          <SectionTitle>New Testimonial</SectionTitle>
          <form action={createTestimonial} className="space-y-3">
            <div><label className="lbl">Author</label><input name="authorName" required className="field" /></div>
            <div><label className="lbl">Role</label><input name="role" className="field" placeholder="Parent / Player / Sponsor" /></div>
            <div><label className="lbl">Quote</label><textarea name="quote" required rows={3} className="field" /></div>
            <div><label className="lbl">Rating (1-5)</label><input type="number" name="rating" min="1" max="5" defaultValue={5} className="field" /></div>
            <div><label className="lbl">Photo URL</label><input name="photoUrl" className="field" /></div>
            <SubmitButton>Add Testimonial</SubmitButton>
          </form>
        </Card>
      </div>
    </div>
  );
}

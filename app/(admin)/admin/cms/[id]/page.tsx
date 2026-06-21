import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma, getAcademyId } from "@/lib/db";
import { requirePermission } from "@/lib/rbac";
import { PageHeader, Card, SectionTitle, EmptyState } from "@/components/ui";
import { SubmitButton } from "@/components/form";
import { DeleteButton } from "@/components/delete-button";
import { updatePage, deletePage, addRichTextBlock, deleteBlock } from "@/lib/actions/cms";
import { CONTENT_STATUSES } from "@/lib/enums";

export default async function CmsEditPage({ params }: { params: Promise<{ id: string }> }) {
  await requirePermission("cms", "view");
  const academyId = await getAcademyId();
  const { id } = await params;
  const page = await prisma.cmsPage.findFirst({ where: { id, academyId }, include: { blocks: { orderBy: { sortOrder: "asc" } } } });
  if (!page) notFound();

  return (
    <div className="max-w-3xl">
      <PageHeader title={page.title} subtitle={`/${page.slug}`} action={
        <>
          <Link href={`/${page.slug}`} target="_blank" className="rounded-lg border border-line px-3 py-2 text-sm hover:bg-surface-2">View</Link>
          <DeleteButton action={deletePage.bind(null, id)} iconOnly />
        </>
      } />

      <Card>
        <SectionTitle>Page Settings</SectionTitle>
        <form action={updatePage.bind(null, id)} className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <div><label className="lbl">Title</label><input name="title" defaultValue={page.title} className="field" /></div>
            <div><label className="lbl">Status</label><select name="status" defaultValue={page.status} className="field">{CONTENT_STATUSES.map((s) => <option key={s}>{s}</option>)}</select></div>
            <div><label className="lbl">SEO Title</label><input name="seoTitle" defaultValue={page.seoTitle ?? ""} className="field" /></div>
            <div><label className="lbl">SEO Description</label><input name="seoDescription" defaultValue={page.seoDescription ?? ""} className="field" /></div>
          </div>
          <SubmitButton>Save Settings</SubmitButton>
        </form>
      </Card>

      <div className="mt-6">
        <Card>
          <SectionTitle>Content Blocks</SectionTitle>
          <div className="space-y-2">
            {page.blocks.length === 0 ? <EmptyState title="No blocks yet" /> : page.blocks.map((b) => (
              <div key={b.id} className="flex items-start justify-between gap-3 rounded-lg border border-line p-3">
                <div><p className="text-xs font-semibold uppercase text-muted">{b.type}</p><p className="text-sm">{(b.data as any)?.text ?? JSON.stringify(b.data)}</p></div>
                <DeleteButton action={deleteBlock.bind(null, id, b.id)} iconOnly />
              </div>
            ))}
          </div>
          <form action={addRichTextBlock.bind(null, id)} className="mt-4 space-y-2">
            <label className="lbl">Add a text block</label>
            <textarea name="text" rows={3} className="field" placeholder="Write content…" />
            <SubmitButton>Add Block</SubmitButton>
          </form>
        </Card>
      </div>
    </div>
  );
}

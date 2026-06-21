import Link from "next/link";
import { prisma, getAcademyId } from "@/lib/db";
import { requirePermission } from "@/lib/rbac";
import { PageHeader, Card, SectionTitle, Table, THead, TH, TR, TD, EmptyState, StatusBadge } from "@/components/ui";
import { SubmitButton } from "@/components/form";
import { createPage } from "@/lib/actions/cms";

export const metadata = { title: "Pages" };

export default async function CmsPagesPage() {
  await requirePermission("cms", "view");
  const academyId = await getAcademyId();
  const pages = await prisma.cmsPage.findMany({ where: { academyId }, orderBy: { updatedAt: "desc" } });

  return (
    <div>
      <PageHeader title="Website Pages" subtitle="Custom pages rendered at /your-slug" />
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          {pages.length === 0 ? <EmptyState title="No custom pages yet" /> : (
            <Table>
              <THead><TR><TH>Title</TH><TH>Slug</TH><TH>Status</TH></TR></THead>
              <tbody>
                {pages.map((p) => (
                  <TR key={p.id}>
                    <TD><Link href={`/admin/cms/${p.id}`} className="font-medium hover:text-primary">{p.title}</Link></TD>
                    <TD className="text-muted">/{p.slug}</TD>
                    <TD><StatusBadge status={p.status} /></TD>
                  </TR>
                ))}
              </tbody>
            </Table>
          )}
        </div>
        <Card>
          <SectionTitle>New Page</SectionTitle>
          <form action={createPage} className="space-y-3">
            <div><label className="lbl">Page Title</label><input name="title" required className="field" placeholder="Facilities" /></div>
            <SubmitButton>Create Page</SubmitButton>
          </form>
        </Card>
      </div>
    </div>
  );
}

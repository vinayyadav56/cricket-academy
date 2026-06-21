import { prisma, getAcademyId } from "@/lib/db";
import { requirePermission } from "@/lib/rbac";
import { PageHeader, Table, THead, TH, TR, TD, EmptyState } from "@/components/ui";
import { InquiryStatusSelect } from "@/components/content/inquiry-status";
import { formatDate } from "@/lib/utils";

export const metadata = { title: "Inquiries" };

export default async function InquiriesPage() {
  await requirePermission("inquiries", "view");
  const academyId = await getAcademyId();
  const inquiries = await prisma.inquiry.findMany({ where: { academyId }, orderBy: { createdAt: "desc" } });

  return (
    <div>
      <PageHeader title="Inquiries & Leads" subtitle={`${inquiries.length} inquiries`} />
      {inquiries.length === 0 ? (
        <EmptyState title="No inquiries yet" hint="Inquiries from the public contact form appear here." />
      ) : (
        <Table>
          <THead><TR><TH>Name</TH><TH>Contact</TH><TH>Message</TH><TH>Date</TH><TH>Status</TH></TR></THead>
          <tbody>
            {inquiries.map((q) => (
              <TR key={q.id}>
                <TD className="font-medium">{q.name}</TD>
                <TD className="text-sm">{q.phone}<br /><span className="text-muted">{q.email}</span></TD>
                <TD className="max-w-xs text-sm text-muted">{q.subject ? <strong>{q.subject}: </strong> : ""}{q.message}</TD>
                <TD>{formatDate(q.createdAt)}</TD>
                <TD><InquiryStatusSelect id={q.id} status={q.status} /></TD>
              </TR>
            ))}
          </tbody>
        </Table>
      )}
    </div>
  );
}

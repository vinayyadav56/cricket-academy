import Link from "next/link";
import { Prisma } from "@prisma/client";
import { prisma, getAcademyId } from "@/lib/db";
import { requirePermission } from "@/lib/rbac";
import { PageHeader, Table, THead, TH, TR, TD, EmptyState, StatCard, Badge } from "@/components/ui";
import { FilterSelect } from "@/components/list-toolbar";
import { InquiryStatusSelect } from "@/components/content/inquiry-status";
import { formatDate } from "@/lib/utils";

export const metadata = { title: "Leads" };

const SOURCE_LABELS: Record<string, string> = {
  WEBSITE_CONTACT: "Contact", JOIN_ACADEMY: "Join", FREE_TRIAL: "Free Trial", EVENT: "Event", REFERRAL: "Referral", WALK_IN: "Walk-in", OTHER: "Other",
};
const FUNNEL = ["NEW", "CONTACTED", "INTERESTED", "JOINED", "REJECTED"];

export default async function LeadsPage({ searchParams }: { searchParams: Promise<{ status?: string; source?: string }> }) {
  await requirePermission("inquiries", "view");
  const academyId = await getAcademyId();
  const sp = await searchParams;

  const where: Prisma.InquiryWhereInput = { academyId };
  if (sp.status) where.status = sp.status as never;
  if (sp.source) where.source = sp.source as never;

  const [leads, counts, users] = await Promise.all([
    prisma.inquiry.findMany({ where, orderBy: { createdAt: "desc" }, take: 200 }),
    prisma.inquiry.groupBy({ by: ["status"], where: { academyId }, _count: true }),
    prisma.user.findMany({ where: { academyId, role: { in: ["SUPER_ADMIN", "EMPLOYEE", "COACH"] } }, select: { id: true, name: true } }),
  ]);
  const countOf = (s: string) => counts.find((c) => c.status === s)?._count ?? 0;
  const nameOf = (id: string | null) => (id ? users.find((u) => u.id === id)?.name ?? "—" : "—");

  return (
    <div>
      <PageHeader title="Leads & Inquiries" subtitle={`${leads.length} shown`} />

      <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-5">
        {FUNNEL.map((s) => <StatCard key={s} label={s} value={countOf(s)} />)}
      </div>

      <div className="mb-4 flex flex-wrap gap-2">
        <FilterSelect paramKey="status" allLabel="All statuses" options={FUNNEL.map((s) => ({ value: s, label: s }))} />
        <FilterSelect paramKey="source" allLabel="All sources" options={Object.entries(SOURCE_LABELS).map(([v, label]) => ({ value: v, label }))} />
      </div>

      {leads.length === 0 ? (
        <EmptyState title="No leads yet" hint="Leads from public forms (contact, join, trial, events) appear here." />
      ) : (
        <Table>
          <THead><TR><TH>Name</TH><TH>Source</TH><TH>Program</TH><TH>Assigned</TH><TH>Date</TH><TH>Status</TH></TR></THead>
          <tbody>
            {leads.map((l) => (
              <TR key={l.id}>
                <TD><Link href={`/admin/inquiries/${l.id}`} className="font-medium hover:text-primary">{l.name}</Link><br /><span className="text-xs text-muted">{l.phone}</span></TD>
                <TD><Badge tone="blue">{SOURCE_LABELS[l.source] ?? l.source}</Badge></TD>
                <TD className="text-sm">{l.interestedProgram ?? "—"}</TD>
                <TD className="text-sm">{nameOf(l.assignedToId)}</TD>
                <TD>{formatDate(l.createdAt)}</TD>
                <TD><InquiryStatusSelect id={l.id} status={l.status} /></TD>
              </TR>
            ))}
          </tbody>
        </Table>
      )}
    </div>
  );
}

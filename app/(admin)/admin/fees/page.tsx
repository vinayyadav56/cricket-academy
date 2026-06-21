import Link from "next/link";
import { Prisma } from "@prisma/client";
import { prisma, getAcademyId } from "@/lib/db";
import { requirePermission } from "@/lib/rbac";
import { PageHeader, Table, THead, TH, TR, TD, EmptyState, StatusBadge, StatCard } from "@/components/ui";
import { SubmitButton } from "@/components/form";
import { FilterSelect } from "@/components/list-toolbar";
import { generateInvoices } from "@/lib/actions/fees";
import { formatMoney, formatDate } from "@/lib/utils";
import { INVOICE_STATUS_LABELS } from "@/lib/enums";

export const metadata = { title: "Fees & Invoices" };

export default async function FeesPage({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  await requirePermission("fees", "view");
  const academyId = await getAcademyId();
  const sp = await searchParams;

  const where: Prisma.FeeInvoiceWhereInput = { academyId };
  if (sp.status) where.status = sp.status as never;

  const now = new Date();
  const startOfDay = new Date(now); startOfDay.setHours(0, 0, 0, 0);
  const startOfWeek = new Date(startOfDay); startOfWeek.setDate(startOfDay.getDate() - ((startOfDay.getDay() + 6) % 7));
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  const startOfYear = new Date(now.getFullYear(), 0, 1);
  const paidWhere = { academyId, status: { in: ["PAID", "PARTIALLY_REFUNDED"] as never } };
  const collected = (since?: Date) =>
    prisma.payment.aggregate({ where: since ? { ...paidWhere, createdAt: { gte: since } } : paidWhere, _sum: { amountMinor: true, refundedMinor: true } });

  const [invoices, allTime, today, week, month, year, pending] = await Promise.all([
    prisma.feeInvoice.findMany({ where, orderBy: { createdAt: "desc" }, take: 100, include: { player: { select: { firstName: true, lastName: true } } } }),
    collected(), collected(startOfDay), collected(startOfWeek), collected(startOfMonth), collected(startOfYear),
    prisma.feeInvoice.aggregate({ where: { academyId, status: { in: ["PENDING", "PARTIAL", "OVERDUE"] } }, _sum: { totalMinor: true, paidMinor: true } }),
  ]);
  const net = (a: { _sum: { amountMinor: number | null; refundedMinor: number | null } }) => (a._sum.amountMinor ?? 0) - (a._sum.refundedMinor ?? 0);
  const due = (pending._sum.totalMinor ?? 0) - (pending._sum.paidMinor ?? 0);
  const agg = allTime;

  return (
    <div>
      <PageHeader
        title="Fees & Invoices"
        subtitle={`${invoices.length} invoices`}
        action={
          <>
            <Link href="/api/reports/fees/export?format=xlsx" className="rounded-lg border border-line px-3 py-2 text-sm hover:bg-surface-2">Export</Link>
            <form action={generateInvoices}><SubmitButton>Generate This Month</SubmitButton></form>
          </>
        }
      />

      <div className="mb-4 grid grid-cols-2 gap-4 sm:grid-cols-4">
        <StatCard label="Collected Today" value={formatMoney(net(today))} />
        <StatCard label="This Week" value={formatMoney(net(week))} />
        <StatCard label="This Month" value={formatMoney(net(month))} />
        <StatCard label="This Year" value={formatMoney(net(year))} />
      </div>
      <div className="mb-6 grid grid-cols-2 gap-4 sm:grid-cols-3">
        <StatCard label="Collected (all time)" value={formatMoney(net(agg))} />
        <StatCard label="Outstanding" value={formatMoney(due)} />
        <StatCard label="Invoices" value={invoices.length} />
      </div>

      <div className="mb-4">
        <FilterSelect paramKey="status" allLabel="All statuses" options={Object.entries(INVOICE_STATUS_LABELS).map(([v, label]) => ({ value: v, label }))} />
      </div>

      {invoices.length === 0 ? (
        <EmptyState title="No invoices yet" hint="Click ‘Generate This Month’ to create invoices for enrolled players." />
      ) : (
        <Table>
          <THead><TR><TH>Invoice</TH><TH>Player</TH><TH>Amount</TH><TH>Paid</TH><TH>Due</TH><TH>Status</TH></TR></THead>
          <tbody>
            {invoices.map((inv) => (
              <TR key={inv.id}>
                <TD><Link href={`/admin/fees/${inv.id}`} className="font-medium text-primary">{inv.invoiceNo}</Link></TD>
                <TD>{inv.player.firstName} {inv.player.lastName}</TD>
                <TD>{formatMoney(inv.totalMinor)}</TD>
                <TD>{formatMoney(inv.paidMinor)}</TD>
                <TD>{formatDate(inv.dueDate)}</TD>
                <TD><StatusBadge status={inv.status} map={INVOICE_STATUS_LABELS} /></TD>
              </TR>
            ))}
          </tbody>
        </Table>
      )}
    </div>
  );
}

import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma, getAcademyId } from "@/lib/db";
import { requirePermission } from "@/lib/rbac";
import { PageHeader, Card, SectionTitle, Table, THead, TH, TR, TD, StatusBadge, Button } from "@/components/ui";
import { recordPayment } from "@/lib/actions/fees";
import { formatMoney, formatDate, formatDateTime } from "@/lib/utils";
import { INVOICE_STATUS_LABELS, PAYMENT_METHODS, PAYMENT_METHOD_LABELS } from "@/lib/enums";

export default async function InvoiceDetailPage({ params }: { params: Promise<{ id: string }> }) {
  await requirePermission("fees", "view");
  const academyId = await getAcademyId();
  const { id } = await params;

  const inv = await prisma.feeInvoice.findFirst({
    where: { id, academyId },
    include: { player: { select: { firstName: true, lastName: true, registrationNo: true } }, lines: true, payments: { orderBy: { createdAt: "desc" } } },
  });
  if (!inv) notFound();
  const remaining = inv.totalMinor - inv.paidMinor;

  return (
    <div className="max-w-3xl">
      <PageHeader
        title={inv.invoiceNo}
        subtitle={`${inv.player.firstName} ${inv.player.lastName} · ${inv.player.registrationNo}`}
        action={
          <>
            <StatusBadge status={inv.status} map={INVOICE_STATUS_LABELS} />
            <Link href={`/api/invoices/${inv.id}/pdf`} target="_blank" className="rounded-lg border border-line px-3 py-2 text-sm hover:bg-surface-2">Download PDF</Link>
          </>
        }
      />

      <Card>
        <div className="flex justify-between text-sm">
          <div><p className="text-muted">Issued</p><p className="font-medium">{formatDate(inv.issueDate)}</p></div>
          <div><p className="text-muted">Due</p><p className="font-medium">{formatDate(inv.dueDate)}</p></div>
          <div><p className="text-muted">Total</p><p className="font-medium">{formatMoney(inv.totalMinor)}</p></div>
          <div><p className="text-muted">Paid</p><p className="font-medium">{formatMoney(inv.paidMinor)}</p></div>
        </div>
        <div className="mt-4">
          <Table>
            <THead><TR><TH>Description</TH><TH>Qty</TH><TH>Unit</TH><TH>Total</TH></TR></THead>
            <tbody>
              {inv.lines.map((l) => (
                <TR key={l.id}><TD>{l.description}</TD><TD>{l.qty}</TD><TD>{formatMoney(l.unitPriceMinor)}</TD><TD>{formatMoney(l.lineTotalMinor)}</TD></TR>
              ))}
            </tbody>
          </Table>
        </div>
      </Card>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        {remaining > 0 && (
          <Card>
            <SectionTitle>Record Payment</SectionTitle>
            <form action={recordPayment.bind(null, id)} className="space-y-3">
              <div>
                <label className="lbl">Amount (₹)</label>
                <input type="number" name="amount" defaultValue={(remaining / 100).toFixed(0)} className="field" />
              </div>
              <div>
                <label className="lbl">Method</label>
                <select name="method" className="field">
                  {PAYMENT_METHODS.filter((m) => m !== "MOCK").map((m) => <option key={m} value={m}>{PAYMENT_METHOD_LABELS[m]}</option>)}
                </select>
              </div>
              <Button type="submit" size="sm">Record Payment</Button>
            </form>
          </Card>
        )}
        <Card>
          <SectionTitle>Payment History</SectionTitle>
          {inv.payments.length === 0 ? (
            <p className="text-sm text-muted">No payments yet.</p>
          ) : (
            <div className="space-y-2">
              {inv.payments.map((p) => (
                <div key={p.id} className="flex items-center justify-between rounded-lg border border-line p-2 text-sm">
                  <div><p className="font-medium">{formatMoney(p.amountMinor)}</p><p className="text-xs text-muted">{PAYMENT_METHOD_LABELS[p.method]} · {formatDateTime(p.createdAt)}</p></div>
                  <StatusBadge status={p.status} />
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}

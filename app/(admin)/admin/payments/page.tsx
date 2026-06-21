import Link from "next/link";
import { prisma, getAcademyId } from "@/lib/db";
import { requirePermission } from "@/lib/rbac";
import { PageHeader, Table, THead, TH, TR, TD, EmptyState, StatusBadge, StatCard, Badge } from "@/components/ui";
import { RefundForm } from "@/components/payments/refund-form";
import { formatMoney, formatDateTime, paiseToRupees } from "@/lib/utils";
import { PAYMENT_METHOD_LABELS } from "@/lib/enums";

export const metadata = { title: "Payments & Ledger" };

export default async function PaymentsPage() {
  const user = await requirePermission("payments", "view");
  const academyId = await getAcademyId();
  const canRefund = user.role === "SUPER_ADMIN" || user.role === "EMPLOYEE";

  const [payments, ledger] = await Promise.all([
    prisma.payment.findMany({
      where: { academyId },
      orderBy: { createdAt: "desc" },
      take: 200,
      include: { player: { select: { firstName: true, lastName: true } }, invoice: { select: { id: true, invoiceNo: true } } },
    }),
    prisma.ledgerEntry.groupBy({ by: ["account", "type"], where: { academyId }, _sum: { amountMinor: true } }),
  ]);
  const net = payments.reduce((s, p) => s + (p.status === "PAID" || p.status === "PARTIALLY_REFUNDED" ? p.amountMinor - p.refundedMinor : 0), 0);
  const refunded = payments.reduce((s, p) => s + p.refundedMinor, 0);
  const ledgerSum = (account: string, type: string) => ledger.find((l) => l.account === account && l.type === type)?._sum.amountMinor ?? 0;

  return (
    <div>
      <PageHeader title="Payments & Ledger" subtitle={`${payments.length} payments`} />

      <div className="mb-6 grid grid-cols-2 gap-4 sm:grid-cols-4">
        <StatCard label="Net Collected" value={formatMoney(net)} />
        <StatCard label="Refunded" value={formatMoney(refunded)} />
        <StatCard label="Fee Collection (CR)" value={formatMoney(ledgerSum("FEE_COLLECTION", "CREDIT"))} hint="ledger" />
        <StatCard label="Gateway (DR)" value={formatMoney(ledgerSum("PAYMENT_GATEWAY", "DEBIT"))} hint="ledger" />
      </div>

      {payments.length === 0 ? (
        <EmptyState title="No payments recorded yet" />
      ) : (
        <Table>
          <THead><TR><TH>Date</TH><TH>Receipt</TH><TH>Player / Payer</TH><TH>Method</TH><TH>Amount</TH><TH>Status</TH><TH></TH></TR></THead>
          <tbody>
            {payments.map((p) => {
              const refundable = paiseToRupees(p.amountMinor - p.refundedMinor);
              return (
                <TR key={p.id}>
                  <TD className="whitespace-nowrap text-xs">{formatDateTime(p.createdAt)}</TD>
                  <TD>{p.receiptNo ? <a href={`/api/receipts/${p.id}`} target="_blank" rel="noreferrer" className="text-primary">{p.receiptNo}</a> : "—"}</TD>
                  <TD>
                    {p.player ? `${p.player.firstName} ${p.player.lastName}` : p.payerName ?? "—"}
                    {p.isGuest && <Badge tone="amber">guest</Badge>}
                    {p.invoice && <Link href={`/admin/fees/${p.invoice.id}`} className="ml-1 text-xs text-muted">({p.invoice.invoiceNo})</Link>}
                  </TD>
                  <TD>{PAYMENT_METHOD_LABELS[p.method]}{p.gateway ? ` · ${p.gateway}` : ""}</TD>
                  <TD className="font-medium">{formatMoney(p.amountMinor)}{p.refundedMinor > 0 && <span className="block text-xs text-red-600">-{formatMoney(p.refundedMinor)}</span>}</TD>
                  <TD><StatusBadge status={p.status} /></TD>
                  <TD>{canRefund && refundable > 0 && (p.status === "PAID" || p.status === "PARTIALLY_REFUNDED") ? <RefundForm paymentId={p.id} maxRupees={refundable} /> : null}</TD>
                </TR>
              );
            })}
          </tbody>
        </Table>
      )}
    </div>
  );
}

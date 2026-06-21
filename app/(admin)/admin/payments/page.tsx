import Link from "next/link";
import { prisma, getAcademyId } from "@/lib/db";
import { requirePermission } from "@/lib/rbac";
import { PageHeader, Table, THead, TH, TR, TD, EmptyState, StatusBadge } from "@/components/ui";
import { formatMoney, formatDateTime } from "@/lib/utils";
import { PAYMENT_METHOD_LABELS } from "@/lib/enums";

export const metadata = { title: "Payments" };

export default async function PaymentsPage() {
  await requirePermission("payments", "view");
  const academyId = await getAcademyId();
  const payments = await prisma.payment.findMany({
    where: { academyId },
    orderBy: { createdAt: "desc" },
    take: 200,
    include: { player: { select: { firstName: true, lastName: true } }, invoice: { select: { id: true, invoiceNo: true } } },
  });
  const total = payments.filter((p) => p.status === "PAID").reduce((s, p) => s + p.amountMinor, 0);

  return (
    <div>
      <PageHeader title="Payments Ledger" subtitle={`${payments.length} payments · ${formatMoney(total)} collected`} />
      {payments.length === 0 ? (
        <EmptyState title="No payments recorded yet" />
      ) : (
        <Table>
          <THead><TR><TH>Date</TH><TH>Player</TH><TH>Invoice</TH><TH>Method</TH><TH>Amount</TH><TH>Status</TH></TR></THead>
          <tbody>
            {payments.map((p) => (
              <TR key={p.id}>
                <TD>{formatDateTime(p.createdAt)}</TD>
                <TD>{p.player ? `${p.player.firstName} ${p.player.lastName}` : p.payerName ?? "—"}</TD>
                <TD>{p.invoice ? <Link href={`/admin/fees/${p.invoice.id}`} className="text-primary">{p.invoice.invoiceNo}</Link> : "—"}</TD>
                <TD>{PAYMENT_METHOD_LABELS[p.method]}</TD>
                <TD className="font-medium">{formatMoney(p.amountMinor)}</TD>
                <TD><StatusBadge status={p.status} /></TD>
              </TR>
            ))}
          </tbody>
        </Table>
      )}
    </div>
  );
}

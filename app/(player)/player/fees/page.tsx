import { prisma } from "@/lib/db";
import { requireRole, getPlayerId } from "@/lib/rbac";
import { PageHeader, Table, THead, TH, TR, TD, EmptyState, StatusBadge } from "@/components/ui";
import { RazorpayCheckout } from "@/components/payments/razorpay-checkout";
import { formatMoney, formatDate } from "@/lib/utils";
import { INVOICE_STATUS_LABELS } from "@/lib/enums";

export const metadata = { title: "My Fees" };

export default async function PlayerFeesPage() {
  const user = await requireRole("PLAYER", "SUPER_ADMIN");
  const playerId = await getPlayerId(user.id);
  const invoices = playerId
    ? await prisma.feeInvoice.findMany({ where: { playerId }, orderBy: { createdAt: "desc" } })
    : [];

  return (
    <div>
      <PageHeader title="My Fees" />
      {invoices.length === 0 ? (
        <EmptyState title="No invoices" />
      ) : (
        <Table>
          <THead><TR><TH>Invoice</TH><TH>Amount</TH><TH>Due</TH><TH>Status</TH><TH></TH></TR></THead>
          <tbody>
            {invoices.map((inv) => {
              const remaining = inv.totalMinor - inv.paidMinor;
              return (
                <TR key={inv.id}>
                  <TD className="font-medium">{inv.invoiceNo}</TD>
                  <TD>{formatMoney(inv.totalMinor)}</TD>
                  <TD>{formatDate(inv.dueDate)}</TD>
                  <TD><StatusBadge status={inv.status} map={INVOICE_STATUS_LABELS} /></TD>
                  <TD>{remaining > 0 ? <RazorpayCheckout mode="invoice" invoiceId={inv.id} amountMinor={remaining} label={`Pay ${formatMoney(remaining)}`} /> : <span className="text-xs text-emerald-600">Paid ✓</span>}</TD>
                </TR>
              );
            })}
          </tbody>
        </Table>
      )}
    </div>
  );
}

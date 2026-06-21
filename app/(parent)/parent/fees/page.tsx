import { prisma } from "@/lib/db";
import { requireRole, childPlayerIds } from "@/lib/rbac";
import { PageHeader, Table, THead, TH, TR, TD, EmptyState, StatusBadge } from "@/components/ui";
import { RazorpayCheckout } from "@/components/payments/razorpay-checkout";
import { formatMoney, formatDate } from "@/lib/utils";
import { INVOICE_STATUS_LABELS } from "@/lib/enums";

export const metadata = { title: "Fees" };

export default async function ParentFeesPage() {
  const user = await requireRole("PARENT", "SUPER_ADMIN");
  const childIds = await childPlayerIds(user.id);

  const invoices = childIds.length
    ? await prisma.feeInvoice.findMany({
        where: { playerId: { in: childIds } },
        orderBy: { createdAt: "desc" },
        include: { player: { select: { firstName: true, lastName: true } } },
      })
    : [];

  return (
    <div>
      <PageHeader title="Fees" subtitle="Your children's invoices" />
      {invoices.length === 0 ? (
        <EmptyState title="No invoices" hint="Invoices will appear here when generated." />
      ) : (
        <Table>
          <THead><TR><TH>Invoice</TH><TH>Child</TH><TH>Amount</TH><TH>Due</TH><TH>Status</TH><TH></TH></TR></THead>
          <tbody>
            {invoices.map((inv) => {
              const remaining = inv.totalMinor - inv.paidMinor;
              return (
                <TR key={inv.id}>
                  <TD className="font-medium">{inv.invoiceNo}</TD>
                  <TD>{inv.player.firstName} {inv.player.lastName}</TD>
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

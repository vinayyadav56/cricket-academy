import { prisma } from "@/lib/db";
import { monthKey, formatMoney } from "@/lib/utils";
import { dispatch } from "@/lib/notify";

/** Create this month's invoices for active enrollments that don't have one yet. */
export async function generateMonthlyInvoices(academyId: string): Promise<number> {
  const periodKey = monthKey();
  const enrollments = await prisma.playerPackage.findMany({
    where: { academyId, status: "ACTIVE" },
    include: { package: true },
  });
  let count = await prisma.feeInvoice.count({ where: { academyId } });
  let created = 0;
  for (const e of enrollments) {
    const exists = await prisma.feeInvoice.findFirst({ where: { academyId, playerId: e.playerId, periodKey } });
    if (exists) continue;
    await prisma.feeInvoice.create({
      data: {
        academyId, invoiceNo: `INV-${1001 + count++}`, playerId: e.playerId, packageId: e.packageId, periodKey,
        dueDate: new Date(Date.now() + 7 * 864e5),
        subtotalMinor: e.package.priceMinor, totalMinor: e.package.priceMinor, status: "PENDING",
        lines: { create: [{ description: `${e.package.name} — ${periodKey}`, qty: 1, unitPriceMinor: e.package.priceMinor, lineTotalMinor: e.package.priceMinor }] },
      },
    });
    created++;
  }
  return created;
}

/** Mark overdue invoices and notify the player + linked parents. */
export async function sendFeeReminders(academyId: string): Promise<number> {
  const now = new Date();
  // Flag overdue.
  await prisma.feeInvoice.updateMany({
    where: { academyId, status: { in: ["PENDING", "PARTIAL"] }, dueDate: { lt: now } },
    data: { status: "OVERDUE" },
  });

  const due = await prisma.feeInvoice.findMany({
    where: { academyId, status: { in: ["PENDING", "PARTIAL", "OVERDUE"] } },
    include: { player: { select: { userId: true, firstName: true, parents: { select: { parent: { select: { userId: true } } } } } } },
  });

  let notified = 0;
  for (const inv of due) {
    const remaining = inv.totalMinor - inv.paidMinor;
    if (remaining <= 0) continue;
    const recipients = new Set<string>();
    if (inv.player.userId) recipients.add(inv.player.userId);
    for (const pc of inv.player.parents) recipients.add(pc.parent.userId);
    for (const userId of recipients) {
      await dispatch({
        academyId, userId, kind: "FEE_REMINDER",
        title: "Fee payment reminder",
        body: `Invoice ${inv.invoiceNo} for ${formatMoney(remaining)} is ${inv.status === "OVERDUE" ? "overdue" : "due soon"}. Please pay at your earliest convenience.`,
      });
      notified++;
    }
  }
  return notified;
}

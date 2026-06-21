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
  // Active scholarships → discount applied at invoice generation.
  const scholarships = await prisma.scholarship.findMany({ where: { academyId, active: true } });
  const discountFor = (playerId: string, priceMinor: number) => {
    const s = scholarships.find((x) => x.playerId === playerId);
    if (!s) return 0;
    const d = s.kind === "PERCENT" ? Math.round((priceMinor * s.value) / 100) : s.value;
    return Math.min(priceMinor, Math.max(0, d));
  };

  let count = await prisma.feeInvoice.count({ where: { academyId } });
  let created = 0;
  for (const e of enrollments) {
    const exists = await prisma.feeInvoice.findFirst({ where: { academyId, playerId: e.playerId, periodKey } });
    if (exists) continue;
    const subtotal = e.package.priceMinor;
    const discount = discountFor(e.playerId, subtotal);
    const total = subtotal - discount;
    await prisma.feeInvoice.create({
      data: {
        academyId, invoiceNo: `INV-${1001 + count++}`, playerId: e.playerId, packageId: e.packageId, periodKey,
        dueDate: new Date(Date.now() + 7 * 864e5),
        subtotalMinor: subtotal, discountMinor: discount, totalMinor: total, status: "PENDING",
        lines: { create: [{ description: `${e.package.name} — ${periodKey}${discount ? " (scholarship applied)" : ""}`, qty: 1, unitPriceMinor: subtotal, lineTotalMinor: total }] },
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

  // Reminder schedule: 7/3/1 days before due, and 1/7/15 days after.
  const BEFORE = [7, 3, 1];
  const AFTER = [1, 7, 15];
  const dayOf = (d: Date) => Math.floor(d.getTime() / 864e5);
  const todayD = dayOf(now);

  let notified = 0;
  for (const inv of due) {
    const remaining = inv.totalMinor - inv.paidMinor;
    if (remaining <= 0) continue;
    const diff = dayOf(inv.dueDate) - todayD; // >0 before due, <0 after
    const onSchedule = (diff > 0 && BEFORE.includes(diff)) || (diff < 0 && AFTER.includes(-diff)) || diff === 0;
    if (!onSchedule) continue;

    const when = diff > 0 ? `due in ${diff} day(s)` : diff === 0 ? "due today" : `overdue by ${-diff} day(s)`;
    const recipients = new Set<string>();
    if (inv.player.userId) recipients.add(inv.player.userId);
    for (const pc of inv.player.parents) recipients.add(pc.parent.userId);
    for (const userId of recipients) {
      await dispatch({
        academyId, userId, kind: "FEE_REMINDER",
        title: "Fee payment reminder",
        body: `Invoice ${inv.invoiceNo} for ${formatMoney(remaining)} is ${when}. Pay online at /pay-fees or from your dashboard.`,
      });
      notified++;
    }
  }
  return notified;
}

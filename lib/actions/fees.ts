"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma, getAcademyId } from "@/lib/db";
import { requirePermission, requireUser, requireOwnChild, getPlayerId } from "@/lib/rbac";
import { audit } from "@/lib/audit";
import { payments } from "@/lib/payments";
import { dispatch } from "@/lib/notify";
import { generateMonthlyInvoices } from "@/lib/fees/jobs";
import { rupeesToPaise, formatMoney } from "@/lib/utils";

async function refreshInvoiceStatus(invoiceId: string) {
  const inv = await prisma.feeInvoice.findUnique({ where: { id: invoiceId }, include: { payments: { where: { status: "PAID" } } } });
  if (!inv) return;
  const paid = inv.payments.reduce((s, p) => s + p.amountMinor, 0);
  const status = paid >= inv.totalMinor ? "PAID" : paid > 0 ? "PARTIAL" : inv.dueDate < new Date() ? "OVERDUE" : "PENDING";
  await prisma.feeInvoice.update({ where: { id: invoiceId }, data: { paidMinor: paid, status } });
}

/** Bulk-generate this month's invoices for active enrollments that lack one. */
export async function generateInvoices(): Promise<void> {
  const actor = await requirePermission("fees", "create");
  const academyId = await getAcademyId();
  const created = await generateMonthlyInvoices(academyId);
  await audit({ academyId, actorId: actor.id, action: "generate", entity: "FeeInvoice", detail: `${created} created` });
  revalidatePath("/admin/fees");
}

/** Admin records a manual payment (cash/UPI/etc.). */
export async function recordPayment(invoiceId: string, formData: FormData) {
  const actor = await requirePermission("fees", "edit");
  const academyId = await getAcademyId();
  const inv = await prisma.feeInvoice.findUnique({ where: { id: invoiceId } });
  if (!inv) return;
  const amount = rupeesToPaise(Number(formData.get("amount")) || 0);
  const method = String(formData.get("method") ?? "CASH");
  if (amount <= 0) return;

  await prisma.payment.create({
    data: { academyId, invoiceId, playerId: inv.playerId, kind: "FEE", amountMinor: amount, method: method as never, status: "PAID", payerName: "Academy (manual)", description: `Payment for ${inv.invoiceNo}` },
  });
  await refreshInvoiceStatus(invoiceId);
  await audit({ academyId, actorId: actor.id, action: "payment", entity: "FeeInvoice", entityId: invoiceId, detail: formatMoney(amount) });
  revalidatePath(`/admin/fees/${invoiceId}`);
  revalidatePath("/admin/fees");
}

/** Parent / player self-pays the remaining balance via the payments driver. */
export async function payInvoice(invoiceId: string) {
  const user = await requireUser();
  const academyId = await getAcademyId();
  const inv = await prisma.feeInvoice.findFirst({ where: { id: invoiceId, academyId }, include: { player: { select: { userId: true, firstName: true, lastName: true } } } });
  if (!inv) return;

  // Ownership: parents must own the child; players must own the invoice.
  if (user.role === "PARENT") await requireOwnChild(user, inv.playerId);
  else if (user.role === "PLAYER") {
    const pid = await getPlayerId(user.id);
    if (pid !== inv.playerId) redirect("/player/fees");
  }

  const remaining = inv.totalMinor - inv.paidMinor;
  if (remaining <= 0) return;

  const intent = await payments.charge(remaining, { description: inv.invoiceNo, payerName: user.name ?? "" });
  await prisma.payment.create({
    data: { academyId, invoiceId, playerId: inv.playerId, kind: "FEE", amountMinor: remaining, method: intent.method as never, status: intent.status === "PAID" ? "PAID" : "PENDING", ref: intent.ref, payerName: user.name ?? "", description: `Online payment for ${inv.invoiceNo}` },
  });
  await refreshInvoiceStatus(invoiceId);

  if (inv.player.userId) {
    await dispatch({ academyId, userId: inv.player.userId, kind: "FEE_PAID", title: "Payment received", body: `Payment of ${formatMoney(remaining)} for ${inv.invoiceNo} received. Thank you!` });
  }
  revalidatePath("/parent/fees");
  revalidatePath("/player/fees");
}

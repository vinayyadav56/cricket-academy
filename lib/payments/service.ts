import { prisma, getAcademyId } from "@/lib/db";
import { gateway } from "@/lib/payments/gateway";
import { dispatch, notifyExternal } from "@/lib/notify";
import { audit } from "@/lib/audit";
import { formatMoney } from "@/lib/utils";
import type { Prisma } from "@prisma/client";

type Payer = { name?: string | null; phone?: string | null; email?: string | null; relationship?: string | null };

/** Atomically allocate the next receipt number REC-YYYY-NNNNNN. */
async function nextReceiptNo(tx: Prisma.TransactionClient, academyId: string): Promise<string> {
  const year = new Date().getFullYear();
  const key = `receipt.seq.${year}`;
  const rows = await tx.$queryRaw<{ value: string }[]>`
    INSERT INTO "Setting" (id, "academyId", key, value, "updatedAt")
    VALUES (gen_random_uuid()::text, ${academyId}, ${key}, '1', now())
    ON CONFLICT ("academyId", key)
    DO UPDATE SET value = ((COALESCE("Setting".value, '0'))::int + 1)::text, "updatedAt" = now()
    RETURNING value`;
  const seq = Number(rows[0]?.value ?? 1);
  return `REC-${year}-${String(seq).padStart(6, "0")}`;
}

async function refreshInvoice(tx: Prisma.TransactionClient, invoiceId: string) {
  const inv = await tx.feeInvoice.findUnique({ where: { id: invoiceId }, include: { payments: { where: { status: { in: ["PAID", "PARTIALLY_REFUNDED"] } } } } });
  if (!inv) return;
  const paid = inv.payments.reduce((s, p) => s + (p.amountMinor - p.refundedMinor), 0);
  const status = paid >= inv.totalMinor ? "PAID" : paid > 0 ? "PARTIAL" : inv.dueDate < new Date() ? "OVERDUE" : "PENDING";
  await tx.feeInvoice.update({ where: { id: invoiceId }, data: { paidMinor: paid, status } });
}

export type CreateOrderArgs = {
  playerId?: string | null;
  invoiceId?: string | null;
  amountMinor: number;
  method?: string;
  isGuest?: boolean;
  payer?: Payer;
};

/** Create a PaymentOrder + gateway order. Returns checkout params for the client. */
export async function createOrder(args: CreateOrderArgs) {
  const academyId = await getAcademyId();
  if (!args.amountMinor || args.amountMinor < 100) throw new Error("Amount must be at least ₹1");

  const receipt = `ord_${Date.now().toString(36)}`;
  const created = await gateway.createOrder(args.amountMinor, receipt, { playerId: args.playerId ?? "", invoiceId: args.invoiceId ?? "" });

  await prisma.paymentOrder.create({
    data: {
      academyId, invoiceId: args.invoiceId ?? null, playerId: args.playerId ?? null,
      amountMinor: args.amountMinor, gateway: created.gateway, orderId: created.orderId,
      isGuest: !!args.isGuest, payerName: args.payer?.name ?? null, payerPhone: args.payer?.phone ?? null,
      payerEmail: args.payer?.email ?? null, relationship: args.payer?.relationship ?? null,
    },
  });

  return { orderId: created.orderId, amountMinor: created.amountMinor, currency: created.currency, keyId: created.keyId, gateway: created.gateway };
}

export type SettleArgs = { orderId: string; gatewayPaymentId?: string; signature?: string; method?: string; trusted?: boolean };
export type SettleResult = { ok: boolean; error?: string; paymentId?: string; receiptNo?: string };

/**
 * Verify a gateway payment and settle it: one immutable Payment + double-entry
 * ledger + receipt no + invoice update. Idempotent + duplicate-safe.
 */
export async function settleOrder(args: SettleArgs): Promise<SettleResult> {
  const academyId = await getAcademyId();
  const order = await prisma.paymentOrder.findUnique({ where: { orderId: args.orderId } });
  if (!order) return { ok: false, error: "Order not found" };

  // Idempotency / duplicate prevention.
  if (order.status === "PAID" && order.paymentId) {
    const existing = await prisma.payment.findUnique({ where: { id: order.paymentId }, select: { id: true, receiptNo: true } });
    return { ok: true, paymentId: existing?.id, receiptNo: existing?.receiptNo ?? undefined };
  }

  // Verify checkout signature (mock returns true). Skipped when called from an
  // already-authenticated webhook (trusted).
  const verified = args.trusted || (await gateway.verifyPayment({ orderId: args.orderId, paymentId: args.gatewayPaymentId ?? "", signature: args.signature ?? "" }));
  if (!verified) {
    await prisma.paymentOrder.update({ where: { id: order.id }, data: { status: "FAILED" } });
    return { ok: false, error: "Payment signature verification failed" };
  }

  const method = (args.method as never) || (order.gateway === "razorpay" ? "RAZORPAY" : "MOCK");

  const result = await prisma.$transaction(async (tx) => {
    // Re-check inside tx to prevent a settle race.
    const fresh = await tx.paymentOrder.findUnique({ where: { id: order.id } });
    if (!fresh || fresh.status === "PAID") throw new Error("__ALREADY__");

    // Target invoice: explicit, else the player's oldest unpaid invoice.
    let invoiceId = order.invoiceId;
    if (!invoiceId && order.playerId) {
      const oldest = await tx.feeInvoice.findFirst({ where: { academyId, playerId: order.playerId, status: { in: ["PENDING", "PARTIAL", "OVERDUE"] } }, orderBy: { dueDate: "asc" } });
      invoiceId = oldest?.id ?? null;
    }

    const receiptNo = await nextReceiptNo(tx, academyId);
    const payment = await tx.payment.create({
      data: {
        academyId, invoiceId, playerId: order.playerId, kind: "FEE", amountMinor: order.amountMinor,
        method, status: "PAID", gateway: order.gateway, orderId: order.orderId, gatewayPaymentId: args.gatewayPaymentId ?? null,
        receiptNo, ref: args.gatewayPaymentId ?? order.orderId, payerName: order.payerName, payerPhone: order.payerPhone,
        payerEmail: order.payerEmail, relationship: order.relationship, isGuest: order.isGuest,
        description: `Fee payment via ${order.gateway}`,
      },
    });

    // Double-entry ledger.
    const debitAccount = method === "CASH" ? "CASH" : method === "BANK_TRANSFER" ? "BANK" : "PAYMENT_GATEWAY";
    await tx.ledgerEntry.createMany({ data: [
      { academyId, paymentId: payment.id, account: "FEE_COLLECTION", type: "CREDIT", amountMinor: order.amountMinor, description: receiptNo },
      { academyId, paymentId: payment.id, account: debitAccount as never, type: "DEBIT", amountMinor: order.amountMinor, description: receiptNo },
    ] });

    if (invoiceId) await refreshInvoice(tx, invoiceId);
    await tx.paymentOrder.update({ where: { id: order.id }, data: { status: "PAID", paymentId: payment.id } });

    return { paymentId: payment.id, receiptNo };
  }).catch((e: Error) => {
    if (e.message === "__ALREADY__") return null;
    throw e;
  });

  if (!result) {
    const o = await prisma.paymentOrder.findUnique({ where: { id: order.id }, select: { paymentId: true } });
    const p = o?.paymentId ? await prisma.payment.findUnique({ where: { id: o.paymentId }, select: { id: true, receiptNo: true } }) : null;
    return { ok: true, paymentId: p?.id, receiptNo: p?.receiptNo ?? undefined };
  }

  await sendPaymentNotifications(academyId, result.paymentId);
  await audit({ academyId, action: "payment", entity: "Payment", entityId: result.paymentId, detail: `${result.receiptNo} ${formatMoney(order.amountMinor)}` });
  return { ok: true, paymentId: result.paymentId, receiptNo: result.receiptNo };
}

/** Admin records an offline payment (cash/UPI/bank) — issues receipt + ledger. */
export async function recordManualPayment(args: { invoiceId?: string | null; playerId?: string | null; amountMinor: number; method: string; payerName?: string | null }): Promise<{ paymentId: string; receiptNo: string }> {
  const academyId = await getAcademyId();
  const result = await prisma.$transaction(async (tx) => {
    let invoiceId = args.invoiceId ?? null;
    let playerId = args.playerId ?? null;
    if (invoiceId && !playerId) {
      const inv = await tx.feeInvoice.findUnique({ where: { id: invoiceId }, select: { playerId: true } });
      playerId = inv?.playerId ?? null;
    }
    const receiptNo = await nextReceiptNo(tx, academyId);
    const payment = await tx.payment.create({
      data: { academyId, invoiceId, playerId, kind: "FEE", amountMinor: args.amountMinor, method: args.method as never, status: "PAID", receiptNo, payerName: args.payerName ?? "Academy (manual)", description: "Manual payment" },
    });
    const debitAccount = args.method === "CASH" ? "CASH" : args.method === "BANK_TRANSFER" ? "BANK" : "PAYMENT_GATEWAY";
    await tx.ledgerEntry.createMany({ data: [
      { academyId, paymentId: payment.id, account: "FEE_COLLECTION", type: "CREDIT", amountMinor: args.amountMinor, description: receiptNo },
      { academyId, paymentId: payment.id, account: debitAccount as never, type: "DEBIT", amountMinor: args.amountMinor, description: receiptNo },
    ] });
    if (invoiceId) await refreshInvoice(tx, invoiceId);
    return { paymentId: payment.id, receiptNo };
  });
  await sendPaymentNotifications(academyId, result.paymentId);
  return result;
}

/** Refund a settled payment (full or partial) via the gateway + reverse ledger. */
export async function refundPayment(paymentId: string, amountMinor: number, reason: string | null, actorId?: string): Promise<{ ok: boolean; error?: string }> {
  const academyId = await getAcademyId();
  const p = await prisma.payment.findFirst({ where: { id: paymentId, academyId } });
  if (!p) return { ok: false, error: "Payment not found" };
  const refundable = p.amountMinor - p.refundedMinor;
  if (amountMinor <= 0 || amountMinor > refundable) return { ok: false, error: "Invalid refund amount" };

  let gatewayRefundId: string | null = null;
  if (p.gateway === "razorpay" && p.gatewayPaymentId) {
    try { gatewayRefundId = (await gateway.refundPayment(p.gatewayPaymentId, amountMinor)).refundId; }
    catch (e) { return { ok: false, error: e instanceof Error ? e.message : "Gateway refund failed" }; }
  }

  await prisma.$transaction(async (tx) => {
    await tx.refund.create({ data: { academyId, paymentId, amountMinor, reason, approvedById: actorId ?? null, gatewayRefundId } });
    const newRefunded = p.refundedMinor + amountMinor;
    await tx.payment.update({ where: { id: paymentId }, data: { refundedMinor: newRefunded, status: newRefunded >= p.amountMinor ? "REFUNDED" : "PARTIALLY_REFUNDED" } });
    await tx.ledgerEntry.createMany({ data: [
      { academyId, paymentId, account: "REFUNDS", type: "DEBIT", amountMinor, description: `Refund ${reason ?? ""}`.trim() },
      { academyId, paymentId, account: "FEE_COLLECTION", type: "DEBIT", amountMinor, description: "Refund reversal" },
    ] });
    if (p.invoiceId) await refreshInvoice(tx, p.invoiceId);
  });
  return { ok: true };
}

async function sendPaymentNotifications(academyId: string, paymentId: string) {
  const p = await prisma.payment.findUnique({
    where: { id: paymentId },
    include: { player: { select: { firstName: true, lastName: true, userId: true, parents: { select: { parent: { select: { userId: true } } } } } } },
  });
  if (!p) return;
  const playerName = p.player ? `${p.player.firstName} ${p.player.lastName}` : "the player";
  const title = "Fee payment received";
  const body = `₹${(p.amountMinor / 100).toLocaleString("en-IN")} fee payment received successfully for ${playerName}. Receipt No: ${p.receiptNo}. Thank you.`;

  // In-app to linked users.
  const userIds = new Set<string>();
  if (p.player?.userId) userIds.add(p.player.userId);
  p.player?.parents.forEach((pc) => userIds.add(pc.parent.userId));
  for (const userId of userIds) await dispatch({ academyId, userId, kind: "PAYMENT", title, body });

  // External to the payer (email + WhatsApp) — covers guests.
  if (p.payerEmail) await notifyExternal("EMAIL", p.payerEmail, title, body);
  if (p.payerPhone) await notifyExternal("WHATSAPP", p.payerPhone, title, body);
}

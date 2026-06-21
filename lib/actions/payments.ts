"use server";

import { prisma, getAcademyId } from "@/lib/db";
import { getSessionUser, requireOwnChild, getPlayerId } from "@/lib/rbac";
import { createOrder, settleOrder, type SettleResult } from "@/lib/payments/service";
import { rateLimit } from "@/lib/ratelimit";

type Checkout = { orderId: string; amountMinor: number; currency: string; keyId: string; gateway: string };

function maskPhone(p?: string | null) {
  if (!p) return "—";
  const d = p.replace(/\s/g, "");
  return d.length <= 4 ? "••••" : `${"•".repeat(d.length - 3)}${d.slice(-3)}`;
}

/** Logged-in parent/player/admin paying a specific invoice (full or partial). */
export async function startInvoicePayment(invoiceId: string, amountMinor?: number): Promise<{ ok: boolean; error?: string; checkout?: Checkout }> {
  const user = await getSessionUser();
  if (!user) return { ok: false, error: "Please sign in." };
  const academyId = await getAcademyId();
  const inv = await prisma.feeInvoice.findFirst({ where: { id: invoiceId, academyId }, include: { player: { select: { id: true, firstName: true, lastName: true, userId: true } } } });
  if (!inv) return { ok: false, error: "Invoice not found" };

  // Authorization by role.
  if (user.role === "PARENT") await requireOwnChild(user, inv.playerId);
  else if (user.role === "PLAYER") { if ((await getPlayerId(user.id)) !== inv.playerId) return { ok: false, error: "Not allowed" }; }
  else if (user.role !== "SUPER_ADMIN" && user.role !== "EMPLOYEE") return { ok: false, error: "Not allowed" };

  const remaining = inv.totalMinor - inv.paidMinor;
  if (remaining <= 0) return { ok: false, error: "This invoice is already paid." };
  const amount = Math.min(remaining, Math.max(100, amountMinor ?? remaining));

  const checkout = await createOrder({ invoiceId, playerId: inv.playerId, amountMinor: amount, payer: { name: user.name, email: user.email } });
  return { ok: true, checkout };
}

/** Public guest payment against a player (no login). */
export type PublicPlayer = { id: string; name: string; category: string | null; packageName: string | null; pendingMinor: number; parentMasked: string };

export async function searchPlayerForPayment(query: string): Promise<{ found: boolean; player?: PublicPlayer }> {
  if (!rateLimit(`paysearch:${query.slice(0, 40)}`, 10, 60_000)) return { found: false };
  const academyId = await getAcademyId();
  const q = query.trim();
  if (!q) return { found: false };
  const player = await prisma.player.findFirst({
    where: { academyId, OR: [{ registrationNo: { equals: q, mode: "insensitive" } }, { parentPhone: { contains: q } }, { id: q }] },
    select: {
      id: true, firstName: true, lastName: true, category: true, parentPhone: true,
      enrollments: { where: { status: "ACTIVE" }, include: { package: { select: { name: true } } }, take: 1 },
      invoices: { where: { status: { in: ["PENDING", "PARTIAL", "OVERDUE"] } }, select: { totalMinor: true, paidMinor: true } },
    },
  });
  if (!player) return { found: false };
  const pendingMinor = player.invoices.reduce((s, i) => s + (i.totalMinor - i.paidMinor), 0);
  return {
    found: true,
    player: { id: player.id, name: `${player.firstName} ${player.lastName}`, category: player.category, packageName: player.enrollments[0]?.package.name ?? null, pendingMinor, parentMasked: maskPhone(player.parentPhone) },
  };
}

export async function startGuestPayment(playerId: string, amountMinor: number, payer: { name: string; phone: string; email: string; relationship?: string }): Promise<{ ok: boolean; error?: string; checkout?: Checkout }> {
  if (!rateLimit(`payorder:${payer.phone}`, 5, 60_000)) return { ok: false, error: "Too many attempts. Please wait a minute." };
  const academyId = await getAcademyId();
  const player = await prisma.player.findFirst({ where: { id: playerId, academyId }, select: { id: true } });
  if (!player) return { ok: false, error: "Player not found" };
  if (!payer.name || !payer.phone || !payer.email) return { ok: false, error: "Payer name, mobile and email are required." };
  const amount = Math.max(100, amountMinor);
  const checkout = await createOrder({ playerId, amountMinor: amount, isGuest: true, payer });
  return { ok: true, checkout };
}

/** Confirm a gateway payment from the client (after Razorpay success, or mock). */
export async function confirmPayment(input: { orderId: string; gatewayPaymentId?: string; signature?: string }): Promise<SettleResult> {
  return settleOrder(input);
}

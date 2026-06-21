import { NextResponse } from "next/server";
import { prisma, getAcademyId } from "@/lib/db";
import { renderReceiptPdf } from "@/lib/pdf/receipt";
import { formatDateTime } from "@/lib/utils";
import { PAYMENT_METHOD_LABELS } from "@/lib/enums";

export const runtime = "nodejs";

// Receipts are downloadable by anyone holding the (unguessable) payment id — this
// supports the no-login guest flow. The id is a cuid capability token.
export async function GET(_req: Request, { params }: { params: Promise<{ paymentId: string }> }) {
  const academyId = await getAcademyId();
  const { paymentId } = await params;

  const p = await prisma.payment.findFirst({
    where: { id: paymentId, academyId, status: { in: ["PAID", "PARTIALLY_REFUNDED"] } },
    include: { player: { select: { firstName: true, lastName: true, registrationNo: true, category: true } }, invoice: { include: { package: { select: { name: true } } } } },
  });
  if (!p || !p.receiptNo) return NextResponse.json({ error: "Receipt not found" }, { status: 404 });

  const academy = await prisma.academy.findUnique({ where: { id: academyId }, select: { name: true, phone: true, email: true } });

  const buffer = await renderReceiptPdf({
    academyName: academy?.name ?? "Cricket Academy",
    academyContact: [academy?.phone, academy?.email].filter(Boolean).join(" · "),
    receiptNo: p.receiptNo,
    date: formatDateTime(p.createdAt),
    playerName: p.player ? `${p.player.firstName} ${p.player.lastName}` : (p.payerName ?? "—"),
    registrationNo: p.player?.registrationNo ?? "—",
    category: p.player?.category,
    packageName: p.invoice?.package?.name,
    payerName: p.payerName,
    relationship: p.relationship,
    amountMinor: p.amountMinor,
    method: PAYMENT_METHOD_LABELS[p.method] ?? p.method,
    gateway: p.gateway,
    transactionId: p.gatewayPaymentId ?? p.ref,
  });

  return new NextResponse(new Uint8Array(buffer), {
    headers: { "Content-Type": "application/pdf", "Content-Disposition": `inline; filename="${p.receiptNo}.pdf"` },
  });
}

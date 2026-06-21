import { NextResponse } from "next/server";
import { gateway } from "@/lib/payments/gateway";
import { settleOrder } from "@/lib/payments/service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Razorpay webhook — verifies the webhook HMAC signature, then settles the order
 * (trusted path, idempotent). Backstop in case the client confirm call is lost.
 */
export async function POST(request: Request) {
  const raw = await request.text();
  const signature = request.headers.get("x-razorpay-signature") ?? "";

  if (!gateway.verifyWebhook(raw, signature)) {
    return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
  }

  let event: any;
  try { event = JSON.parse(raw); } catch { return NextResponse.json({ error: "Bad payload" }, { status: 400 }); }

  const entity = event?.payload?.payment?.entity;
  const orderId = entity?.order_id;
  const paymentId = entity?.id;

  if ((event?.event === "payment.captured" || event?.event === "order.paid") && orderId) {
    await settleOrder({ orderId, gatewayPaymentId: paymentId, trusted: true });
  }
  return NextResponse.json({ ok: true });
}

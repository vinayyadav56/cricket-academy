"use client";

import { useState } from "react";
import { CheckCircle2 } from "lucide-react";
import { startInvoicePayment, startGuestPayment, confirmPayment } from "@/lib/actions/payments";
import { Button } from "@/components/ui";

function loadScript(src: string): Promise<boolean> {
  return new Promise((resolve) => {
    if (document.querySelector(`script[src="${src}"]`)) return resolve(true);
    const s = document.createElement("script");
    s.src = src; s.onload = () => resolve(true); s.onerror = () => resolve(false);
    document.body.appendChild(s);
  });
}

type Props =
  | { mode: "invoice"; invoiceId: string; amountMinor: number; label?: string; payerName?: string }
  | { mode: "guest"; playerId: string; amountMinor: number; payer: { name: string; phone: string; email: string; relationship?: string }; label?: string; disabled?: boolean };

export function RazorpayCheckout(props: Props) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<{ receiptNo?: string; paymentId?: string } | null>(null);

  async function pay() {
    setBusy(true); setError(null);
    try {
      const res = props.mode === "invoice"
        ? await startInvoicePayment(props.invoiceId, props.amountMinor)
        : await startGuestPayment(props.playerId, props.amountMinor, props.payer);
      if (!res.ok || !res.checkout) { setError(res.error ?? "Could not start payment"); setBusy(false); return; }
      const co = res.checkout;

      // Mock gateway → confirm immediately (no real checkout).
      if (co.gateway === "mock" || co.keyId === "mock") {
        const s = await confirmPayment({ orderId: co.orderId });
        if (s.ok) setDone({ receiptNo: s.receiptNo, paymentId: s.paymentId });
        else setError(s.error ?? "Payment failed");
        setBusy(false);
        return;
      }

      // Real Razorpay checkout.
      const ok = await loadScript("https://checkout.razorpay.com/v1/checkout.js");
      if (!ok) { setError("Could not load payment gateway"); setBusy(false); return; }
      const payerName = props.mode === "guest" ? props.payer.name : props.payerName;
      const payerEmail = props.mode === "guest" ? props.payer.email : undefined;
      const payerPhone = props.mode === "guest" ? props.payer.phone : undefined;
      const rzp = new (window as any).Razorpay({
        key: co.keyId,
        order_id: co.orderId,
        amount: co.amountMinor,
        currency: co.currency,
        name: process.env.NEXT_PUBLIC_SITE_NAME || "Cricket Academy",
        description: "Fee Payment",
        prefill: { name: payerName, email: payerEmail, contact: payerPhone },
        theme: { color: "#0f766e" },
        handler: async (resp: { razorpay_payment_id: string; razorpay_signature: string }) => {
          const s = await confirmPayment({ orderId: co.orderId, gatewayPaymentId: resp.razorpay_payment_id, signature: resp.razorpay_signature });
          if (s.ok) setDone({ receiptNo: s.receiptNo, paymentId: s.paymentId });
          else setError(s.error ?? "Verification failed");
          setBusy(false);
        },
        modal: { ondismiss: () => setBusy(false) },
      });
      rzp.on("payment.failed", (r: any) => { setError(r?.error?.description ?? "Payment failed"); setBusy(false); });
      rzp.open();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Payment error");
      setBusy(false);
    }
  }

  if (done) {
    return (
      <div className="rounded-xl bg-emerald-50 p-5 text-center text-emerald-700 dark:bg-emerald-900/30">
        <CheckCircle2 className="mx-auto" size={36} />
        <p className="mt-2 font-semibold">Payment successful!</p>
        {done.receiptNo && <p className="text-sm">Receipt: {done.receiptNo}</p>}
        {done.paymentId && <a href={`/api/receipts/${done.paymentId}`} target="_blank" rel="noreferrer" className="mt-3 inline-block rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white">Download Receipt (PDF)</a>}
      </div>
    );
  }

  const disabled = busy || (props.mode === "guest" && props.disabled);
  return (
    <div>
      <Button onClick={pay} disabled={disabled}>{busy ? "Processing…" : props.label ?? "Pay Now"}</Button>
      {error && <p className="mt-2 text-sm text-red-600">{error}</p>}
    </div>
  );
}

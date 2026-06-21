"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { payInvoice } from "@/lib/actions/fees";
import { Button } from "@/components/ui";

export function PayButton({ invoiceId, amount }: { invoiceId: string; amount: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  return (
    <Button
      size="sm"
      disabled={pending}
      onClick={() => start(async () => { await payInvoice(invoiceId); router.refresh(); })}
    >
      {pending ? "Processing…" : `Pay ${amount}`}
    </Button>
  );
}

"use client";

import { useState } from "react";
import { adminRefund } from "@/lib/actions/fees";
import { Button } from "@/components/ui";

export function RefundForm({ paymentId, maxRupees }: { paymentId: string; maxRupees: number }) {
  const [open, setOpen] = useState(false);
  if (!open) return <Button size="sm" variant="ghost" onClick={() => setOpen(true)}>Refund</Button>;
  return (
    <form action={adminRefund.bind(null, paymentId)} className="flex flex-wrap items-end gap-1" onSubmit={() => setOpen(false)}>
      <input name="amount" type="number" defaultValue={maxRupees} max={maxRupees} className="field w-20 py-1 text-xs" />
      <input name="reason" placeholder="Reason" className="field w-28 py-1 text-xs" />
      <Button size="sm" variant="danger" type="submit">OK</Button>
    </form>
  );
}

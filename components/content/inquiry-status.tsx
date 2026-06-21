"use client";

import { setInquiryStatus } from "@/lib/actions/events";

export function InquiryStatusSelect({ id, status }: { id: string; status: string }) {
  return (
    <select value={status} onChange={(e) => setInquiryStatus(id, e.target.value)} className="field w-auto py-1 text-xs">
      {["NEW", "CONTACTED", "CONVERTED", "CLOSED"].map((s) => <option key={s} value={s}>{s}</option>)}
    </select>
  );
}

"use client";

import { setLeadStatus } from "@/lib/actions/leads";

const STATUSES = ["NEW", "CONTACTED", "INTERESTED", "JOINED", "REJECTED"];

export function InquiryStatusSelect({ id, status }: { id: string; status: string }) {
  return (
    <select value={STATUSES.includes(status) ? status : "NEW"} onChange={(e) => setLeadStatus(id, e.target.value)} className="field w-auto py-1 text-xs">
      {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
    </select>
  );
}

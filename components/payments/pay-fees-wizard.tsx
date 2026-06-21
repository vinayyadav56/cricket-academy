"use client";

import { useState } from "react";
import { Search } from "lucide-react";
import { searchPlayerForPayment, type PublicPlayer } from "@/lib/actions/payments";
import { RazorpayCheckout } from "@/components/payments/razorpay-checkout";
import { Card, Button } from "@/components/ui";
import { formatMoney, rupeesToPaise } from "@/lib/utils";

export function PayFeesWizard() {
  const [query, setQuery] = useState("");
  const [player, setPlayer] = useState<PublicPlayer | null>(null);
  const [searched, setSearched] = useState(false);
  const [busy, setBusy] = useState(false);
  const [payer, setPayer] = useState({ name: "", phone: "", email: "", relationship: "Father" });
  const [amount, setAmount] = useState("");

  async function search(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setSearched(false); setPlayer(null);
    const res = await searchPlayerForPayment(query);
    setPlayer(res.player ?? null);
    if (res.player) setAmount(res.player.pendingMinor > 0 ? String(res.player.pendingMinor / 100) : "");
    setSearched(true); setBusy(false);
  }

  const amountMinor = rupeesToPaise(Number(amount) || 0);
  const payerValid = payer.name.trim() && payer.phone.trim().length >= 7 && /\S+@\S+\.\S+/.test(payer.email) && amountMinor >= 100;

  return (
    <div className="space-y-6">
      {/* Step 1 */}
      <Card>
        <h2 className="font-semibold">1 · Find Player</h2>
        <p className="mt-1 text-sm text-muted">Search by registration number, mobile number, or player ID.</p>
        <form onSubmit={search} className="mt-3 flex gap-2">
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="e.g. NCA1003" className="field" required />
          <Button type="submit" disabled={busy}><Search size={16} /> {busy ? "…" : "Find"}</Button>
        </form>
        {searched && !player && <p className="mt-3 text-sm text-muted">No player found. Check the details or contact the academy.</p>}
      </Card>

      {player && (
        <>
          {/* Step 2 */}
          <Card>
            <h2 className="font-semibold">2 · Player Details</h2>
            <div className="mt-3 grid grid-cols-2 gap-2 text-sm">
              <div><span className="text-muted">Player</span><p className="font-medium">{player.name}</p></div>
              <div><span className="text-muted">Category</span><p className="font-medium">{player.category ?? "—"}</p></div>
              <div><span className="text-muted">Package</span><p className="font-medium">{player.packageName ?? "—"}</p></div>
              <div><span className="text-muted">Pending Fees</span><p className="font-medium text-red-600">{formatMoney(player.pendingMinor)}</p></div>
            </div>
          </Card>

          {/* Step 3 */}
          <Card>
            <h2 className="font-semibold">3 · Payer Information</h2>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <div><label className="lbl">Your Name *</label><input className="field" value={payer.name} onChange={(e) => setPayer({ ...payer, name: e.target.value })} /></div>
              <div><label className="lbl">Mobile *</label><input className="field" value={payer.phone} onChange={(e) => setPayer({ ...payer, phone: e.target.value })} /></div>
              <div><label className="lbl">Email *</label><input className="field" type="email" value={payer.email} onChange={(e) => setPayer({ ...payer, email: e.target.value })} /></div>
              <div><label className="lbl">Relationship</label><select className="field" value={payer.relationship} onChange={(e) => setPayer({ ...payer, relationship: e.target.value })}><option>Father</option><option>Mother</option><option>Guardian</option><option>Relative</option></select></div>
            </div>
          </Card>

          {/* Step 4 */}
          <Card>
            <h2 className="font-semibold">4 · Payment</h2>
            <div className="mt-3 max-w-xs">
              <label className="lbl">Amount Payable (₹)</label>
              <input className="field" type="number" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="Amount" />
              <p className="mt-1 text-xs text-muted">Pay the full pending amount or a partial amount.</p>
            </div>
            <div className="mt-4">
              <RazorpayCheckout mode="guest" playerId={player.id} amountMinor={amountMinor} payer={payer} disabled={!payerValid} label={`Pay ${amountMinor >= 100 ? formatMoney(amountMinor) : "Now"} with Razorpay`} />
              {!payerValid && <p className="mt-2 text-xs text-amber-600">Fill payer name, valid mobile, valid email and an amount of at least ₹1.</p>}
            </div>
          </Card>
        </>
      )}
    </div>
  );
}

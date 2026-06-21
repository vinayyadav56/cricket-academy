"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Search, CheckCircle2 } from "lucide-react";
import { searchPlayerForLink, requestChildLink, confirmChildLink, type PlayerMatch } from "@/lib/actions/parent-link";
import { Card, Button, Avatar } from "@/components/ui";

export function AddChildWizard() {
  const router = useRouter();
  const [step, setStep] = useState<"search" | "otp" | "done">("search");
  const [query, setQuery] = useState("");
  const [match, setMatch] = useState<PlayerMatch | null>(null);
  const [searched, setSearched] = useState(false);
  const [otp, setOtp] = useState("");
  const [devCode, setDevCode] = useState<string | undefined>();
  const [maskedPhone, setMaskedPhone] = useState<string | undefined>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function doSearch(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setError(null); setSearched(false); setMatch(null);
    try {
      const res = await searchPlayerForLink(query);
      setMatch(res.player ?? null);
      setSearched(true);
    } finally { setBusy(false); }
  }

  async function requestOtp() {
    if (!match) return;
    setBusy(true); setError(null);
    const res = await requestChildLink(match.id);
    setBusy(false);
    if (!res.ok) { setError(res.error ?? "Could not send OTP"); return; }
    setDevCode(res.devCode); setMaskedPhone(res.maskedPhone); setStep("otp");
  }

  async function verify(e: React.FormEvent) {
    e.preventDefault();
    if (!match) return;
    setBusy(true); setError(null);
    const res = await confirmChildLink(match.id, otp);
    setBusy(false);
    if (!res.ok) { setError(res.error ?? "Verification failed"); return; }
    setStep("done");
    router.refresh();
  }

  if (step === "done") {
    return (
      <Card>
        <div className="flex flex-col items-center py-8 text-center">
          <CheckCircle2 size={48} className="text-emerald-600" />
          <h2 className="mt-3 text-xl font-semibold">Child linked successfully!</h2>
          <p className="mt-1 text-sm text-muted">{match?.firstName} {match?.lastName} is now linked to your account.</p>
          <Link href="/parent" className="mt-5 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-fg">Go to My Children</Link>
        </div>
      </Card>
    );
  }

  if (step === "otp") {
    return (
      <Card className="max-w-md">
        <h2 className="text-lg font-semibold">Verify it&rsquo;s you</h2>
        <p className="mt-1 text-sm text-muted">We sent a 6-digit code to the phone on file for {match?.firstName} ({maskedPhone}). Enter it below to confirm the link.</p>
        {devCode && <p className="mt-3 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-700 dark:bg-amber-900/30">Demo OTP: <strong>{devCode}</strong></p>}
        <form onSubmit={verify} className="mt-4 space-y-3">
          <input value={otp} onChange={(e) => setOtp(e.target.value)} inputMode="numeric" maxLength={6} placeholder="123456" className="field text-center text-2xl tracking-[0.5em]" required />
          {error && <p className="text-sm text-red-600">{error}</p>}
          <div className="flex gap-2">
            <Button type="submit" disabled={busy}>{busy ? "Verifying…" : "Verify & Link"}</Button>
            <Button type="button" variant="ghost" onClick={() => { setStep("search"); setOtp(""); setError(null); }}>Back</Button>
          </div>
        </form>
      </Card>
    );
  }

  return (
    <Card className="max-w-md">
      <h2 className="text-lg font-semibold">Find your child</h2>
      <p className="mt-1 text-sm text-muted">Search by registration number, mobile number, or player ID.</p>
      <form onSubmit={doSearch} className="mt-4 flex gap-2">
        <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="e.g. NCA1003" className="field" required />
        <Button type="submit" disabled={busy}><Search size={16} /> {busy ? "…" : "Search"}</Button>
      </form>

      {searched && !match && <p className="mt-4 text-sm text-muted">No player found. Check the details or contact the academy.</p>}

      {match && (
        <div className="mt-4 rounded-xl border border-line p-4">
          <div className="flex items-center gap-3">
            <Avatar name={`${match.firstName} ${match.lastName}`} src={match.photoUrl} size={48} />
            <div className="flex-1">
              <p className="font-semibold">{match.firstName} {match.lastName}</p>
              <p className="text-xs text-muted">{match.category ?? "—"} · {match.registrationNo}</p>
            </div>
          </div>
          {error && <p className="mt-3 text-sm text-red-600">{error}</p>}
          {match.alreadyLinked ? (
            <p className="mt-3 text-sm text-emerald-600">Already linked to your account.</p>
          ) : !match.hasPhone ? (
            <p className="mt-3 text-sm text-amber-600">No phone on file — contact the academy to link.</p>
          ) : (
            <Button className="mt-3" onClick={requestOtp} disabled={busy}>{busy ? "Sending…" : `Request Link (OTP to ${match.maskedPhone})`}</Button>
          )}
        </div>
      )}
    </Card>
  );
}

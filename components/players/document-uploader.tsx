"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { uploadFile } from "@/components/upload-field";
import { addPlayerDocument } from "@/lib/actions/players";
import { Button } from "@/components/ui";

const DOC_TYPES = ["Birth Certificate", "Aadhaar", "Medical Certificate", "Photo", "Other"];

export function DocumentUploader({ playerId }: { playerId: string }) {
  const router = useRouter();
  const [label, setLabel] = useState(DOC_TYPES[0]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setBusy(true);
    setError(null);
    try {
      const { url } = await uploadFile(file);
      await addPlayerDocument(playerId, label, url);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setBusy(false);
      e.target.value = "";
    }
  }

  return (
    <div className="flex flex-wrap items-end gap-2">
      <div>
        <label className="lbl">Document type</label>
        <select value={label} onChange={(e) => setLabel(e.target.value)} className="field w-auto">
          {DOC_TYPES.map((d) => (
            <option key={d}>{d}</option>
          ))}
        </select>
      </div>
      <label className="inline-block">
        <Button variant="outline" size="sm" className="cursor-pointer" type="button">
          {busy ? "Uploading…" : "Upload document"}
        </Button>
        <input type="file" className="hidden" onChange={onFile} disabled={busy} accept="image/*,application/pdf" />
      </label>
      {error && <p className="text-xs text-red-600">{error}</p>}
    </div>
  );
}

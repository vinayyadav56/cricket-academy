"use client";

import { useState } from "react";
import { Upload } from "lucide-react";

export async function uploadFile(file: File): Promise<{ url: string; id: string; kind: string }> {
  const fd = new FormData();
  fd.append("file", file);
  const res = await fetch("/api/upload", { method: "POST", body: fd });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || "Upload failed");
  }
  return res.json();
}

/** Inline single-image uploader that writes the resulting URL into a hidden input. */
export function ImageUploadField({
  name,
  defaultUrl,
  label = "Image",
}: {
  name: string;
  defaultUrl?: string | null;
  label?: string;
}) {
  const [url, setUrl] = useState(defaultUrl ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setBusy(true);
    setError(null);
    try {
      const r = await uploadFile(file);
      setUrl(r.url);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <label className="lbl">{label}</label>
      <div className="flex items-center gap-3">
        {url && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={url} alt="" className="h-14 w-14 rounded-lg object-cover" />
        )}
        <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-line bg-surface px-3 py-2 text-sm hover:bg-surface-2">
          <Upload size={16} />
          {busy ? "Uploading…" : "Choose file"}
          <input type="file" accept="image/*" className="hidden" onChange={onChange} disabled={busy} />
        </label>
      </div>
      <input type="hidden" name={name} value={url} />
      {error && <p className="mt-1 text-xs text-red-600">{error}</p>}
    </div>
  );
}

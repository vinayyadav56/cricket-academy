"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { uploadFile } from "@/components/upload-field";
import { addGalleryItem } from "@/lib/actions/events";
import { Button } from "@/components/ui";

export function GalleryUploader({ albumId }: { albumId: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onFiles(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []);
    if (!files.length) return;
    setBusy(true); setError(null);
    try {
      for (const f of files) {
        const { url } = await uploadFile(f);
        await addGalleryItem(albumId, url, f.name);
      }
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setBusy(false); e.target.value = "";
    }
  }

  return (
    <div>
      <label className="inline-block">
        <Button type="button" variant="outline" size="sm" className="cursor-pointer">{busy ? "Uploading…" : "Upload photos"}</Button>
        <input type="file" multiple accept="image/*" className="hidden" onChange={onFiles} disabled={busy} />
      </label>
      {error && <p className="mt-1 text-xs text-red-600">{error}</p>}
    </div>
  );
}

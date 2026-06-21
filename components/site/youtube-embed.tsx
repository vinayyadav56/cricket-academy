"use client";

import { useState } from "react";
import { Play } from "lucide-react";

function videoId(url: string): string | null {
  const m = url.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/|shorts\/))([\w-]{11})/);
  return m ? m[1] : null;
}

export function YouTubeEmbed({ url, title }: { url: string; title: string }) {
  const [play, setPlay] = useState(false);
  const id = videoId(url);
  if (!id) return null;

  return (
    <div className="overflow-hidden rounded-xl border border-line bg-surface">
      <div className="relative aspect-video bg-black">
        {play ? (
          <iframe
            src={`https://www.youtube.com/embed/${id}?autoplay=1`}
            title={title}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
            className="absolute inset-0 h-full w-full"
          />
        ) : (
          <button onClick={() => setPlay(true)} className="group absolute inset-0 h-full w-full" aria-label={`Play ${title}`}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`https://img.youtube.com/vi/${id}/hqdefault.jpg`} alt={title} className="h-full w-full object-cover" />
            <span className="absolute inset-0 flex items-center justify-center bg-black/30 transition group-hover:bg-black/40">
              <span className="flex h-14 w-14 items-center justify-center rounded-full bg-red-600 text-white"><Play size={24} fill="white" /></span>
            </span>
          </button>
        )}
      </div>
      <p className="p-3 text-sm font-medium">{title}</p>
    </div>
  );
}

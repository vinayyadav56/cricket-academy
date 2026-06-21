"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";

export type Slide = { id: string; title: string | null; subtitle: string | null; imageUrl: string | null; linkUrl: string | null };

export function HeroSlider({ slides }: { slides: Slide[] }) {
  const [i, setI] = useState(0);
  const n = slides.length;

  useEffect(() => {
    if (n <= 1) return;
    const t = setInterval(() => setI((p) => (p + 1) % n), 6000);
    return () => clearInterval(t);
  }, [n]);

  if (n === 0) return null;
  const s = slides[i];

  return (
    <section className="relative overflow-hidden bg-brand-700 text-white">
      {s.imageUrl && (
        <>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={s.imageUrl} alt="" className="absolute inset-0 h-full w-full object-cover opacity-30" />
          <div className="absolute inset-0 bg-brand-900/40" />
        </>
      )}
      <div className="relative mx-auto max-w-6xl px-4 py-20 lg:py-28">
        <p className="mb-3 inline-block rounded-full bg-white/15 px-3 py-1 text-xs font-semibold uppercase tracking-wider">
          {s.subtitle ?? "Premier Cricket Academy"}
        </p>
        <h1 className="max-w-3xl text-4xl font-bold leading-tight sm:text-5xl lg:text-6xl">
          {s.title ?? "Where future cricket stars are made."}
        </h1>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link href="/join" className="rounded-lg bg-white px-4 py-2 text-sm font-medium text-brand-700 hover:bg-brand-50">Join the Academy</Link>
          <Link href={s.linkUrl || "/rankings"} className="rounded-lg border border-white/40 px-4 py-2 text-sm font-medium hover:bg-white/10">Explore</Link>
        </div>
      </div>

      {n > 1 && (
        <>
          <button onClick={() => setI((p) => (p - 1 + n) % n)} className="absolute left-3 top-1/2 -translate-y-1/2 rounded-full bg-white/20 p-2 hover:bg-white/30" aria-label="Previous"><ChevronLeft size={20} /></button>
          <button onClick={() => setI((p) => (p + 1) % n)} className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full bg-white/20 p-2 hover:bg-white/30" aria-label="Next"><ChevronRight size={20} /></button>
          <div className="absolute bottom-4 left-1/2 flex -translate-x-1/2 gap-2">
            {slides.map((_, idx) => (
              <button key={idx} onClick={() => setI(idx)} className={`h-2 w-2 rounded-full ${idx === i ? "bg-white" : "bg-white/40"}`} aria-label={`Slide ${idx + 1}`} />
            ))}
          </div>
        </>
      )}
    </section>
  );
}

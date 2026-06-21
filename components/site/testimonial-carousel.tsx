"use client";

import { useEffect, useState } from "react";
import { Avatar } from "@/components/ui";

type T = { id: string; authorName: string; role: string | null; quote: string; photoUrl: string | null; rating: number | null };

export function TestimonialCarousel({ items }: { items: T[] }) {
  const [i, setI] = useState(0);
  useEffect(() => {
    if (items.length <= 1) return;
    const t = setInterval(() => setI((p) => (p + 1) % items.length), 5000);
    return () => clearInterval(t);
  }, [items.length]);
  if (items.length === 0) return null;
  const t = items[i];

  return (
    <div className="mx-auto max-w-2xl text-center">
      <p className="text-amber-500">{"★".repeat(t.rating ?? 5)}</p>
      <blockquote className="mt-3 text-lg italic text-[var(--text)]">“{t.quote}”</blockquote>
      <div className="mt-4 flex items-center justify-center gap-3">
        <Avatar name={t.authorName} src={t.photoUrl} size={40} />
        <div className="text-left"><p className="font-semibold">{t.authorName}</p><p className="text-xs text-muted">{t.role}</p></div>
      </div>
      {items.length > 1 && (
        <div className="mt-5 flex justify-center gap-2">
          {items.map((_, idx) => <button key={idx} onClick={() => setI(idx)} className={`h-2 w-2 rounded-full ${idx === i ? "bg-brand-600" : "bg-line"}`} aria-label={`Testimonial ${idx + 1}`} />)}
        </div>
      )}
    </div>
  );
}

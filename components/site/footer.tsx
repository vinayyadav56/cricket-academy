import Link from "next/link";

export function SiteFooter({ brand, academy }: { brand: string; academy?: { phone?: string | null; email?: string | null; address?: string | null } }) {
  return (
    <footer className="border-t border-line bg-surface">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <p className="flex items-center gap-2 text-lg font-bold text-brand-700">🏏 {brand}</p>
          <p className="mt-2 text-sm text-muted">Building champions through world-class cricket coaching, analytics and a complete development pathway.</p>
        </div>
        <div>
          <p className="mb-3 text-sm font-semibold">Explore</p>
          <ul className="space-y-1.5 text-sm text-muted">
            <li><Link href="/about" className="hover:text-primary">About Us</Link></li>
            <li><Link href="/programs" className="hover:text-primary">Coaching Programs</Link></li>
            <li><Link href="/rankings" className="hover:text-primary">Player Rankings</Link></li>
            <li><Link href="/events" className="hover:text-primary">Events</Link></li>
          </ul>
        </div>
        <div>
          <p className="mb-3 text-sm font-semibold">Academy</p>
          <ul className="space-y-1.5 text-sm text-muted">
            <li><Link href="/gallery" className="hover:text-primary">Gallery</Link></li>
            <li><Link href="/news" className="hover:text-primary">News</Link></li>
            <li><Link href="/contact" className="hover:text-primary">Contact</Link></li>
            <li><Link href="/pay-fees" className="font-medium text-amber-600 hover:text-amber-700">Pay Fees Online</Link></li>
            <li><Link href="/login" className="hover:text-primary">Member Login</Link></li>
          </ul>
        </div>
        <div>
          <p className="mb-3 text-sm font-semibold">Get in touch</p>
          <ul className="space-y-1.5 text-sm text-muted">
            {academy?.phone && <li>{academy.phone}</li>}
            {academy?.email && <li>{academy.email}</li>}
            {academy?.address && <li>{academy.address}</li>}
          </ul>
        </div>
      </div>
      <div className="border-t border-line py-4 text-center text-xs text-muted">
        © {new Date().getFullYear()} {brand}. All rights reserved.
      </div>
    </footer>
  );
}

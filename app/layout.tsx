import type { Metadata } from "next";
import "./globals.css";
import { siteUrl } from "@/lib/seo";

const siteName = process.env.NEXT_PUBLIC_SITE_NAME || "Nextgen Cricket Academy";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  title: {
    default: `${siteName} — Cricket Academy`,
    template: `%s · ${siteName}`,
  },
  description:
    "Professional cricket academy — coaching, digital scorecards, performance analytics, BCCI-style rankings and a clear pathway from juniors to seniors.",
  openGraph: { siteName, type: "website" },
  twitter: { card: "summary_large_image" },
};

// Apply persisted theme before paint to avoid a flash.
const themeScript = `(function(){try{var t=localStorage.getItem('theme');if(t==='dark'||(!t&&window.matchMedia('(prefers-color-scheme: dark)').matches)){document.documentElement.classList.add('dark');}}catch(e){}})();`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>{children}</body>
    </html>
  );
}

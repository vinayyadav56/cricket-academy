import type { Metadata } from "next";
import "./globals.css";

const siteName = process.env.NEXT_PUBLIC_SITE_NAME || "Nextgen Cricket Academy";

export const metadata: Metadata = {
  title: {
    default: `${siteName} — Cricket Academy Management`,
    template: `%s · ${siteName}`,
  },
  description:
    "Professional cricket academy management platform — players, coaching, matches, performance analytics, rankings, fees and more.",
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

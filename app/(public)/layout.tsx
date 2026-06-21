import { prisma } from "@/lib/db";
import { SiteHeader } from "@/components/site/header";
import { SiteFooter } from "@/components/site/footer";
import { WhatsAppButton } from "@/components/site/whatsapp-button";

export default async function PublicLayout({ children }: { children: React.ReactNode }) {
  const academy = await prisma.academy.findFirst().catch(() => null);
  const brand = academy?.name || process.env.NEXT_PUBLIC_SITE_NAME || "Nextgen Cricket Academy";

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader brand={brand} />
      <div className="flex-1">{children}</div>
      <SiteFooter brand={brand} academy={academy ?? undefined} />
      <WhatsAppButton phone={academy?.whatsappPhone || academy?.phone} />
    </div>
  );
}

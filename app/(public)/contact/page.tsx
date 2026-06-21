import { prisma } from "@/lib/db";
import { PageHero } from "@/components/site/page-hero";
import { Card } from "@/components/ui";
import { InquiryForm } from "@/components/site/inquiry-form";
import { Phone, Mail, MapPin } from "lucide-react";

export const metadata = { title: "Contact" };

export default async function ContactPage() {
  const academy = await prisma.academy.findFirst();

  return (
    <>
      <PageHero title="Contact Us" subtitle="Have a question or want to enroll? Reach out and our team will get back to you." />
      <section className="mx-auto grid max-w-6xl gap-8 px-4 py-12 lg:grid-cols-2">
        <div>
          <h2 className="mb-4 text-xl font-semibold">Send us a message</h2>
          <Card><InquiryForm /></Card>
        </div>
        <div className="space-y-4">
          <h2 className="text-xl font-semibold">Get in touch</h2>
          {academy?.phone && <Info icon={<Phone size={18} />} label="Phone" value={academy.phone} />}
          {academy?.email && <Info icon={<Mail size={18} />} label="Email" value={academy.email} />}
          {academy?.address && <Info icon={<MapPin size={18} />} label="Address" value={academy.address} />}
          {academy?.mapEmbedUrl && (
            <div className="overflow-hidden rounded-xl border border-line">
              <iframe src={academy.mapEmbedUrl} title="Map" className="h-64 w-full" loading="lazy" referrerPolicy="no-referrer-when-downgrade" />
            </div>
          )}
        </div>
      </section>
    </>
  );
}

function Info({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <Card>
      <div className="flex items-center gap-3">
        <span className="text-brand-600">{icon}</span>
        <div><p className="text-xs uppercase text-muted">{label}</p><p className="font-medium">{value}</p></div>
      </div>
    </Card>
  );
}

export const dynamic = "force-dynamic";

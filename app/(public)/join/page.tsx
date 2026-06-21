import { Card } from "@/components/ui";
import { PageHero } from "@/components/site/page-hero";
import { JoinForm } from "@/components/site/join-form";
import { buildMetadata } from "@/lib/seo";

export const dynamic = "force-dynamic";
export async function generateMetadata() {
  return buildMetadata({ title: "Join the Academy", description: "Apply to join or book a free trial at our cricket academy.", path: "/join" });
}

export default async function JoinPage({ searchParams }: { searchParams: Promise<{ trial?: string }> }) {
  const sp = await searchParams;
  const trial = sp.trial != null;
  return (
    <>
      <PageHero title={trial ? "Book a Free Trial" : "Join the Academy"} subtitle={trial ? "Experience a session with our coaches, on us." : "Start your cricket journey — apply in under a minute."} />
      <section className="mx-auto max-w-2xl px-4 py-12">
        <Card><JoinForm variant={trial ? "trial" : "join"} /></Card>
      </section>
    </>
  );
}

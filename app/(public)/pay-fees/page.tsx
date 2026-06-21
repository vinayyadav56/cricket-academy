import { PageHero } from "@/components/site/page-hero";
import { PayFeesWizard } from "@/components/payments/pay-fees-wizard";
import { buildMetadata } from "@/lib/seo";

export const dynamic = "force-dynamic";
export async function generateMetadata() {
  return buildMetadata({ title: "Pay Fees Online", description: "Pay your child's academy fees securely online — no login required.", path: "/pay-fees" });
}

export default function PayFeesPage() {
  return (
    <>
      <PageHero title="Pay Fees Online" subtitle="Quick, secure fee payment — no account needed. Every payment is linked to the player and a receipt is issued instantly." />
      <section className="mx-auto max-w-2xl px-4 py-12">
        <PayFeesWizard />
      </section>
    </>
  );
}

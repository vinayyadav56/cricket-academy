import { prisma, getAcademyId } from "@/lib/db";
import { PageHero } from "@/components/site/page-hero";
import { Card } from "@/components/ui";

export const metadata = { title: "About" };

export default async function AboutPage() {
  let players = 0, coaches = 0, teams = 0;
  try {
    const academyId = await getAcademyId();
    [players, coaches, teams] = await Promise.all([
      prisma.player.count({ where: { academyId } }),
      prisma.coach.count({ where: { academyId } }),
      prisma.team.count({ where: { academyId } }),
    ]);
  } catch {}

  return (
    <>
      <PageHero title="About Our Academy" subtitle="A complete cricket development ecosystem built on coaching excellence, data and a clear pathway." />
      <section className="mx-auto max-w-4xl px-4 py-12">
        <div className="prose max-w-none">
          <p className="text-lg leading-relaxed text-muted">
            Our academy nurtures cricketers from their first net session through to representative cricket. We blend
            traditional coaching with modern performance analytics, fitness science and a structured age-group pathway
            (U10 to Senior). Every player gets a digital scorecard history, performance analytics, BCCI-style rankings and
            transparent feedback from certified coaches.
          </p>
        </div>
        <div className="mt-10 grid grid-cols-3 gap-6 text-center">
          {[["Players", players], ["Coaches", coaches], ["Teams", teams]].map(([label, value]) => (
            <Card key={label as string}><p className="text-3xl font-bold text-brand-700">{value as number}+</p><p className="mt-1 text-sm text-muted">{label}</p></Card>
          ))}
        </div>
        <div className="mt-10 grid gap-6 sm:grid-cols-2">
          <Card><h3 className="font-semibold">Our Mission</h3><p className="mt-1 text-sm text-muted">To develop disciplined, skilled and confident cricketers and give every player a clear path to reach their potential.</p></Card>
          <Card><h3 className="font-semibold">Our Approach</h3><p className="mt-1 text-sm text-muted">Small batches, individual attention, video & data feedback, regular match exposure and holistic fitness training.</p></Card>
        </div>
      </section>
    </>
  );
}

export const dynamic = "force-dynamic";

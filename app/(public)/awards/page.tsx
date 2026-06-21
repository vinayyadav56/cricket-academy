import { prisma, getAcademyId } from "@/lib/db";
import { PageHero } from "@/components/site/page-hero";
import { Card, EmptyState, Avatar } from "@/components/ui";
import { monthLabel } from "@/lib/utils";
import { AWARD_LABELS } from "@/lib/enums";

export const metadata = { title: "Awards" };

const ICONS: Record<string, string> = { PLAYER_OF_MONTH: "🏆", BEST_BATSMAN: "🏏", BEST_BOWLER: "🎯", BEST_ALL_ROUNDER: "⭐", BEST_FIELDER: "🧤", MOST_IMPROVED: "📈", BEST_ATTENDANCE: "✅" };

export default async function PublicAwardsPage() {
  let awards: any[] = [];
  try {
    const academyId = await getAcademyId();
    const latest = await prisma.monthlyAward.findFirst({ where: { academyId }, orderBy: { periodKey: "desc" }, select: { periodKey: true } });
    if (latest) {
      awards = await prisma.monthlyAward.findMany({ where: { academyId, periodKey: latest.periodKey }, include: { player: { select: { firstName: true, lastName: true, photoUrl: true } } } });
    }
  } catch {}

  return (
    <>
      <PageHero title="Awards" subtitle={awards[0] ? `Winners · ${monthLabel(awards[0].periodKey)}` : "Monthly award winners"} />
      <section className="mx-auto max-w-6xl px-4 py-12">
        {awards.length === 0 ? (
          <EmptyState title="No awards published yet" />
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {awards.map((a) => (
              <Card key={a.id} className="text-center">
                <div className="text-4xl">{ICONS[a.category] ?? "🏅"}</div>
                <p className="mt-2 text-xs font-semibold uppercase text-amber-600">{AWARD_LABELS[a.category]}</p>
                <div className="mt-2 flex justify-center"><Avatar name={`${a.player.firstName} ${a.player.lastName}`} src={a.player.photoUrl} size={56} /></div>
                <p className="mt-2 font-semibold">{a.player.firstName} {a.player.lastName}</p>
              </Card>
            ))}
          </div>
        )}
      </section>
    </>
  );
}

export const dynamic = "force-dynamic";

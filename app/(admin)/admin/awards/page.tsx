import { prisma, getAcademyId } from "@/lib/db";
import { requirePermission } from "@/lib/rbac";
import { PageHeader, Card, EmptyState, Avatar } from "@/components/ui";
import { SubmitButton } from "@/components/form";
import { runAwardsNow } from "@/lib/actions/rankings";
import { monthLabel } from "@/lib/utils";
import { AWARD_LABELS } from "@/lib/enums";

export const metadata = { title: "Awards" };

const ICONS: Record<string, string> = {
  PLAYER_OF_MONTH: "🏆", BEST_BATSMAN: "🏏", BEST_BOWLER: "🎯", BEST_ALL_ROUNDER: "⭐",
  BEST_FIELDER: "🧤", MOST_IMPROVED: "📈", BEST_ATTENDANCE: "✅",
};

export default async function AwardsPage() {
  await requirePermission("awards", "view");
  const academyId = await getAcademyId();

  const awards = await prisma.monthlyAward.findMany({
    where: { academyId },
    orderBy: [{ periodKey: "desc" }],
    include: { player: { select: { firstName: true, lastName: true, photoUrl: true, category: true } } },
  });

  const byPeriod = new Map<string, typeof awards>();
  for (const a of awards) {
    if (!byPeriod.has(a.periodKey)) byPeriod.set(a.periodKey, []);
    byPeriod.get(a.periodKey)!.push(a);
  }

  return (
    <div>
      <PageHeader
        title="Monthly Awards"
        subtitle="Auto-generated from the ranking engine"
        action={<form action={runAwardsNow.bind(null, undefined)}><SubmitButton className="bg-amber-600">Generate This Month</SubmitButton></form>}
      />

      {byPeriod.size === 0 ? (
        <EmptyState title="No awards generated yet" hint="Click ‘Generate This Month’ after some matches are played." />
      ) : (
        <div className="space-y-8">
          {[...byPeriod.entries()].map(([period, list]) => (
            <div key={period}>
              <h2 className="mb-3 text-lg font-semibold">{monthLabel(period)}</h2>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {list.map((a) => (
                  <Card key={a.id}>
                    <div className="flex items-center gap-3">
                      <span className="text-3xl">{ICONS[a.category] ?? "🏅"}</span>
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-semibold uppercase text-amber-600">{AWARD_LABELS[a.category]}</p>
                        <p className="flex items-center gap-2 font-semibold">
                          <Avatar name={`${a.player.firstName} ${a.player.lastName}`} src={a.player.photoUrl} size={28} />
                          {a.player.firstName} {a.player.lastName}
                        </p>
                        <p className="text-xs text-muted">{Math.round(a.score)} pts</p>
                      </div>
                    </div>
                  </Card>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

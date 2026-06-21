import { prisma } from "@/lib/db";
import { requireRole, getPlayerId } from "@/lib/rbac";
import { PageHeader, Card, EmptyState } from "@/components/ui";
import { monthLabel } from "@/lib/utils";
import { AWARD_LABELS } from "@/lib/enums";

export const metadata = { title: "Achievements" };

const ICONS: Record<string, string> = {
  PLAYER_OF_MONTH: "🏆", BEST_BATSMAN: "🏏", BEST_BOWLER: "🎯", BEST_ALL_ROUNDER: "⭐",
  BEST_FIELDER: "🧤", MOST_IMPROVED: "📈", BEST_ATTENDANCE: "✅",
};

export default async function PlayerAchievementsPage() {
  const user = await requireRole("PLAYER", "SUPER_ADMIN");
  const playerId = await getPlayerId(user.id);
  const awards = playerId ? await prisma.monthlyAward.findMany({ where: { playerId }, orderBy: { createdAt: "desc" } }) : [];

  return (
    <div>
      <PageHeader title="Achievements & Certificates" />
      {awards.length === 0 ? (
        <EmptyState title="No awards yet" hint="Keep performing to earn monthly awards!" />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {awards.map((a) => (
            <Card key={a.id} className="text-center">
              <div className="text-4xl">{ICONS[a.category] ?? "🏅"}</div>
              <p className="mt-2 font-semibold">{AWARD_LABELS[a.category]}</p>
              <p className="text-sm text-muted">{monthLabel(a.periodKey)}</p>
              <a href={`/api/players/${playerId}/card?award=${a.id}`} target="_blank" className="mt-3 inline-block text-xs font-medium text-primary">Download certificate →</a>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

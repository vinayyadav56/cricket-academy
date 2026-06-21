import { prisma } from "@/lib/db";
import { requireRole, getPlayerId } from "@/lib/rbac";
import { PageHeader, StatCard, Card, SectionTitle, EmptyState, Avatar } from "@/components/ui";
import { battingAverage, monthKey, strikeRate } from "@/lib/utils";

export const metadata = { title: "Player Dashboard" };

export default async function PlayerDashboard() {
  const user = await requireRole("PLAYER", "SUPER_ADMIN");
  const playerId = await getPlayerId(user.id);

  if (!playerId) {
    return (
      <div>
        <PageHeader title={`Hi, ${user.name?.split(" ")[0] ?? "Player"}`} />
        <EmptyState title="No player profile linked" hint="Ask the academy to link your profile." />
      </div>
    );
  }

  const [player, rank, recentAwards] = await Promise.all([
    prisma.player.findUnique({ where: { id: playerId }, include: { careerStats: true } }),
    prisma.rankingScore.findFirst({
      where: { playerId, period: "MONTHLY", periodKey: monthKey(), category: "OVERALL" },
    }),
    prisma.monthlyAward.findMany({ where: { playerId }, orderBy: { createdAt: "desc" }, take: 5 }),
  ]);

  const cs = player?.careerStats;

  return (
    <div>
      <div className="mb-6 flex items-center gap-4">
        <Avatar name={user.name ?? "Player"} src={player?.photoUrl} size={64} />
        <div>
          <h1 className="text-2xl font-bold">{player?.firstName} {player?.lastName}</h1>
          <p className="text-sm text-muted">{player?.category ?? "—"} · Reg {player?.registrationNo}</p>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="Matches" value={cs?.matches ?? 0} />
        <StatCard label="Runs" value={cs?.runs ?? 0} hint={`Avg ${battingAverage(cs?.runs ?? 0, (cs?.innings ?? 0) - (cs?.notOuts ?? 0))}`} />
        <StatCard label="Wickets" value={cs?.wickets ?? 0} />
        <StatCard label="Monthly Rank" value={rank?.rank ? `#${rank.rank}` : "—"} hint={monthKey()} />
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-2">
        <div>
          <SectionTitle>Batting</SectionTitle>
          <Card>
            <dl className="grid grid-cols-2 gap-3 text-sm">
              <Stat label="Innings" value={cs?.innings ?? 0} />
              <Stat label="High Score" value={cs?.highScore ?? 0} />
              <Stat label="Strike Rate" value={strikeRate(cs?.runs ?? 0, cs?.ballsFaced ?? 0)} />
              <Stat label="50s / 100s" value={`${cs?.fifties ?? 0} / ${cs?.hundreds ?? 0}`} />
              <Stat label="Fours" value={cs?.fours ?? 0} />
              <Stat label="Sixes" value={cs?.sixes ?? 0} />
            </dl>
          </Card>
        </div>
        <div>
          <SectionTitle>Achievements</SectionTitle>
          {recentAwards.length === 0 ? (
            <EmptyState title="No awards yet" hint="Keep performing to earn monthly awards!" />
          ) : (
            <div className="space-y-2">
              {recentAwards.map((a) => (
                <Card key={a.id}>
                  <p className="font-medium">🏆 {a.category.replace(/_/g, " ")}</p>
                  <p className="text-xs text-muted">{a.periodKey}</p>
                </Card>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex justify-between border-b border-line pb-1">
      <dt className="text-muted">{label}</dt>
      <dd className="font-semibold">{value}</dd>
    </div>
  );
}

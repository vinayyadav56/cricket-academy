import { prisma } from "@/lib/db";
import { requireRole, getPlayerId } from "@/lib/rbac";
import { PageHeader, Card, SectionTitle, EmptyState } from "@/components/ui";
import { battingAverage, strikeRate, economy, oversFromBalls } from "@/lib/utils";

export const metadata = { title: "My Stats" };

export default async function PlayerStatsPage() {
  const user = await requireRole("PLAYER", "SUPER_ADMIN");
  const playerId = await getPlayerId(user.id);
  const cs = playerId ? await prisma.playerCareerStats.findUnique({ where: { playerId } }) : null;

  if (!cs) return <div><PageHeader title="My Stats" /><EmptyState title="No stats yet" hint="Play some matches to build your career stats." /></div>;

  const rows = (items: [string, React.ReactNode][]) => (
    <dl className="grid grid-cols-2 gap-2 text-sm">
      {items.map(([k, v]) => (
        <div key={k} className="flex justify-between border-b border-line pb-1"><dt className="text-muted">{k}</dt><dd className="font-semibold">{v}</dd></div>
      ))}
    </dl>
  );

  return (
    <div>
      <PageHeader title="My Career Stats" />
      <div className="grid gap-6 lg:grid-cols-3">
        <Card><SectionTitle>Batting</SectionTitle>{rows([
          ["Matches", cs.matches], ["Innings", cs.innings], ["Runs", cs.runs],
          ["Average", battingAverage(cs.runs, cs.innings - cs.notOuts)], ["Strike Rate", strikeRate(cs.runs, cs.ballsFaced)],
          ["High Score", cs.highScore], ["50s", cs.fifties], ["100s", cs.hundreds], ["4s / 6s", `${cs.fours} / ${cs.sixes}`],
        ])}</Card>
        <Card><SectionTitle>Bowling</SectionTitle>{rows([
          ["Overs", oversFromBalls(cs.ballsBowled)], ["Wickets", cs.wickets], ["Runs Conceded", cs.runsConceded],
          ["Economy", economy(cs.runsConceded, cs.ballsBowled)], ["Best", cs.bestBowlingWkts ? `${cs.bestBowlingWkts}/${cs.bestBowlingRuns}` : "—"],
        ])}</Card>
        <Card><SectionTitle>Fielding & Honours</SectionTitle>{rows([
          ["Catches", cs.catches], ["Run Outs", cs.runOuts], ["Stumpings", cs.stumpings], ["Man of the Match", cs.manOfMatch],
        ])}</Card>
      </div>
    </div>
  );
}

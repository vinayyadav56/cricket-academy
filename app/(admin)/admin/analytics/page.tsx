import { prisma, getAcademyId } from "@/lib/db";
import { requirePermission } from "@/lib/rbac";
import { PageHeader, Card, SectionTitle, EmptyState } from "@/components/ui";
import { BarCard } from "@/components/charts";

export const metadata = { title: "Analytics" };

export default async function AnalyticsPage() {
  await requirePermission("analytics", "view");
  const academyId = await getAcademyId();

  const players = await prisma.player.findMany({
    where: { academyId, careerStats: { isNot: null } },
    include: { careerStats: true },
  });

  const withStats = players.filter((p) => p.careerStats && p.careerStats.matches > 0);

  const topRuns = [...withStats]
    .sort((a, b) => (b.careerStats!.runs) - (a.careerStats!.runs))
    .slice(0, 8)
    .map((p) => ({ name: p.firstName, runs: p.careerStats!.runs }));

  const topWickets = [...withStats]
    .sort((a, b) => (b.careerStats!.wickets) - (a.careerStats!.wickets))
    .slice(0, 8)
    .map((p) => ({ name: p.firstName, wickets: p.careerStats!.wickets }));

  // Fitness distribution across active players.
  const buckets = [
    { name: "0–60", min: 0, max: 60 },
    { name: "61–75", min: 61, max: 75 },
    { name: "76–85", min: 76, max: 85 },
    { name: "86–100", min: 86, max: 100 },
  ];
  const fitnessData = buckets.map((b) => ({ name: b.name, players: players.filter((p) => p.fitnessScore >= b.min && p.fitnessScore <= b.max).length }));

  return (
    <div>
      <PageHeader title="Performance Analytics" subtitle="Academy-wide batting, bowling & fitness insights" />

      {withStats.length === 0 ? (
        <EmptyState title="No performance data yet" hint="Play and complete matches to populate analytics." />
      ) : (
        <div className="grid gap-6 lg:grid-cols-2">
          <Card>
            <SectionTitle>Top Run Scorers</SectionTitle>
            <BarCard data={topRuns} xKey="name" yKey="runs" />
          </Card>
          <Card>
            <SectionTitle>Top Wicket Takers</SectionTitle>
            <BarCard data={topWickets} xKey="name" yKey="wickets" color="#7c3aed" />
          </Card>
          <Card className="lg:col-span-2">
            <SectionTitle>Fitness Distribution</SectionTitle>
            <BarCard data={fitnessData} xKey="name" yKey="players" color="#d97706" />
          </Card>
        </div>
      )}
    </div>
  );
}

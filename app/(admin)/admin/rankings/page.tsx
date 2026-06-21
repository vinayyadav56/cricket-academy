import { prisma, getAcademyId } from "@/lib/db";
import { requirePermission } from "@/lib/rbac";
import { PageHeader, Card, SectionTitle, Table, THead, TH, TR, TD, EmptyState, Avatar, Badge } from "@/components/ui";
import { SubmitButton } from "@/components/form";
import { FilterSelect } from "@/components/list-toolbar";
import { runRankingsNow, runAwardsNow, updateFormula } from "@/lib/actions/rankings";
import { monthKey, monthLabel } from "@/lib/utils";
import { RANK_CATEGORY_LABELS } from "@/lib/enums";

export const metadata = { title: "Rankings" };

export default async function RankingsPage({ searchParams }: { searchParams: Promise<{ category?: string }> }) {
  await requirePermission("rankings", "view");
  const academyId = await getAcademyId();
  const sp = await searchParams;
  const category = (sp.category as never) || "OVERALL";
  const pk = monthKey();

  const [formula, scores] = await Promise.all([
    prisma.rankingFormula.findFirst({ where: { academyId, isActive: true } }),
    prisma.rankingScore.findMany({
      where: { academyId, period: "MONTHLY", periodKey: pk, category },
      orderBy: [{ rank: "asc" }, { score: "desc" }],
      take: 50,
      include: { player: { select: { firstName: true, lastName: true, photoUrl: true, category: true } } },
    }),
  ]);

  const f = formula;
  const weights: [string, string, number][] = [
    ["weightRuns", "Runs", f?.weightRuns ?? 1],
    ["weightWickets", "Wickets", f?.weightWickets ?? 20],
    ["weightCatches", "Catches", f?.weightCatches ?? 8],
    ["weightRunOuts", "Run Outs", f?.weightRunOuts ?? 6],
    ["weightStumpings", "Stumpings", f?.weightStumpings ?? 8],
    ["weightFitness", "Fitness", f?.weightFitness ?? 0.5],
    ["weightAttendance", "Attendance %", f?.weightAttendance ?? 0.3],
    ["weightStrikeRate", "Strike Rate", f?.weightStrikeRate ?? 0.2],
    ["weightEconomy", "Economy", f?.weightEconomy ?? 0.2],
  ];

  return (
    <div>
      <PageHeader
        title="Player Rankings"
        subtitle={`BCCI-style rankings · ${monthLabel(pk)}`}
        action={
          <>
            <form action={runRankingsNow.bind(null, undefined)}><SubmitButton>Recompute</SubmitButton></form>
            <form action={runAwardsNow.bind(null, undefined)}><SubmitButton className="bg-amber-600">Generate Awards</SubmitButton></form>
          </>
        }
      />

      <details className="mb-6">
        <summary className="cursor-pointer text-sm font-medium text-primary">⚙️ Customize ranking formula</summary>
        <Card className="mt-3">
          <SectionTitle>Ranking Formula (weights)</SectionTitle>
          <form action={updateFormula} className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-3">
              {weights.map(([name, label, val]) => (
                <div key={name}>
                  <label className="lbl">{label}</label>
                  <input type="number" step="0.1" name={name} defaultValue={val} className="field" />
                </div>
              ))}
              <div>
                <label className="lbl">Min matches for rank</label>
                <input type="number" name="minMatches" defaultValue={f?.minMatches ?? 0} className="field" />
              </div>
            </div>
            <p className="text-xs text-muted">Score = runs×w + wickets×w + catches×w + … + fitness×w + attendance%×w. Saving recomputes this month.</p>
            <SubmitButton>Save Formula & Recompute</SubmitButton>
          </form>
        </Card>
      </details>

      <div className="mb-4">
        <FilterSelect paramKey="category" allLabel="Overall" options={Object.entries(RANK_CATEGORY_LABELS).map(([v, label]) => ({ value: v, label }))} />
      </div>

      {scores.length === 0 ? (
        <EmptyState title="No rankings yet" hint="Complete a match or click Recompute to generate rankings." />
      ) : (
        <Table>
          <THead><TR><TH>Rank</TH><TH>Player</TH><TH>Category</TH><TH>Score</TH></TR></THead>
          <tbody>
            {scores.map((s) => (
              <TR key={s.id}>
                <TD className="font-bold">{s.rank ? `#${s.rank}` : "—"}</TD>
                <TD>
                  <span className="flex items-center gap-2">
                    <Avatar name={`${s.player.firstName} ${s.player.lastName}`} src={s.player.photoUrl} size={28} />
                    {s.player.firstName} {s.player.lastName}
                  </span>
                </TD>
                <TD>{s.player.category ? <Badge tone="blue">{s.player.category}</Badge> : "—"}</TD>
                <TD className="font-semibold text-primary">{Math.round(s.score)}</TD>
              </TR>
            ))}
          </tbody>
        </Table>
      )}
    </div>
  );
}

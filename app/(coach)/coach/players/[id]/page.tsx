import { notFound, redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { requireRole } from "@/lib/rbac";
import { getCoachScope } from "@/lib/coach";
import { PageHeader, Card, StatCard, SectionTitle, Avatar } from "@/components/ui";
import { EvaluationForm } from "@/components/evaluations/evaluation-form";
import { EvaluationList } from "@/components/evaluations/evaluation-list";
import { battingAverage, strikeRate, economy } from "@/lib/utils";
import { PLAYING_ROLE_LABELS } from "@/lib/enums";

export default async function CoachPlayerPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireRole("COACH", "SUPER_ADMIN");
  const { id } = await params;
  if (user.role === "COACH") {
    const { playerIds } = await getCoachScope(user.id);
    if (!playerIds.includes(id)) redirect("/coach/players");
  }

  const player = await prisma.player.findUnique({
    where: { id },
    include: { careerStats: true, evaluations: { orderBy: { createdAt: "desc" }, include: { coach: { include: { user: { select: { name: true } } } } } } },
  });
  if (!player) notFound();
  const cs = player.careerStats;

  return (
    <div>
      <div className="mb-6 flex items-center gap-4">
        <Avatar name={`${player.firstName} ${player.lastName}`} src={player.photoUrl} size={64} />
        <div>
          <h1 className="text-2xl font-bold">{player.firstName} {player.lastName}</h1>
          <p className="text-sm text-muted">{PLAYING_ROLE_LABELS[player.playingRole]} · {player.category ?? "—"} · {player.registrationNo}</p>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
        <StatCard label="Matches" value={cs?.matches ?? 0} />
        <StatCard label="Runs" value={cs?.runs ?? 0} hint={`Avg ${battingAverage(cs?.runs ?? 0, (cs?.innings ?? 0) - (cs?.notOuts ?? 0))}`} />
        <StatCard label="SR" value={strikeRate(cs?.runs ?? 0, cs?.ballsFaced ?? 0)} />
        <StatCard label="Wickets" value={cs?.wickets ?? 0} hint={`Econ ${economy(cs?.runsConceded ?? 0, cs?.ballsBowled ?? 0)}`} />
        <StatCard label="Fitness" value={player.fitnessScore} />
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-2">
        <Card><SectionTitle>Add Feedback</SectionTitle><EvaluationForm playerId={id} /></Card>
        <div><SectionTitle>Feedback History</SectionTitle><EvaluationList items={player.evaluations} /></div>
      </div>
    </div>
  );
}

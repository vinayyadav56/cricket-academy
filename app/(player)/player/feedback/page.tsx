import { prisma } from "@/lib/db";
import { requireRole, getPlayerId } from "@/lib/rbac";
import { PageHeader, EmptyState } from "@/components/ui";
import { EvaluationList } from "@/components/evaluations/evaluation-list";

export const metadata = { title: "Coach Feedback" };

export default async function PlayerFeedbackPage() {
  const user = await requireRole("PLAYER", "SUPER_ADMIN");
  const playerId = await getPlayerId(user.id);
  const evaluations = playerId
    ? await prisma.evaluation.findMany({
        where: { playerId, visibleToParent: true },
        orderBy: { createdAt: "desc" },
        include: { coach: { include: { user: { select: { name: true } } } } },
      })
    : [];

  return (
    <div className="max-w-3xl">
      <PageHeader title="Coach Feedback" subtitle="Notes and ratings from your coaches" />
      {!playerId ? <EmptyState title="No player profile linked" /> : <EvaluationList items={evaluations} />}
    </div>
  );
}

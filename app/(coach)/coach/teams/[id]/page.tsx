import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { requireRole, getCoachId } from "@/lib/rbac";
import { PageHeader, Card, Avatar, Badge, EmptyState } from "@/components/ui";
import { PLAYING_ROLE_LABELS } from "@/lib/enums";

export default async function CoachTeamDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireRole("COACH", "SUPER_ADMIN");
  const coachId = await getCoachId(user.id);
  const { id } = await params;

  const team = await prisma.team.findFirst({
    where: { id, ...(user.role === "COACH" ? { coachId: coachId ?? "__none__" } : {}) },
    include: { members: { include: { player: { select: { id: true, firstName: true, lastName: true, photoUrl: true, playingRole: true } } }, orderBy: { roleInTeam: "asc" } } },
  });
  if (!team) notFound();

  return (
    <div>
      <PageHeader title={team.name} subtitle={`${team.ageGroup ?? "Squad"} · ${team.members.length} players`} />
      {team.members.length === 0 ? (
        <EmptyState title="No players in this squad yet" />
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {team.members.map((m) => (
            <Card key={m.id}>
              <div className="flex items-center gap-3">
                <Avatar name={`${m.player.firstName} ${m.player.lastName}`} src={m.player.photoUrl} size={44} />
                <div className="min-w-0 flex-1">
                  <Link href={`/coach/players/${m.player.id}`} className="font-medium hover:text-primary">{m.player.firstName} {m.player.lastName}</Link>
                  <p className="text-xs text-muted">{PLAYING_ROLE_LABELS[m.player.playingRole]}</p>
                </div>
                {m.roleInTeam !== "PLAYER" && <Badge tone="amber">{m.roleInTeam.replace(/_/g, " ")}</Badge>}
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

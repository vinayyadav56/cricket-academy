import Link from "next/link";
import { notFound } from "next/navigation";
import { FileText } from "lucide-react";
import { prisma, getAcademyId } from "@/lib/db";
import { requirePermission } from "@/lib/rbac";
import { PageHeader, Card, SectionTitle, Avatar, StatusBadge, EmptyState, Button, Badge } from "@/components/ui";
import { DeleteButton } from "@/components/delete-button";
import { setPlayerFeatured } from "@/lib/actions/marketing";
import { PlayerForm } from "@/components/players/player-form";
import { DocumentUploader } from "@/components/players/document-uploader";
import { EvaluationForm } from "@/components/evaluations/evaluation-form";
import { EvaluationList } from "@/components/evaluations/evaluation-list";
import { updatePlayer, deletePlayer } from "@/lib/actions/players";
import { ageFrom, formatDate, battingAverage, strikeRate } from "@/lib/utils";
import { PLAYER_STATUS_LABELS } from "@/lib/enums";

export default async function PlayerDetailPage({ params }: { params: Promise<{ id: string }> }) {
  await requirePermission("players", "view");
  const academyId = await getAcademyId();
  const { id } = await params;

  const player = await prisma.player.findFirst({
    where: { id, academyId },
    include: {
      documents: { orderBy: { createdAt: "desc" } },
      careerStats: true,
      teamMembers: { include: { team: { select: { id: true, name: true } } } },
      parents: { include: { parent: { include: { user: { select: { name: true } } } } } },
      evaluations: { orderBy: { createdAt: "desc" }, include: { coach: { include: { user: { select: { name: true } } } } } },
    },
  });
  if (!player) notFound();

  const cs = player.careerStats;

  return (
    <div>
      <PageHeader
        title={`${player.firstName} ${player.lastName}`}
        subtitle={`Reg ${player.registrationNo} · ${player.category ?? "—"} · ${ageFrom(player.dob) ?? "?"} yrs`}
        action={
          <>
            <StatusBadge status={player.status} map={PLAYER_STATUS_LABELS} />
            {player.isFeatured && <Badge tone="amber">★ Featured</Badge>}
            <form action={setPlayerFeatured.bind(null, id, !player.isFeatured)}>
              <Button type="submit" variant="outline" size="sm">{player.isFeatured ? "Unfeature" : "Feature on site"}</Button>
            </form>
            <DeleteButton action={deletePlayer.bind(null, id)} label="Delete" />
          </>
        }
      />

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Edit form */}
        <div className="lg:col-span-2">
          <Card>
            <PlayerForm action={updatePlayer.bind(null, id)} player={player} submitLabel="Update Player" />
          </Card>
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          <Card>
            <div className="flex flex-col items-center text-center">
              <Avatar name={`${player.firstName} ${player.lastName}`} src={player.photoUrl} size={80} />
              <h3 className="mt-3 font-semibold">{player.firstName} {player.lastName}</h3>
              <p className="text-xs text-muted">Joined {formatDate(player.joinedAt)}</p>
            </div>
            {player.teamMembers.length > 0 && (
              <div className="mt-4 border-t border-line pt-3 text-sm">
                <p className="mb-1 text-xs font-semibold uppercase text-muted">Teams</p>
                {player.teamMembers.map((tm) => (
                  <Link key={tm.id} href={`/admin/teams/${tm.team.id}`} className="block hover:text-primary">
                    {tm.team.name} · {tm.roleInTeam.replace(/_/g, " ")}
                  </Link>
                ))}
              </div>
            )}
            {player.parents.length > 0 && (
              <div className="mt-4 border-t border-line pt-3 text-sm">
                <p className="mb-1 text-xs font-semibold uppercase text-muted">Linked Parents</p>
                {player.parents.map((pc) => (
                  <p key={pc.id}>{pc.parent.user.name} ({pc.relation})</p>
                ))}
              </div>
            )}
          </Card>

          <Card>
            <SectionTitle>Career Stats</SectionTitle>
            <div className="grid grid-cols-3 gap-2 text-center text-sm">
              <Stat label="Matches" value={cs?.matches ?? 0} />
              <Stat label="Runs" value={cs?.runs ?? 0} />
              <Stat label="Wickets" value={cs?.wickets ?? 0} />
              <Stat label="Avg" value={battingAverage(cs?.runs ?? 0, (cs?.innings ?? 0) - (cs?.notOuts ?? 0))} />
              <Stat label="SR" value={strikeRate(cs?.runs ?? 0, cs?.ballsFaced ?? 0)} />
              <Stat label="HS" value={cs?.highScore ?? 0} />
            </div>
          </Card>

          <Card>
            <SectionTitle>Documents</SectionTitle>
            <DocumentUploader playerId={id} />
            <div className="mt-3 space-y-2">
              {player.documents.length === 0 ? (
                <p className="text-sm text-muted">No documents uploaded.</p>
              ) : (
                player.documents.map((doc) => (
                  <a key={doc.id} href={doc.url} target="_blank" rel="noreferrer" className="flex items-center gap-2 rounded-lg border border-line p-2 text-sm hover:bg-surface-2">
                    <FileText size={16} className="text-muted" />
                    <span className="flex-1">{doc.label}</span>
                    {doc.verified && <span className="text-xs text-emerald-600">✓ Verified</span>}
                  </a>
                ))
              )}
            </div>
          </Card>
        </div>
      </div>

      {/* Coach feedback */}
      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Card>
          <SectionTitle>Add Coach Feedback</SectionTitle>
          <EvaluationForm playerId={id} />
        </Card>
        <div>
          <SectionTitle>Feedback History</SectionTitle>
          <EvaluationList items={player.evaluations} playerId={id} />
        </div>
      </div>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="rounded-lg bg-surface-2 p-2">
      <p className="text-lg font-bold">{value}</p>
      <p className="text-[10px] uppercase text-muted">{label}</p>
    </div>
  );
}

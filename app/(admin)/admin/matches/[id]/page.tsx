import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma, getAcademyId } from "@/lib/db";
import { requirePermission } from "@/lib/rbac";
import { PageHeader, Card, SectionTitle, StatusBadge, LinkButton, Button } from "@/components/ui";
import { DeleteButton } from "@/components/delete-button";
import { SquadPicker } from "@/components/matches/squad-picker";
import { Scorecard } from "@/components/matches/scorecard";
import { startMatch, completeMatch, deleteMatch } from "@/lib/actions/matches";
import { formatDate, oversFromBalls } from "@/lib/utils";
import { MATCH_STATUS_LABELS, MATCH_TYPE_LABELS } from "@/lib/enums";

export default async function MatchDetailPage({ params }: { params: Promise<{ id: string }> }) {
  await requirePermission("matches", "view");
  const academyId = await getAcademyId();
  const { id } = await params;

  const match = await prisma.match.findFirst({
    where: { id, academyId },
    include: {
      homeTeam: { include: { members: { include: { player: { select: { id: true, firstName: true, lastName: true } } } } } },
      awayTeam: { include: { members: { include: { player: { select: { id: true, firstName: true, lastName: true } } } } } },
      players: true,
      innings: { orderBy: { inningsNo: "asc" } },
      stats: { include: { player: { select: { firstName: true, lastName: true } } } },
    },
  });
  if (!match) notFound();

  const homePlayers = match.homeTeam.members.map((m) => m.player);
  const awayPlayers = match.awayTeam?.members.map((m) => m.player) ?? [];
  const homeSelected = match.players.filter((p) => p.side === "HOME").map((p) => p.playerId);
  const awaySelected = match.players.filter((p) => p.side === "AWAY").map((p) => p.playerId);
  const momOptions = match.players.map((mp) => {
    const p = [...homePlayers, ...awayPlayers].find((x) => x.id === mp.playerId);
    return p ? { id: p.id, name: `${p.firstName} ${p.lastName}` } : null;
  }).filter(Boolean) as { id: string; name: string }[];

  return (
    <div>
      <PageHeader
        title={match.title}
        subtitle={`${MATCH_TYPE_LABELS[match.matchType]} · ${formatDate(match.scheduledAt)} · ${match.venue ?? "TBD"}`}
        action={
          <>
            <StatusBadge status={match.status} map={MATCH_STATUS_LABELS} />
            {(match.status === "LIVE" || match.status === "INNINGS_BREAK") && <LinkButton href={`/admin/matches/${id}/score`}>Open Scorer</LinkButton>}
            <DeleteButton action={deleteMatch.bind(null, id)} iconOnly />
          </>
        }
      />

      {/* Innings summary */}
      {match.innings.length > 0 && (
        <div className="mb-6 grid gap-3 sm:grid-cols-2">
          {match.innings.map((inn) => (
            <Card key={inn.id}>
              <p className="text-xs uppercase text-muted">Innings {inn.inningsNo} · {inn.battingSide === "HOME" ? match.homeTeam.name : match.awayTeam?.name ?? match.opponentName}</p>
              <p className="text-2xl font-bold">{inn.totalRuns}/{inn.wickets} <span className="text-sm font-normal text-muted">({oversFromBalls(inn.legalBalls)} ov)</span></p>
              {inn.target && <p className="text-xs text-muted">Target: {inn.target}</p>}
            </Card>
          ))}
        </div>
      )}

      {match.resultText && (
        <div className="mb-6 rounded-xl bg-brand-700 px-5 py-3 text-white">
          <p className="font-semibold">{match.resultText}</p>
        </div>
      )}

      {/* Setup (scheduled) */}
      {match.status === "SCHEDULED" && (
        <div className="space-y-6">
          <Card>
            <SectionTitle>Academy XI ({match.homeTeam.name})</SectionTitle>
            <SquadPicker matchId={id} side="HOME" players={homePlayers} selected={homeSelected} />
          </Card>
          {match.awayTeam && (
            <Card>
              <SectionTitle>Opponent XI ({match.awayTeam.name})</SectionTitle>
              <SquadPicker matchId={id} side="AWAY" players={awayPlayers} selected={awaySelected} />
            </Card>
          )}
          <form action={startMatch.bind(null, id)}>
            <Button type="submit" disabled={homeSelected.length === 0}>🏏 Start Match</Button>
            {homeSelected.length === 0 && <p className="mt-1 text-xs text-muted">Select and save the academy XI first.</p>}
          </form>
        </div>
      )}

      {/* Complete (live / break) */}
      {(match.status === "LIVE" || match.status === "INNINGS_BREAK") && (
        <Card>
          <SectionTitle>Complete Match</SectionTitle>
          <form action={completeMatch.bind(null, id)} className="space-y-3">
            <div className="grid gap-3 sm:grid-cols-3">
              <div>
                <label className="lbl">Winner</label>
                <select name="winnerTeam" className="field">
                  <option value="HOME">{match.homeTeam.name}</option>
                  <option value="AWAY">{match.awayTeam?.name ?? match.opponentName ?? "Opponent"}</option>
                  <option value="TIE">Tie</option>
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className="lbl">Result summary</label>
                <input name="resultText" className="field" placeholder="Academy won by 5 wickets" />
              </div>
              <div className="sm:col-span-3">
                <label className="lbl">Man of the Match</label>
                <select name="manOfMatchId" className="field">
                  <option value="">—</option>
                  {momOptions.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
                </select>
              </div>
            </div>
            <Button type="submit" variant="primary">Finish & Compute Stats</Button>
          </form>
        </Card>
      )}

      {/* Scorecard (completed) */}
      {match.status === "COMPLETED" && (
        <Scorecard stats={match.stats} />
      )}
    </div>
  );
}

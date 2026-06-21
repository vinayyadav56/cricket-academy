import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { requireScorer, getCoachId } from "@/lib/rbac";
import { PageHeader, Card, SectionTitle, StatusBadge, Button } from "@/components/ui";
import { SquadPicker } from "@/components/matches/squad-picker";
import { ScoringConsole } from "@/components/scoring/console";
import { Scorecard } from "@/components/matches/scorecard";
import { startMatch, completeMatch } from "@/lib/actions/matches";
import { oversFromBalls } from "@/lib/utils";
import { MATCH_STATUS_LABELS } from "@/lib/enums";

export const metadata = { title: "Score Match" };

export default async function CoachScorePage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireScorer();
  const { id } = await params;

  const match = await prisma.match.findUnique({
    where: { id },
    include: {
      homeTeam: { include: { members: { include: { player: { select: { id: true, firstName: true, lastName: true } } } } } },
      awayTeam: { include: { members: { include: { player: { select: { id: true, firstName: true, lastName: true } } } } } },
      players: { include: { player: { select: { id: true, firstName: true, lastName: true } } } },
      innings: { orderBy: { inningsNo: "asc" } },
      stats: { include: { player: { select: { firstName: true, lastName: true } } } },
    },
  });
  if (!match) notFound();

  // Coach can only score their own teams' matches.
  if (user.role === "COACH") {
    const coachId = await getCoachId(user.id);
    const myTeams = new Set((await prisma.team.findMany({ where: { coachId: coachId ?? "" }, select: { id: true } })).map((t) => t.id));
    if (!myTeams.has(match.homeTeamId) && !(match.awayTeamId && myTeams.has(match.awayTeamId))) redirect("/coach/matches");
  }

  const homePlayers = match.homeTeam.members.map((m: any) => m.player);
  const awayPlayers = match.awayTeam?.members.map((m) => m.player) ?? [];
  const homeSelected = match.players.filter((p) => p.side === "HOME").map((p) => p.playerId);
  const awaySelected = match.players.filter((p) => p.side === "AWAY").map((p) => p.playerId);
  const momOptions = match.players.map((mp) => {
    const p = [...homePlayers, ...awayPlayers].find((x: any) => x.id === mp.playerId);
    return p ? { id: p.id, name: `${p.firstName} ${p.lastName}` } : null;
  }).filter(Boolean) as { id: string; name: string }[];

  const header = (
    <PageHeader title={match.title} subtitle={MATCH_STATUS_LABELS[match.status]} action={<Link href="/coach/matches" className="text-sm text-primary">← Matches</Link>} />
  );

  if (match.status === "COMPLETED") {
    return (
      <div>{header}
        {match.resultText && <div className="mb-6 rounded-xl bg-brand-700 px-5 py-3 text-white"><p className="font-semibold">{match.resultText}</p></div>}
        <Scorecard stats={match.stats} />
      </div>
    );
  }

  if (match.status === "SCHEDULED") {
    return (
      <div>{header}
        <div className="space-y-6">
          <Card><SectionTitle>Academy XI ({match.homeTeam.name})</SectionTitle><SquadPicker matchId={id} side="HOME" players={homePlayers} selected={homeSelected} /></Card>
          {match.awayTeam && <Card><SectionTitle>Opponent XI ({match.awayTeam.name})</SectionTitle><SquadPicker matchId={id} side="AWAY" players={awayPlayers} selected={awaySelected} /></Card>}
          <form action={startMatch.bind(null, id)}>
            <Button type="submit" disabled={homeSelected.length === 0}>🏏 Start Match</Button>
            {homeSelected.length === 0 && <p className="mt-1 text-xs text-muted">Select and save the academy XI first.</p>}
          </form>
        </div>
      </div>
    );
  }

  // LIVE / INNINGS_BREAK
  const innings = match.innings.find((i) => i.id === match.currentInningsId) ?? match.innings.at(-1);
  if (!innings) redirect("/coach/matches");
  const opt = (side: string) => match.players.filter((p) => p.side === side).map((p) => ({ id: p.player.id, name: `${p.player.firstName} ${p.player.lastName}` }));
  const battingOptions = opt(innings.battingSide);
  const bowlingOptions = opt(innings.battingSide === "HOME" ? "AWAY" : "HOME");
  const recent = await prisma.ballEvent.findMany({ where: { inningsId: innings.id }, orderBy: { sequence: "desc" }, take: 12, select: { commentary: true, overNo: true, ballNo: true } });

  return (
    <div>{header}
      <div className="mb-4 grid gap-3 sm:grid-cols-2">
        {match.innings.map((inn) => (
          <Card key={inn.id}>
            <p className="text-xs uppercase text-muted">Innings {inn.inningsNo}</p>
            <p className="text-2xl font-bold">{inn.totalRuns}/{inn.wickets} <span className="text-sm font-normal text-muted">({oversFromBalls(inn.legalBalls)} ov)</span></p>
          </Card>
        ))}
      </div>
      <ScoringConsole
        matchId={id}
        score={{ totalRuns: innings.totalRuns, wickets: innings.wickets, legalBalls: innings.legalBalls, target: innings.target }}
        battingOptions={battingOptions} bowlingOptions={bowlingOptions}
        current={{ strikerId: innings.strikerId, nonStrikerId: innings.nonStrikerId, bowlerId: innings.bowlerId }}
        recent={recent}
      />
      <Card className="mt-6">
        <SectionTitle>Complete Match</SectionTitle>
        <form action={completeMatch.bind(null, id)} className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-3">
            <div><label className="lbl">Winner</label><select name="winnerTeam" className="field"><option value="HOME">{match.homeTeam.name}</option><option value="AWAY">{match.awayTeam?.name ?? match.opponentName ?? "Opponent"}</option><option value="TIE">Tie</option></select></div>
            <div className="sm:col-span-2"><label className="lbl">Result</label><input name="resultText" className="field" placeholder="Academy won by 5 wickets" /></div>
            <div className="sm:col-span-3"><label className="lbl">Man of the Match</label><select name="manOfMatchId" className="field"><option value="">—</option>{momOptions.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}</select></div>
          </div>
          <Button type="submit">Finish & Compute Stats</Button>
        </form>
      </Card>
    </div>
  );
}

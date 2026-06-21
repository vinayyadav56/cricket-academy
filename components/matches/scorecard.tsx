import { Table, THead, TH, TR, TD, SectionTitle } from "@/components/ui";
import { strikeRate, economy, oversFromBalls } from "@/lib/utils";

type Stat = {
  player: { firstName: string; lastName: string };
  runs: number; ballsFaced: number; fours: number; sixes: number; isOut: boolean;
  ballsBowled: number; runsConceded: number; wickets: number; maidens: number;
  catches: number; runOuts: number; stumpings: number;
};

export function Scorecard({ stats }: { stats: Stat[] }) {
  const batters = stats.filter((s) => s.ballsFaced > 0 || s.isOut).sort((a, b) => b.runs - a.runs);
  const bowlers = stats.filter((s) => s.ballsBowled > 0).sort((a, b) => b.wickets - a.wickets);
  const fielders = stats.filter((s) => s.catches + s.runOuts + s.stumpings > 0);

  return (
    <div className="space-y-6">
      <div>
        <SectionTitle>Batting</SectionTitle>
        <Table>
          <THead><TR><TH>Batter</TH><TH>R</TH><TH>B</TH><TH>4s</TH><TH>6s</TH><TH>SR</TH><TH></TH></TR></THead>
          <tbody>
            {batters.map((s, i) => (
              <TR key={i}>
                <TD className="font-medium">{s.player.firstName} {s.player.lastName}</TD>
                <TD className="font-bold">{s.runs}</TD>
                <TD>{s.ballsFaced}</TD>
                <TD>{s.fours}</TD>
                <TD>{s.sixes}</TD>
                <TD>{strikeRate(s.runs, s.ballsFaced)}</TD>
                <TD className="text-xs text-muted">{s.isOut ? "out" : "not out"}</TD>
              </TR>
            ))}
            {batters.length === 0 && <TR><TD className="text-muted">No batting data</TD></TR>}
          </tbody>
        </Table>
      </div>

      <div>
        <SectionTitle>Bowling</SectionTitle>
        <Table>
          <THead><TR><TH>Bowler</TH><TH>O</TH><TH>M</TH><TH>R</TH><TH>W</TH><TH>Econ</TH></TR></THead>
          <tbody>
            {bowlers.map((s, i) => (
              <TR key={i}>
                <TD className="font-medium">{s.player.firstName} {s.player.lastName}</TD>
                <TD>{oversFromBalls(s.ballsBowled)}</TD>
                <TD>{s.maidens}</TD>
                <TD>{s.runsConceded}</TD>
                <TD className="font-bold">{s.wickets}</TD>
                <TD>{economy(s.runsConceded, s.ballsBowled)}</TD>
              </TR>
            ))}
            {bowlers.length === 0 && <TR><TD className="text-muted">No bowling data</TD></TR>}
          </tbody>
        </Table>
      </div>

      {fielders.length > 0 && (
        <div>
          <SectionTitle>Fielding</SectionTitle>
          <div className="flex flex-wrap gap-2 text-sm">
            {fielders.map((s, i) => (
              <span key={i} className="rounded-lg bg-surface-2 px-3 py-1">
                {s.player.firstName} {s.player.lastName}: {[s.catches && `${s.catches}c`, s.runOuts && `${s.runOuts} ro`, s.stumpings && `${s.stumpings} st`].filter(Boolean).join(", ")}
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

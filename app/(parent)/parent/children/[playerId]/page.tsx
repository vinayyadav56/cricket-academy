import { notFound } from "next/navigation";
import { FileText } from "lucide-react";
import { prisma } from "@/lib/db";
import { requireRole, requireOwnChild } from "@/lib/rbac";
import { PageHeader, Card, StatCard, SectionTitle, Avatar, Table, THead, TH, TR, TD, EmptyState, StatusBadge, LinkButton } from "@/components/ui";
import { EvaluationList } from "@/components/evaluations/evaluation-list";
import { getRankingBreakdown } from "@/lib/ranking/breakdown";
import { battingAverage, strikeRate, economy, formatDate, formatMoney } from "@/lib/utils";
import { PLAYING_ROLE_LABELS, INVOICE_STATUS_LABELS } from "@/lib/enums";

export default async function ChildDetailPage({ params }: { params: Promise<{ playerId: string }> }) {
  const user = await requireRole("PARENT", "SUPER_ADMIN");
  const { playerId } = await params;
  await requireOwnChild(user, playerId);

  const [player, breakdown] = await Promise.all([
    prisma.player.findUnique({
      where: { id: playerId },
      include: {
        careerStats: true,
        matchStats: { include: { match: { select: { title: true, endedAt: true } } }, orderBy: { id: "desc" }, take: 10 },
        attendance: { select: { status: true } },
        awards: { orderBy: { createdAt: "desc" } },
        documents: { orderBy: { createdAt: "desc" } },
        teamMembers: { include: { team: { select: { name: true } } } },
        invoices: { orderBy: { createdAt: "desc" }, take: 5 },
        evaluations: { where: { visibleToParent: true }, orderBy: { createdAt: "desc" }, include: { coach: { include: { user: { select: { name: true } } } } } },
      },
    }),
    getRankingBreakdown(playerId),
  ]);
  if (!player) notFound();

  const cs = player.careerStats;
  const present = player.attendance.filter((a) => a.status === "PRESENT" || a.status === "LATE").length;
  const attPct = player.attendance.length ? Math.round((present / player.attendance.length) * 100) : 0;
  const dues = player.invoices.filter((i) => i.status !== "PAID").reduce((s, i) => s + (i.totalMinor - i.paidMinor), 0);

  return (
    <div>
      <div className="mb-6 flex items-center gap-4">
        <Avatar name={`${player.firstName} ${player.lastName}`} src={player.photoUrl} size={64} />
        <div>
          <h1 className="text-2xl font-bold">{player.firstName} {player.lastName}</h1>
          <p className="text-sm text-muted">{PLAYING_ROLE_LABELS[player.playingRole]} · {player.category ?? "—"} · {player.registrationNo} · {player.teamMembers.map((t) => t.team.name).join(", ") || "No team"}</p>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
        <StatCard label="Matches" value={cs?.matches ?? 0} />
        <StatCard label="Runs" value={cs?.runs ?? 0} hint={`Avg ${battingAverage(cs?.runs ?? 0, (cs?.innings ?? 0) - (cs?.notOuts ?? 0))} · SR ${strikeRate(cs?.runs ?? 0, cs?.ballsFaced ?? 0)}`} />
        <StatCard label="Wickets" value={cs?.wickets ?? 0} hint={`Econ ${economy(cs?.runsConceded ?? 0, cs?.ballsBowled ?? 0)}`} />
        <StatCard label="Fitness" value={player.fitnessScore} />
        <StatCard label="Attendance" value={`${attPct}%`} />
      </div>

      {/* Rankings breakdown */}
      <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
        {[breakdown.academy, breakdown.ageGroup, breakdown.team].map((slot, i) => (
          <Card key={i}>
            <p className="text-xs uppercase text-muted">{["Academy Ranking", "Age-Group Ranking", "Team Ranking"][i]}</p>
            {slot ? <p className="mt-1 text-2xl font-bold text-primary">#{slot.rank} <span className="text-sm font-normal text-muted">/ {slot.total} · {slot.label}</span></p> : <p className="mt-1 text-muted">Unranked</p>}
          </Card>
        ))}
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-2">
        <div>
          <SectionTitle>Recent Match Performances</SectionTitle>
          {player.matchStats.length === 0 ? (
            <EmptyState title="No match data yet" />
          ) : (
            <Table>
              <THead><TR><TH>Match</TH><TH>Runs</TH><TH>Wkts</TH><TH>SR</TH></TR></THead>
              <tbody>
                {player.matchStats.map((s) => (
                  <TR key={s.id}>
                    <TD className="text-sm">{s.match.title}</TD>
                    <TD>{s.runs} ({s.ballsFaced})</TD>
                    <TD>{s.wickets}</TD>
                    <TD>{strikeRate(s.runs, s.ballsFaced)}</TD>
                  </TR>
                ))}
              </tbody>
            </Table>
          )}

          <SectionTitle><span className="mt-6 block">Coach Feedback</span></SectionTitle>
          <EvaluationList items={player.evaluations} />
        </div>

        <div className="space-y-6">
          <div>
            <SectionTitle>Achievements</SectionTitle>
            {player.awards.length === 0 ? <EmptyState title="No awards yet" /> : (
              <div className="space-y-2">
                {player.awards.map((a) => (
                  <Card key={a.id}><p className="font-medium">🏆 {a.category.replace(/_/g, " ")}</p><p className="text-xs text-muted">{a.periodKey} · {formatDate(a.createdAt)}</p></Card>
                ))}
              </div>
            )}
          </div>

          <div>
            <SectionTitle>Fee Status</SectionTitle>
            <Card>
              {dues > 0 ? <p className="font-medium text-red-600">{formatMoney(dues)} due</p> : <p className="font-medium text-emerald-600">All fees clear ✓</p>}
              <div className="mt-2 space-y-1 text-sm">
                {player.invoices.map((inv) => (
                  <div key={inv.id} className="flex justify-between"><span className="text-muted">{inv.invoiceNo} · due {formatDate(inv.dueDate)}</span><StatusBadge status={inv.status} map={INVOICE_STATUS_LABELS} /></div>
                ))}
              </div>
              {dues > 0 && <LinkButton href="/parent/fees" size="sm" className="mt-3">Pay Fees</LinkButton>}
            </Card>
          </div>

          <div>
            <SectionTitle>Documents</SectionTitle>
            <Card>
              <div className="space-y-2">
                {player.documents.length === 0 ? <p className="text-sm text-muted">No documents.</p> : player.documents.map((doc) => (
                  <a key={doc.id} href={doc.url} target="_blank" rel="noreferrer" className="flex items-center gap-2 rounded-lg border border-line p-2 text-sm hover:bg-surface-2">
                    <FileText size={16} className="text-muted" /><span className="flex-1">{doc.label}</span>{doc.verified && <span className="text-xs text-emerald-600">✓</span>}
                  </a>
                ))}
                <a href={`/api/players/${player.id}/card`} target="_blank" rel="noreferrer" className="flex items-center gap-2 rounded-lg border border-line p-2 text-sm hover:bg-surface-2">
                  <FileText size={16} className="text-primary" /><span className="flex-1 text-primary">Membership Certificate (PDF)</span>
                </a>
              </div>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}

import Link from "next/link";
import { prisma } from "@/lib/db";
import { requireRole } from "@/lib/rbac";
import { getCoachScope } from "@/lib/coach";
import { PageHeader, Table, THead, TH, TR, TD, EmptyState, Avatar } from "@/components/ui";
import { PLAYING_ROLE_LABELS } from "@/lib/enums";

export const metadata = { title: "My Players" };

export default async function CoachPlayersPage() {
  const user = await requireRole("COACH", "SUPER_ADMIN");
  const { playerIds } = await getCoachScope(user.id);
  const players = playerIds.length
    ? await prisma.player.findMany({ where: { id: { in: playerIds } }, include: { careerStats: true, teamMembers: { include: { team: { select: { name: true } } } } }, orderBy: { firstName: "asc" } })
    : [];

  return (
    <div>
      <PageHeader title="My Players" subtitle={`${players.length} players across your teams`} />
      {players.length === 0 ? (
        <EmptyState title="No players yet" hint="Players in your teams appear here." />
      ) : (
        <Table>
          <THead><TR><TH>Player</TH><TH>Role</TH><TH>Team</TH><TH>Runs</TH><TH>Wkts</TH></TR></THead>
          <tbody>
            {players.map((p) => (
              <TR key={p.id}>
                <TD><Link href={`/coach/players/${p.id}`} className="flex items-center gap-2 font-medium hover:text-primary"><Avatar name={`${p.firstName} ${p.lastName}`} src={p.photoUrl} size={30} />{p.firstName} {p.lastName}</Link></TD>
                <TD>{PLAYING_ROLE_LABELS[p.playingRole]}</TD>
                <TD>{p.teamMembers.map((t) => t.team.name).join(", ") || "—"}</TD>
                <TD>{p.careerStats?.runs ?? 0}</TD>
                <TD>{p.careerStats?.wickets ?? 0}</TD>
              </TR>
            ))}
          </tbody>
        </Table>
      )}
    </div>
  );
}

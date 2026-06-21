import Link from "next/link";
import { Prisma } from "@prisma/client";
import { prisma, getAcademyId } from "@/lib/db";
import { requirePermission } from "@/lib/rbac";
import { PageHeader, Table, THead, TH, TR, TD, StatusBadge, EmptyState, LinkButton, Avatar } from "@/components/ui";
import { SearchBox, FilterSelect } from "@/components/list-toolbar";
import { ageFrom } from "@/lib/utils";
import { PLAYING_ROLE_LABELS, PLAYER_STATUS_LABELS, AGE_CATEGORIES } from "@/lib/enums";

export const metadata = { title: "Players" };

export default async function PlayersPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; category?: string; status?: string }>;
}) {
  await requirePermission("players", "view");
  const academyId = await getAcademyId();
  const sp = await searchParams;

  const where: Prisma.PlayerWhereInput = { academyId };
  if (sp.q) where.OR = [
    { firstName: { contains: sp.q, mode: "insensitive" } },
    { lastName: { contains: sp.q, mode: "insensitive" } },
    { registrationNo: { contains: sp.q, mode: "insensitive" } },
  ];
  if (sp.category) where.category = sp.category;
  if (sp.status) where.status = sp.status as never;

  const players = await prisma.player.findMany({
    where,
    orderBy: { createdAt: "desc" },
    take: 100,
    include: { teamMembers: { include: { team: { select: { name: true } } } } },
  });

  return (
    <div>
      <PageHeader
        title="Players"
        subtitle={`${players.length} player${players.length === 1 ? "" : "s"}`}
        action={
          <>
            <LinkButton href="/api/reports/players/export?format=xlsx" variant="outline" size="sm">Export</LinkButton>
            <LinkButton href="/admin/players/new">+ New Player</LinkButton>
          </>
        }
      />

      <div className="mb-4 flex flex-wrap gap-2">
        <SearchBox placeholder="Search name or reg no…" />
        <FilterSelect paramKey="category" allLabel="All categories" options={AGE_CATEGORIES.map((c) => ({ value: c, label: c }))} />
        <FilterSelect paramKey="status" allLabel="All statuses" options={Object.entries(PLAYER_STATUS_LABELS).map(([v, label]) => ({ value: v, label }))} />
      </div>

      {players.length === 0 ? (
        <EmptyState title="No players found" hint="Add your first player to get started." action={<LinkButton href="/admin/players/new" size="sm">+ New Player</LinkButton>} />
      ) : (
        <Table>
          <THead>
            <TR>
              <TH>Player</TH>
              <TH>Reg No</TH>
              <TH>Category</TH>
              <TH>Role</TH>
              <TH>Team</TH>
              <TH>Age</TH>
              <TH>Status</TH>
            </TR>
          </THead>
          <tbody>
            {players.map((p) => (
              <TR key={p.id}>
                <TD>
                  <Link href={`/admin/players/${p.id}`} className="flex items-center gap-2 font-medium hover:text-primary">
                    <Avatar name={`${p.firstName} ${p.lastName}`} src={p.photoUrl} size={32} />
                    {p.firstName} {p.lastName}
                  </Link>
                </TD>
                <TD className="text-muted">{p.registrationNo}</TD>
                <TD>{p.category ?? "—"}</TD>
                <TD>{PLAYING_ROLE_LABELS[p.playingRole]}</TD>
                <TD>{p.teamMembers.map((t) => t.team.name).join(", ") || "—"}</TD>
                <TD>{ageFrom(p.dob) ?? "—"}</TD>
                <TD><StatusBadge status={p.status} map={PLAYER_STATUS_LABELS} /></TD>
              </TR>
            ))}
          </tbody>
        </Table>
      )}
    </div>
  );
}

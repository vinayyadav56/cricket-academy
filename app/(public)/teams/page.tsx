import { prisma, getAcademyId } from "@/lib/db";
import { PageHero } from "@/components/site/page-hero";
import { Card, EmptyState, Avatar, Badge } from "@/components/ui";

export const metadata = { title: "Teams" };

export default async function PublicTeamsPage() {
  let teams: any[] = [];
  try {
    const academyId = await getAcademyId();
    teams = await prisma.team.findMany({
      where: { academyId },
      include: {
        coach: { include: { user: { select: { name: true } } } },
        members: { include: { player: { select: { firstName: true, lastName: true, photoUrl: true } } } },
      },
      orderBy: { name: "asc" },
    });
  } catch {}

  return (
    <>
      <PageHero title="Our Teams" subtitle="Age-group squads competing across the season." />
      <section className="mx-auto max-w-6xl px-4 py-12 space-y-8">
        {teams.length === 0 ? (
          <EmptyState title="No teams yet" />
        ) : (
          teams.map((t) => (
            <Card key={t.id}>
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <h2 className="text-xl font-semibold">{t.name}</h2>
                  <p className="text-sm text-muted">Coach: {t.coach?.user.name ?? "—"}</p>
                </div>
                {t.ageGroup && <Badge tone="blue">{t.ageGroup}</Badge>}
              </div>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-6">
                {t.members.map((m: any) => (
                  <div key={m.id} className="flex flex-col items-center text-center">
                    <Avatar name={`${m.player.firstName} ${m.player.lastName}`} src={m.player.photoUrl} size={48} />
                    <p className="mt-1 text-xs font-medium">{m.player.firstName} {m.player.lastName}</p>
                    {m.roleInTeam !== "PLAYER" && <p className="text-[10px] text-muted">{m.roleInTeam.replace(/_/g, " ")}</p>}
                  </div>
                ))}
              </div>
            </Card>
          ))
        )}
      </section>
    </>
  );
}

export const dynamic = "force-dynamic";

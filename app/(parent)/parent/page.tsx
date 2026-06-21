import Link from "next/link";
import { prisma } from "@/lib/db";
import { requireRole } from "@/lib/rbac";
import { PageHeader, Card, EmptyState, StatusBadge, Avatar, LinkButton } from "@/components/ui";
import { ageFrom, formatMoney } from "@/lib/utils";
import { PLAYING_ROLE_LABELS } from "@/lib/enums";

export const metadata = { title: "Parent Dashboard" };

export default async function ParentDashboard() {
  const user = await requireRole("PARENT", "SUPER_ADMIN");

  const parent = await prisma.parent.findUnique({
    where: { userId: user.id },
    include: {
      children: {
        include: {
          player: {
            include: {
              careerStats: true,
              teamMembers: { include: { team: { select: { name: true } } } },
              invoices: { where: { status: { in: ["PENDING", "PARTIAL", "OVERDUE"] } } },
            },
          },
        },
      },
    },
  });

  const children = parent?.children ?? [];

  return (
    <div>
      <PageHeader
        title={`Hello, ${user.name?.split(" ")[0] ?? "Parent"}`}
        subtitle="Your children's cricket journey"
        action={<LinkButton href="/parent/add-child">+ Add Child</LinkButton>}
      />

      {children.length === 0 ? (
        <EmptyState title="No children linked yet" hint="Link your child's profile securely with OTP verification." action={<LinkButton href="/parent/add-child" size="sm">+ Add Child</LinkButton>} />
      ) : (
        <div className="grid gap-5 md:grid-cols-2">
          {children.map(({ player, id }) => {
            const due = player.invoices.reduce((s, i) => s + (i.totalMinor - i.paidMinor), 0);
            return (
              <Card key={id}>
                <div className="flex items-center gap-4">
                  <Avatar name={`${player.firstName} ${player.lastName}`} src={player.photoUrl} size={56} />
                  <div className="min-w-0 flex-1">
                    <h3 className="font-semibold">{player.firstName} {player.lastName}</h3>
                    <p className="text-xs text-muted">
                      {PLAYING_ROLE_LABELS[player.playingRole]} · {player.category ?? "—"}
                      {player.dob ? ` · ${ageFrom(player.dob)} yrs` : ""}
                    </p>
                    <p className="mt-0.5 text-xs text-muted">
                      {player.teamMembers.map((tm) => tm.team.name).join(", ") || "No team"}
                    </p>
                  </div>
                  <StatusBadge status={player.status} />
                </div>

                <div className="mt-4 grid grid-cols-3 gap-2 text-center">
                  <div className="rounded-lg bg-surface-2 p-2">
                    <p className="text-lg font-bold">{player.careerStats?.runs ?? 0}</p>
                    <p className="text-[10px] uppercase text-muted">Runs</p>
                  </div>
                  <div className="rounded-lg bg-surface-2 p-2">
                    <p className="text-lg font-bold">{player.careerStats?.wickets ?? 0}</p>
                    <p className="text-[10px] uppercase text-muted">Wickets</p>
                  </div>
                  <div className="rounded-lg bg-surface-2 p-2">
                    <p className="text-lg font-bold">{player.careerStats?.matches ?? 0}</p>
                    <p className="text-[10px] uppercase text-muted">Matches</p>
                  </div>
                </div>

                <div className="mt-4 flex items-center justify-between">
                  <span className="text-sm">
                    {due > 0 ? <span className="font-medium text-red-600">{formatMoney(due)} due</span> : <span className="text-emerald-600">Fees clear</span>}
                  </span>
                  <div className="flex gap-2">
                    <LinkButton href={`/parent/children/${player.id}`} variant="outline" size="sm">View</LinkButton>
                    {due > 0 && <LinkButton href="/parent/fees" size="sm">Pay Fees</LinkButton>}
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}

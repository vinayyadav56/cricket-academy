import { NextResponse } from "next/server";
import { prisma, getAcademyId } from "@/lib/db";
import { getSessionUser, childPlayerIds, getPlayerId } from "@/lib/rbac";
import { canEffective } from "@/lib/permissions-store";
import { renderPlayerCard } from "@/lib/pdf/player-card";
import { monthLabel } from "@/lib/utils";
import { AWARD_LABELS } from "@/lib/enums";

export const runtime = "nodejs";

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const academyId = await getAcademyId();
  const { id } = await params;

  const player = await prisma.player.findFirst({ where: { id, academyId }, select: { firstName: true, lastName: true, registrationNo: true } });
  if (!player) return NextResponse.json({ error: "Not found" }, { status: 404 });

  let allowed = await canEffective(user.academyId, user.role, "players", "view");
  if (!allowed && user.role === "PLAYER") allowed = (await getPlayerId(user.id)) === id;
  if (!allowed && user.role === "PARENT") allowed = (await childPlayerIds(user.id)).includes(id);
  if (!allowed) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const academy = await prisma.academy.findUnique({ where: { id: academyId }, select: { name: true } });
  const awardId = new URL(request.url).searchParams.get("award");
  let awardTitle: string | undefined, period: string | undefined;
  if (awardId) {
    const award = await prisma.monthlyAward.findUnique({ where: { id: awardId } });
    if (award && award.playerId === id) { awardTitle = AWARD_LABELS[award.category]; period = monthLabel(award.periodKey); }
  }

  const buffer = await renderPlayerCard({
    academyName: academy?.name ?? "Cricket Academy",
    playerName: `${player.firstName} ${player.lastName}`,
    registrationNo: player.registrationNo,
    awardTitle, period,
  });

  return new NextResponse(new Uint8Array(buffer), {
    headers: { "Content-Type": "application/pdf", "Content-Disposition": `inline; filename="certificate.pdf"` },
  });
}

"use server";

import { revalidatePath } from "next/cache";
import { prisma, getAcademyId } from "@/lib/db";
import { requirePermission } from "@/lib/rbac";
import { recomputeRankings } from "@/lib/ranking/engine";
import { generateMonthlyAwards } from "@/lib/awards/monthly";
import { monthKey } from "@/lib/utils";
import { audit } from "@/lib/audit";

export async function runRankingsNow(periodKey?: string) {
  const actor = await requirePermission("rankings", "create");
  const academyId = await getAcademyId();
  const pk = periodKey || monthKey();
  await recomputeRankings(academyId, pk);
  await audit({ academyId, actorId: actor.id, action: "recompute", entity: "Rankings", detail: pk });
  revalidatePath("/admin/rankings");
}

export async function runAwardsNow(periodKey?: string) {
  const actor = await requirePermission("awards", "create");
  const academyId = await getAcademyId();
  const pk = periodKey || monthKey();
  const count = await generateMonthlyAwards(academyId, pk);
  await audit({ academyId, actorId: actor.id, action: "generate", entity: "Awards", detail: `${pk}: ${count}` });
  revalidatePath("/admin/awards");
  revalidatePath("/admin/rankings");
}

export async function updateFormula(formData: FormData) {
  const actor = await requirePermission("rankings", "edit");
  const academyId = await getAcademyId();
  const num = (k: string, d: number) => {
    const v = Number(formData.get(k));
    return Number.isFinite(v) ? v : d;
  };
  const formula = await prisma.rankingFormula.findFirst({ where: { academyId, isActive: true } });
  const data = {
    weightRuns: num("weightRuns", 1),
    weightWickets: num("weightWickets", 20),
    weightCatches: num("weightCatches", 8),
    weightRunOuts: num("weightRunOuts", 6),
    weightStumpings: num("weightStumpings", 8),
    weightFitness: num("weightFitness", 0.5),
    weightAttendance: num("weightAttendance", 0.3),
    weightStrikeRate: num("weightStrikeRate", 0.2),
    weightEconomy: num("weightEconomy", 0.2),
    minMatches: Math.round(num("minMatches", 0)),
  };
  if (formula) await prisma.rankingFormula.update({ where: { id: formula.id }, data });
  else await prisma.rankingFormula.create({ data: { academyId, ...data } });

  await recomputeRankings(academyId, monthKey());
  await audit({ academyId, actorId: actor.id, action: "update", entity: "RankingFormula" });
  revalidatePath("/admin/rankings");
}

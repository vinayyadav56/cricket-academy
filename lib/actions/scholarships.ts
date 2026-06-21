"use server";

import { revalidatePath } from "next/cache";
import { prisma, getAcademyId } from "@/lib/db";
import { requirePermission } from "@/lib/rbac";
import { audit } from "@/lib/audit";
import { rupeesToPaise } from "@/lib/utils";

export async function createScholarship(formData: FormData) {
  const actor = await requirePermission("scholarships", "create");
  const academyId = await getAcademyId();
  const playerId = String(formData.get("playerId") ?? "");
  const kind = String(formData.get("kind") ?? "PERCENT");
  if (!playerId) return;
  const rawValue = Number(formData.get("value")) || 0;
  // PERCENT stored as-is (0-100); FIXED stored as paise.
  const value = kind === "FIXED" ? rupeesToPaise(rawValue) : Math.min(100, Math.max(0, rawValue));
  await prisma.scholarship.create({
    data: { academyId, playerId, type: String(formData.get("type") ?? "MERIT") as never, kind: kind as never, value, reason: String(formData.get("reason") ?? "") || null, approvedById: actor.id },
  });
  await audit({ academyId, actorId: actor.id, action: "create", entity: "Scholarship", entityId: playerId });
  revalidatePath("/admin/scholarships");
}

export async function deleteScholarship(id: string) {
  await requirePermission("scholarships", "delete");
  await prisma.scholarship.delete({ where: { id } });
  revalidatePath("/admin/scholarships");
}

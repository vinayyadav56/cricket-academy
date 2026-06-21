"use server";

import { revalidatePath } from "next/cache";
import { prisma, getAcademyId } from "@/lib/db";
import { requirePermission } from "@/lib/rbac";
import { audit } from "@/lib/audit";

export async function setUserStatus(userId: string, status: string) {
  const actor = await requirePermission("users", "edit");
  const academyId = await getAcademyId();
  await prisma.user.update({ where: { id: userId }, data: { status: status as never } });
  await audit({ academyId, actorId: actor.id, action: "status", entity: "User", entityId: userId, detail: status });
  revalidatePath("/admin/users");
}

"use server";

import { revalidatePath } from "next/cache";
import { prisma, getAcademyId } from "@/lib/db";
import { requirePermission } from "@/lib/rbac";
import { audit } from "@/lib/audit";

export async function updateAcademy(formData: FormData) {
  const actor = await requirePermission("settings", "edit");
  const academyId = await getAcademyId();
  const get = (k: string) => String(formData.get(k) ?? "").trim() || null;
  await prisma.academy.update({
    where: { id: academyId },
    data: {
      name: get("name") ?? "Cricket Academy",
      tagline: get("tagline"),
      phone: get("phone"),
      email: get("email"),
      address: get("address"),
      city: get("city"),
      state: get("state"),
    },
  });
  await audit({ academyId, actorId: actor.id, action: "update", entity: "Academy" });
  revalidatePath("/admin/settings");
  revalidatePath("/");
}

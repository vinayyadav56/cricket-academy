"use server";

import { revalidatePath } from "next/cache";
import { prisma, getAcademyId } from "@/lib/db";
import { requirePermission } from "@/lib/rbac";
import { audit } from "@/lib/audit";
import { assertValid, packageSchema } from "@/lib/schemas";
import { rupeesToPaise } from "@/lib/utils";
import { formError, formOk, type FormState } from "@/lib/form";

export async function createPackage(_prev: FormState, formData: FormData): Promise<FormState> {
  const actor = await requirePermission("packages", "create");
  const academyId = await getAcademyId();
  let v;
  try {
    v = assertValid(packageSchema, Object.fromEntries(formData));
  } catch (e) {
    return formError(e instanceof Error ? e.message : "Invalid input");
  }
  await prisma.package.create({
    data: { academyId, name: v.name, description: v.description ?? null, priceMinor: rupeesToPaise(v.price), billingCycle: v.billingCycle, durationDays: v.durationDays, isActive: v.isActive },
  });
  await audit({ academyId, actorId: actor.id, action: "create", entity: "Package", detail: v.name });
  revalidatePath("/admin/packages");
  return formOk("Package created");
}

export async function deletePackage(id: string) {
  const actor = await requirePermission("packages", "delete");
  const academyId = await getAcademyId();
  await prisma.package.delete({ where: { id } });
  await audit({ academyId, actorId: actor.id, action: "delete", entity: "Package", entityId: id });
  revalidatePath("/admin/packages");
}

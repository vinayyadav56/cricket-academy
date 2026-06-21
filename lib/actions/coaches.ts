"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma, getAcademyId } from "@/lib/db";
import { requirePermission } from "@/lib/rbac";
import { audit } from "@/lib/audit";
import { assertValid, coachSchema } from "@/lib/schemas";
import { ensureRoleUser } from "@/lib/actions/_users";
import { formError, formOk, type FormState } from "@/lib/form";

export async function createCoach(_prev: FormState, formData: FormData): Promise<FormState> {
  const actor = await requirePermission("coaches", "create");
  const academyId = await getAcademyId();
  let v;
  try {
    v = assertValid(coachSchema, Object.fromEntries(formData));
  } catch (e) {
    return formError(e instanceof Error ? e.message : "Invalid input");
  }

  let coachId: string;
  try {
    const user = await ensureRoleUser({ academyId, name: v.name, email: v.email, role: "COACH" });
    const coach = await prisma.coach.create({
      data: {
        academyId, userId: user.id,
        qualification: v.qualification ?? null,
        specialization: v.specialization ?? null,
        certifications: v.certifications ?? null,
        experienceYears: v.experienceYears ?? null,
        bio: v.bio ?? null,
        photoUrl: v.photoUrl ?? null,
      },
    });
    coachId = coach.id;
  } catch (e) {
    return formError(e instanceof Error ? e.message : "Could not create coach");
  }
  await audit({ academyId, actorId: actor.id, action: "create", entity: "Coach", entityId: coachId, detail: v.name });
  revalidatePath("/admin/coaches");
  redirect(`/admin/coaches/${coachId}`);
}

export async function updateCoach(id: string, _prev: FormState, formData: FormData): Promise<FormState> {
  const actor = await requirePermission("coaches", "edit");
  const academyId = await getAcademyId();
  let v;
  try {
    v = assertValid(coachSchema, Object.fromEntries(formData));
  } catch (e) {
    return formError(e instanceof Error ? e.message : "Invalid input");
  }
  const coach = await prisma.coach.findUnique({ where: { id }, select: { userId: true } });
  if (!coach) return formError("Coach not found");

  await prisma.$transaction([
    prisma.user.update({ where: { id: coach.userId }, data: { name: v.name } }),
    prisma.coach.update({
      where: { id },
      data: {
        qualification: v.qualification ?? null,
        specialization: v.specialization ?? null,
        certifications: v.certifications ?? null,
        experienceYears: v.experienceYears ?? null,
        bio: v.bio ?? null,
        photoUrl: v.photoUrl ?? null,
      },
    }),
  ]);
  await audit({ academyId, actorId: actor.id, action: "update", entity: "Coach", entityId: id });
  revalidatePath("/admin/coaches");
  revalidatePath(`/admin/coaches/${id}`);
  return formOk("Saved");
}

export async function deleteCoach(id: string) {
  const actor = await requirePermission("coaches", "delete");
  const academyId = await getAcademyId();
  const coach = await prisma.coach.findUnique({ where: { id }, select: { userId: true } });
  if (coach) {
    // Deleting the user cascades to the Coach row.
    await prisma.user.delete({ where: { id: coach.userId } });
  }
  await audit({ academyId, actorId: actor.id, action: "delete", entity: "Coach", entityId: id });
  revalidatePath("/admin/coaches");
  redirect("/admin/coaches");
}

"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma, getAcademyId } from "@/lib/db";
import { requirePermission } from "@/lib/rbac";
import { audit } from "@/lib/audit";
import { assertValid, parentSchema } from "@/lib/schemas";
import { ensureRoleUser } from "@/lib/actions/_users";
import { formError, type FormState } from "@/lib/form";

export async function createParent(_prev: FormState, formData: FormData): Promise<FormState> {
  const actor = await requirePermission("parents", "create");
  const academyId = await getAcademyId();
  let v;
  try {
    v = assertValid(parentSchema, Object.fromEntries(formData));
  } catch (e) {
    return formError(e instanceof Error ? e.message : "Invalid input");
  }
  let parentId: string;
  try {
    const user = await ensureRoleUser({ academyId, name: v.name, email: v.email, role: "PARENT" });
    const parent = await prisma.parent.create({
      data: { academyId, userId: user.id, occupation: v.occupation ?? null, phone: v.phone ?? null, address: v.address ?? null },
    });
    parentId = parent.id;
  } catch (e) {
    return formError(e instanceof Error ? e.message : "Could not create parent");
  }
  await audit({ academyId, actorId: actor.id, action: "create", entity: "Parent", entityId: parentId, detail: v.name });
  revalidatePath("/admin/parents");
  redirect(`/admin/parents/${parentId}`);
}

export async function updateParent(id: string, _prev: FormState, formData: FormData): Promise<FormState> {
  const actor = await requirePermission("parents", "edit");
  const academyId = await getAcademyId();
  let v;
  try {
    v = assertValid(parentSchema, Object.fromEntries(formData));
  } catch (e) {
    return formError(e instanceof Error ? e.message : "Invalid input");
  }
  const parent = await prisma.parent.findUnique({ where: { id }, select: { userId: true } });
  if (!parent) return formError("Parent not found");
  await prisma.$transaction([
    prisma.user.update({ where: { id: parent.userId }, data: { name: v.name } }),
    prisma.parent.update({ where: { id }, data: { occupation: v.occupation ?? null, phone: v.phone ?? null, address: v.address ?? null } }),
  ]);
  await audit({ academyId, actorId: actor.id, action: "update", entity: "Parent", entityId: id });
  revalidatePath(`/admin/parents/${id}`);
  redirect(`/admin/parents/${id}`);
}

export async function deleteParent(id: string) {
  const actor = await requirePermission("parents", "delete");
  const academyId = await getAcademyId();
  const parent = await prisma.parent.findUnique({ where: { id }, select: { userId: true } });
  if (parent) await prisma.user.delete({ where: { id: parent.userId } });
  await audit({ academyId, actorId: actor.id, action: "delete", entity: "Parent", entityId: id });
  revalidatePath("/admin/parents");
  redirect("/admin/parents");
}

export async function linkChild(parentId: string, playerId: string, relation: string) {
  await requirePermission("parents", "edit");
  await prisma.parentChild.upsert({
    where: { parentId_playerId: { parentId, playerId } },
    update: { relation },
    create: { parentId, playerId, relation },
  });
  revalidatePath(`/admin/parents/${parentId}`);
}

export async function unlinkChild(parentId: string, linkId: string) {
  await requirePermission("parents", "edit");
  await prisma.parentChild.delete({ where: { id: linkId } });
  revalidatePath(`/admin/parents/${parentId}`);
}

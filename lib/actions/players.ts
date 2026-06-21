"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma, getAcademyId } from "@/lib/db";
import { requirePermission } from "@/lib/rbac";
import { audit } from "@/lib/audit";
import { assertValid, playerSchema } from "@/lib/schemas";
import { formError, type FormState } from "@/lib/form";

function toData(v: ReturnType<typeof assertValid<typeof playerSchema>>) {
  return {
    firstName: v.firstName,
    lastName: v.lastName,
    dob: v.dob ? new Date(v.dob) : null,
    gender: v.gender,
    bloodGroup: v.bloodGroup ?? null,
    aadhaar: v.aadhaar ?? null,
    address: v.address ?? null,
    city: v.city ?? null,
    state: v.state ?? null,
    pincode: v.pincode ?? null,
    fatherName: v.fatherName ?? null,
    motherName: v.motherName ?? null,
    parentPhone: v.parentPhone ?? null,
    parentEmail: v.parentEmail ?? null,
    playingRole: v.playingRole,
    battingStyle: v.battingStyle,
    bowlingStyle: v.bowlingStyle,
    category: v.category ?? null,
    batch: v.batch ?? null,
    jerseyNo: v.jerseyNo ?? null,
    status: v.status,
    heightCm: v.heightCm ?? null,
    weightKg: v.weightKg ?? null,
    fitnessScore: v.fitnessScore,
    photoUrl: v.photoUrl ?? null,
  };
}

export async function createPlayer(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await requirePermission("players", "create");
  const academyId = await getAcademyId();

  let v;
  try {
    v = assertValid(playerSchema, Object.fromEntries(formData));
  } catch (e) {
    return formError(e instanceof Error ? e.message : "Invalid input");
  }

  const count = await prisma.player.count({ where: { academyId } });
  const player = await prisma.player.create({
    data: {
      academyId,
      registrationNo: `NCA${1001 + count}`,
      ...toData(v),
      careerStats: { create: {} },
    },
  });
  await audit({ academyId, actorId: user.id, action: "create", entity: "Player", entityId: player.id, detail: `${v.firstName} ${v.lastName}` });
  revalidatePath("/admin/players");
  redirect(`/admin/players/${player.id}`);
}

export async function updatePlayer(id: string, _prev: FormState, formData: FormData): Promise<FormState> {
  const user = await requirePermission("players", "edit");
  const academyId = await getAcademyId();

  let v;
  try {
    v = assertValid(playerSchema, Object.fromEntries(formData));
  } catch (e) {
    return formError(e instanceof Error ? e.message : "Invalid input");
  }

  await prisma.player.update({ where: { id }, data: toData(v) });
  await audit({ academyId, actorId: user.id, action: "update", entity: "Player", entityId: id });
  revalidatePath("/admin/players");
  revalidatePath(`/admin/players/${id}`);
  redirect(`/admin/players/${id}`);
}

export async function deletePlayer(id: string) {
  const user = await requirePermission("players", "delete");
  const academyId = await getAcademyId();
  await prisma.player.delete({ where: { id } });
  await audit({ academyId, actorId: user.id, action: "delete", entity: "Player", entityId: id });
  revalidatePath("/admin/players");
  redirect("/admin/players");
}

export async function setPlayerStatus(id: string, status: string) {
  const user = await requirePermission("players", "edit");
  const academyId = await getAcademyId();
  await prisma.player.update({ where: { id }, data: { status: status as never } });
  await audit({ academyId, actorId: user.id, action: "status", entity: "Player", entityId: id, detail: status });
  revalidatePath(`/admin/players/${id}`);
}

export async function addPlayerDocument(playerId: string, label: string, url: string) {
  await requirePermission("players", "edit");
  await prisma.playerDocument.create({ data: { playerId, label, url } });
  revalidatePath(`/admin/players/${playerId}`);
}

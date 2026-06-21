"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma, getAcademyId } from "@/lib/db";
import { requirePermission } from "@/lib/rbac";
import { audit } from "@/lib/audit";
import { assertValid, teamSchema } from "@/lib/schemas";
import { uniqueSlug } from "@/lib/utils";
import { formError, type FormState } from "@/lib/form";

export async function createTeam(_prev: FormState, formData: FormData): Promise<FormState> {
  const actor = await requirePermission("teams", "create");
  const academyId = await getAcademyId();
  let v;
  try {
    v = assertValid(teamSchema, Object.fromEntries(formData));
  } catch (e) {
    return formError(e instanceof Error ? e.message : "Invalid input");
  }
  const team = await prisma.team.create({
    data: {
      academyId, name: v.name, slug: uniqueSlug(v.name),
      ageGroup: v.ageGroup ?? null, coachId: v.coachId || null,
      stats: { create: {} },
    },
  });
  await audit({ academyId, actorId: actor.id, action: "create", entity: "Team", entityId: team.id, detail: v.name });
  revalidatePath("/admin/teams");
  redirect(`/admin/teams/${team.id}`);
}

export async function updateTeam(id: string, _prev: FormState, formData: FormData): Promise<FormState> {
  const actor = await requirePermission("teams", "edit");
  const academyId = await getAcademyId();
  let v;
  try {
    v = assertValid(teamSchema, Object.fromEntries(formData));
  } catch (e) {
    return formError(e instanceof Error ? e.message : "Invalid input");
  }
  await prisma.team.update({ where: { id }, data: { name: v.name, ageGroup: v.ageGroup ?? null, coachId: v.coachId || null } });
  await audit({ academyId, actorId: actor.id, action: "update", entity: "Team", entityId: id });
  revalidatePath(`/admin/teams/${id}`);
  redirect(`/admin/teams/${id}`);
}

export async function deleteTeam(id: string) {
  const actor = await requirePermission("teams", "delete");
  const academyId = await getAcademyId();
  await prisma.team.delete({ where: { id } });
  await audit({ academyId, actorId: actor.id, action: "delete", entity: "Team", entityId: id });
  revalidatePath("/admin/teams");
  redirect("/admin/teams");
}

export async function addTeamMember(teamId: string, playerId: string) {
  await requirePermission("teams", "edit");
  const player = await prisma.player.findUnique({ where: { id: playerId }, select: { jerseyNo: true } });
  await prisma.teamMember.upsert({
    where: { teamId_playerId: { teamId, playerId } },
    update: {},
    create: { teamId, playerId, jerseyNo: player?.jerseyNo ?? null },
  });
  revalidatePath(`/admin/teams/${teamId}`);
}

export async function removeTeamMember(teamId: string, memberId: string) {
  await requirePermission("teams", "edit");
  await prisma.teamMember.delete({ where: { id: memberId } });
  revalidatePath(`/admin/teams/${teamId}`);
}

export async function setMemberRole(teamId: string, memberId: string, role: string) {
  await requirePermission("teams", "edit");
  await prisma.teamMember.update({ where: { id: memberId }, data: { roleInTeam: role } });
  revalidatePath(`/admin/teams/${teamId}`);
}

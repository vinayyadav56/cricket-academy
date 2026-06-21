"use server";

import { revalidatePath } from "next/cache";
import { getAcademyId } from "@/lib/db";
import { requirePermission } from "@/lib/rbac";
import { audit } from "@/lib/audit";
import { setPermission, resetRole } from "@/lib/permissions-store";
import type { Action, ModuleKey, RoleKey } from "@/lib/permissions";

export async function savePermission(role: RoleKey, module: ModuleKey, actions: Action[]) {
  const actor = await requirePermission("roles", "edit");
  const academyId = await getAcademyId();
  await setPermission(academyId, role, module, actions);
  await audit({ academyId, actorId: actor.id, action: "update", entity: "RolePermission", detail: `${role}.${module}` });
  revalidatePath("/admin/roles");
}

export async function resetRolePerms(role: RoleKey) {
  const actor = await requirePermission("roles", "edit");
  const academyId = await getAcademyId();
  await resetRole(academyId, role);
  await audit({ academyId, actorId: actor.id, action: "reset", entity: "RolePermission", detail: role });
  revalidatePath("/admin/roles");
}

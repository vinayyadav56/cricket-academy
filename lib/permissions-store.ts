import "server-only";
import { prisma } from "@/lib/db";
import {
  ACTIONS,
  DEFAULT_PERMISSIONS,
  MODULES,
  can,
  type Action,
  type ModuleDef,
  type ModuleKey,
  type PermissionMatrix,
  type RoleKey,
} from "@/lib/permissions";

// In-process cache of the effective matrix per academy. Busted on write.
// On Vercel each warm lambda keeps its own copy — acceptable for a permission
// matrix that changes rarely.
const cache = new Map<string, Record<string, PermissionMatrix>>();

async function loadMatrix(academyId: string): Promise<Record<string, PermissionMatrix>> {
  const cached = cache.get(academyId);
  if (cached) return cached;

  const rows = await prisma.rolePermission.findMany({ where: { academyId } });
  // Start from static defaults, then overlay DB rows.
  const merged: Record<string, PermissionMatrix> = {};
  for (const [role, matrix] of Object.entries(DEFAULT_PERMISSIONS)) {
    merged[role] = { ...matrix };
  }
  for (const row of rows) {
    merged[row.role] = merged[row.role] ?? {};
    merged[row.role][row.module as ModuleKey] = row.actions as Action[];
  }
  cache.set(academyId, merged);
  return merged;
}

export function bustPermissionCache(academyId?: string) {
  if (academyId) cache.delete(academyId);
  else cache.clear();
}

export async function getRoleMatrix(academyId: string, role: string): Promise<PermissionMatrix> {
  const all = await loadMatrix(academyId);
  return all[role] ?? {};
}

export async function canEffective(
  academyId: string,
  role: string,
  module: ModuleKey,
  action: Action
): Promise<boolean> {
  if (role === "SUPER_ADMIN") return true;
  const matrix = await getRoleMatrix(academyId, role);
  return can(role, module, action, matrix);
}

/** Modules the role may at least view — drives the admin sidebar. */
export async function viewableModules(academyId: string, role: string): Promise<ModuleDef[]> {
  if (role === "SUPER_ADMIN") return MODULES;
  const matrix = await getRoleMatrix(academyId, role);
  return MODULES.filter((m) => can(role, m.key, "view", matrix));
}

/** Full effective matrix for every role — for the Roles editor page. */
export async function getFullMatrix(academyId: string): Promise<Record<RoleKey, PermissionMatrix>> {
  const all = await loadMatrix(academyId);
  return all as Record<RoleKey, PermissionMatrix>;
}

export async function setPermission(
  academyId: string,
  role: RoleKey,
  module: ModuleKey,
  actions: Action[]
) {
  const clean = actions.filter((a) => (ACTIONS as readonly string[]).includes(a));
  await prisma.rolePermission.upsert({
    where: { academyId_role_module: { academyId, role, module } },
    update: { actions: clean },
    create: { academyId, role, module, actions: clean },
  });
  bustPermissionCache(academyId);
}

export async function resetRole(academyId: string, role: RoleKey) {
  await prisma.rolePermission.deleteMany({ where: { academyId, role } });
  bustPermissionCache(academyId);
}

import "server-only";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { canEffective } from "@/lib/permissions-store";
import type { Action, ModuleKey } from "@/lib/permissions";

export type SessionUser = {
  id: string;
  name?: string | null;
  email?: string | null;
  role: string;
  academyId: string;
};

/** Landing route per role. */
export function homeForRole(role: string): string {
  switch (role) {
    case "SUPER_ADMIN":
      return "/admin";
    case "COACH":
      return "/coach";
    case "PARENT":
      return "/parent";
    case "PLAYER":
      return "/player";
    case "EMPLOYEE":
      return "/employee";
    default:
      return "/login";
  }
}

/**
 * Resolve the current user from the JWT, then re-validate against the DB. This
 * self-heals stale sessions (e.g. after a re-seed) and refreshes the role so
 * promotions take effect immediately.
 */
export async function getSessionUser(): Promise<SessionUser | null> {
  const session = await auth();
  const sessionUser = session?.user as SessionUser | undefined;
  if (!sessionUser?.id) return null;

  const dbUser = await prisma.user.findUnique({
    where: { id: sessionUser.id },
    select: { id: true, status: true, role: true, academyId: true, name: true, email: true },
  });
  if (!dbUser || dbUser.status === "SUSPENDED") return null;

  return {
    id: dbUser.id,
    name: dbUser.name,
    email: dbUser.email,
    role: dbUser.role,
    academyId: dbUser.academyId,
  };
}

export async function requireUser(): Promise<SessionUser> {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  return user;
}

export async function requireRole(...roles: string[]): Promise<SessionUser> {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  if (!roles.includes(user.role)) redirect(homeForRole(user.role));
  return user;
}

export const requireSuperAdmin = () => requireRole("SUPER_ADMIN");
export const requireCoach = () => requireRole("COACH");
export const requireParent = () => requireRole("PARENT");
export const requirePlayer = () => requireRole("PLAYER");
export const requireEmployee = () => requireRole("EMPLOYEE");
/** Anyone allowed to run the live scoring console. */
export const requireScorer = () => requireRole("SUPER_ADMIN", "COACH");

/**
 * Guard an admin module action. Logged-out → login; lacking permission → the
 * user's own home. Returns the user for convenience.
 */
export async function requirePermission(module: ModuleKey, action: Action): Promise<SessionUser> {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  const ok = await canEffective(user.academyId, user.role, module, action);
  if (!ok) redirect(homeForRole(user.role));
  return user;
}

/** Boolean check without redirect — for conditionally rendering actions. */
export async function hasPermission(user: SessionUser, module: ModuleKey, action: Action): Promise<boolean> {
  return canEffective(user.academyId, user.role, module, action);
}

// --- Role profile resolvers ---
export async function getCoachId(userId: string): Promise<string | null> {
  const c = await prisma.coach.findUnique({ where: { userId }, select: { id: true } });
  return c?.id ?? null;
}
export async function getParentId(userId: string): Promise<string | null> {
  const p = await prisma.parent.findUnique({ where: { userId }, select: { id: true } });
  return p?.id ?? null;
}
export async function getPlayerId(userId: string): Promise<string | null> {
  const p = await prisma.player.findUnique({ where: { userId }, select: { id: true } });
  return p?.id ?? null;
}
export async function getEmployeeId(userId: string): Promise<string | null> {
  const e = await prisma.employee.findUnique({ where: { userId }, select: { id: true } });
  return e?.id ?? null;
}

/** Player ids a parent is allowed to see. */
export async function childPlayerIds(userId: string): Promise<string[]> {
  const parent = await prisma.parent.findUnique({
    where: { userId },
    select: { children: { select: { playerId: true } } },
  });
  return parent?.children.map((c) => c.playerId) ?? [];
}

/** Throw/redirect unless the parent owns this child. Critical data-isolation guard. */
export async function requireOwnChild(user: SessionUser, playerId: string): Promise<void> {
  if (user.role === "SUPER_ADMIN") return;
  const ids = await childPlayerIds(user.id);
  if (!ids.includes(playerId)) redirect("/parent");
}

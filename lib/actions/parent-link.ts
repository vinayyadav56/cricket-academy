"use server";

import { revalidatePath } from "next/cache";
import { prisma, getAcademyId } from "@/lib/db";
import { requireRole, getParentId } from "@/lib/rbac";
import { audit } from "@/lib/audit";
import { requestOtp, verifyOtp } from "@/lib/otp/service";

function maskPhone(p?: string | null): string {
  if (!p) return "—";
  const digits = p.replace(/\s/g, "");
  return digits.length <= 4 ? "••••" : `${"•".repeat(Math.max(0, digits.length - 3))}${digits.slice(-3)}`;
}

export type PlayerMatch = {
  id: string;
  firstName: string;
  lastName: string;
  category: string | null;
  photoUrl: string | null;
  registrationNo: string;
  maskedPhone: string;
  hasPhone: boolean;
  alreadyLinked: boolean;
};

/** Search for a player to link by registration no / parent phone / id. Authed parent only; returns minimal masked data. */
export async function searchPlayerForLink(query: string): Promise<{ found: boolean; player?: PlayerMatch }> {
  const user = await requireRole("PARENT", "SUPER_ADMIN");
  const academyId = await getAcademyId();
  const q = query.trim();
  if (!q) return { found: false };

  const player = await prisma.player.findFirst({
    where: {
      academyId,
      OR: [
        { registrationNo: { equals: q, mode: "insensitive" } },
        { parentPhone: { contains: q } },
        { id: q },
      ],
    },
    select: { id: true, firstName: true, lastName: true, category: true, photoUrl: true, registrationNo: true, parentPhone: true },
  });
  if (!player) return { found: false };

  const parentId = await getParentId(user.id);
  const alreadyLinked = parentId
    ? !!(await prisma.parentChild.findUnique({ where: { parentId_playerId: { parentId, playerId: player.id } } }))
    : false;

  return {
    found: true,
    player: {
      id: player.id, firstName: player.firstName, lastName: player.lastName, category: player.category,
      photoUrl: player.photoUrl, registrationNo: player.registrationNo,
      maskedPhone: maskPhone(player.parentPhone), hasPhone: !!player.parentPhone, alreadyLinked,
    },
  };
}

/** Send an OTP to the player's ON-FILE parent phone (not parent-supplied). */
export async function requestChildLink(playerId: string): Promise<{ ok: boolean; error?: string; devCode?: string; maskedPhone?: string }> {
  const user = await requireRole("PARENT", "SUPER_ADMIN");
  const academyId = await getAcademyId();
  const player = await prisma.player.findFirst({ where: { id: playerId, academyId }, select: { parentPhone: true } });
  if (!player) return { ok: false, error: "Player not found" };
  if (!player.parentPhone) return { ok: false, error: "No phone number on file for this player. Please contact the academy." };

  const parentId = await getParentId(user.id);
  if (parentId) {
    const exists = await prisma.parentChild.findUnique({ where: { parentId_playerId: { parentId, playerId } } });
    if (exists) return { ok: false, error: "This child is already linked to your account." };
  }

  const { devCode } = await requestOtp(player.parentPhone, "CHILD_LINK");
  return { ok: true, devCode, maskedPhone: maskPhone(player.parentPhone) };
}

/** Verify the OTP and create the parent↔child link. */
export async function confirmChildLink(playerId: string, code: string): Promise<{ ok: boolean; error?: string }> {
  const user = await requireRole("PARENT", "SUPER_ADMIN");
  const academyId = await getAcademyId();
  const parentId = await getParentId(user.id);
  if (!parentId) return { ok: false, error: "Parent profile missing." };

  const player = await prisma.player.findFirst({ where: { id: playerId, academyId }, select: { parentPhone: true } });
  if (!player?.parentPhone) return { ok: false, error: "Player not found." };

  const ok = await verifyOtp(player.parentPhone, code, "CHILD_LINK");
  if (!ok) return { ok: false, error: "Invalid or expired OTP. Please try again." };

  await prisma.parentChild.upsert({
    where: { parentId_playerId: { parentId, playerId } },
    update: {},
    create: { parentId, playerId, relation: "GUARDIAN" },
  });
  await audit({ academyId, actorId: user.id, action: "link", entity: "ParentChild", entityId: playerId });
  revalidatePath("/parent");
  return { ok: true };
}

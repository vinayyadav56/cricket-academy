"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma, getAcademyId } from "@/lib/db";
import { requirePermission } from "@/lib/rbac";
import { audit } from "@/lib/audit";

/**
 * Create an attendance session for a team on a date and store one record per
 * player. `records` maps playerId → status. Re-taking the same team+date
 * replaces the previous session.
 */
export async function saveAttendance(input: { teamId: string; date: string; note?: string; records: { playerId: string; status: string }[] }) {
  const actor = await requirePermission("attendance", "create");
  const academyId = await getAcademyId();
  const date = new Date(input.date);

  const session = await prisma.attendanceSession.create({
    data: { academyId, date, type: "PLAYER", teamId: input.teamId, note: input.note ?? null },
  });
  if (input.records.length) {
    await prisma.attendanceRecord.createMany({
      data: input.records.map((r) => ({ sessionId: session.id, attendeeType: "PLAYER" as const, playerId: r.playerId, status: r.status as never })),
    });
  }
  await audit({ academyId, actorId: actor.id, action: "create", entity: "AttendanceSession", entityId: session.id });
  revalidatePath("/admin/attendance");
  redirect("/admin/attendance");
}
